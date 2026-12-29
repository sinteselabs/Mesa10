/// <reference path="../pb_data/types.d.ts" />
// Cron job: daily refresh of review data for all businesses.
// Runs at 2 AM every day (0 2 * * *).
// Iterates all business records, fetches reviews from external sources
// (placeholder for Google Business Profile integration), and ingests them
// using the same dedup + embed logic as the /backend/v1/ingest endpoint.

cronAdd('refresh_all_businesses', '0 2 * * *', () => {
  const startTime = new Date()
  $app.logger().info('cron refresh_all_businesses started', 'time', startTime.toISOString())

  let businesses = []
  try {
    businesses = $app.findRecordsByFilter('business', "id != ''", 'created', 100000, 0)
  } catch (err) {
    $app
      .logger()
      .error('cron refresh_all_businesses: failed to query businesses', 'error', err.message || '')
    return
  }

  const reviewCol = $app.findCollectionByNameOrId('review')
  const snapshotCol = $app.findCollectionByNameOrId('rating_snapshot')
  let totalBusinesses = businesses.length
  let refreshed = 0
  let skipped = 0

  for (const business of businesses) {
    const businessId = business.id
    const bizName = business.getString('name')

    try {
      // ──────────────────────────────────────────────────────────────
      // EXTERNAL SOURCE INTEGRATION POINT
      // ──────────────────────────────────────────────────────────────
      // This is where future API calls to external review sources
      // (e.g., Google Business Profile, Yelp) will be integrated.
      //
      // Example future implementation:
      //   const gbpToken = $secrets.get("GOOGLE_BUSINESS_PROFILE_TOKEN")
      //   if (gbpToken) {
      //     const res = $http.send({
      //       url: "https://mybusiness.googleapis.com/v4/accounts/" + accountId + "/locations/" + locationId + "/reviews",
      //       method: "GET",
      //       headers: { Authorization: "Bearer " + gbpToken },
      //       timeout: 30,
      //     })
      //     if (res.statusCode === 200) {
      //       const data = JSON.parse(res.body)
      //       reviews = data.reviews || []
      //     }
      //   }
      //
      // Until external sources are configured, `reviews` remains empty
      // and the cron job only updates the last_ingested_at timestamp
      // to signal a successful sync cycle.
      // ──────────────────────────────────────────────────────────────
      let reviews = []

      if (reviews.length > 0) {
        let inserted = 0
        let updated = 0
        let withEmbedding = 0

        for (const r of reviews) {
          if (!r.source || !r.external_id) continue

          const filterStr = 'business_id = {:bid} && source = {:src} && external_id = {:eid}'
          let existing = null
          try {
            existing = $app.findFirstRecordByFilter('review', filterStr, {
              bid: businessId,
              src: r.source,
              eid: r.external_id,
            })
          } catch (_) {}

          const reviewedAt = r.reviewed_at || new Date().toISOString()

          if (existing) {
            existing.set('author_name', r.author_name || '')
            existing.set('rating', r.rating || 0)
            existing.set('text', r.text || '')
            existing.set('language', r.language || '')
            existing.set('reviewed_at', reviewedAt)
            existing.set('existing_reply', r.existing_reply || '')
            existing.set('replied', !!r.replied)

            if (r.text && r.text.trim()) {
              try {
                const embedRes = $ai.embed({ input: r.text.trim() })
                const vec = embedRes.data[0].embedding
                if (Array.isArray(vec) && vec.length === 1536) {
                  existing.set('text_embedding', vec)
                  withEmbedding++
                }
              } catch (embedErr) {
                $app
                  .logger()
                  .error(
                    'cron: embedding failed for review ' + existing.id,
                    'error',
                    embedErr.message || '',
                  )
              }
            }

            try {
              $app.save(existing)
              updated++
            } catch (saveErr) {
              $app
                .logger()
                .error(
                  'cron: failed to update review',
                  'external_id',
                  r.external_id,
                  'error',
                  saveErr.message || '',
                )
            }
          } else {
            const record = new Record(reviewCol)
            record.set('business_id', businessId)
            record.set('source', r.source)
            record.set('external_id', r.external_id)
            record.set('author_name', r.author_name || '')
            record.set('rating', r.rating || 0)
            record.set('text', r.text || '')
            record.set('language', r.language || '')
            record.set('reviewed_at', reviewedAt)
            record.set('existing_reply', r.existing_reply || '')
            record.set('replied', !!r.replied)
            record.set('created_at', new Date().toISOString())

            try {
              $app.save(record)
              inserted++

              if (r.text && r.text.trim()) {
                try {
                  const embedRes = $ai.embed({ input: r.text.trim() })
                  const vec = embedRes.data[0].embedding
                  if (Array.isArray(vec) && vec.length === 1536) {
                    const saved = $app.findRecordById('review', record.id)
                    saved.set('text_embedding', vec)
                    $app.save(saved)
                    withEmbedding++
                  }
                } catch (embedErr) {
                  $app
                    .logger()
                    .error(
                      'cron: embedding failed for new review ' + record.id,
                      'error',
                      embedErr.message || '',
                    )
                }
              }
            } catch (saveErr) {
              $app
                .logger()
                .error(
                  'cron: failed to create review',
                  'external_id',
                  r.external_id,
                  'error',
                  saveErr.message || '',
                )
            }
          }
        }

        // Recalculate business stats
        const allReviews = $app.findRecordsByFilter(
          'review',
          'business_id = {:bid}',
          '-reviewed_at',
          100000,
          0,
          { bid: businessId },
        )
        let totalRating = 0
        let validCount = 0
        for (const rv of allReviews) {
          const rating = rv.get('rating')
          if (typeof rating === 'number' && rating > 0) {
            totalRating += rating
            validCount++
          }
        }
        const avgRating = validCount > 0 ? totalRating / validCount : 0

        business.set('current_rating', avgRating)
        business.set('review_count', allReviews.length)
        business.set('last_ingested_at', new Date().toISOString())
        $app.save(business)

        const snapshot = new Record(snapshotCol)
        snapshot.set('business_id', businessId)
        snapshot.set('rating', avgRating)
        snapshot.set('review_count', allReviews.length)
        snapshot.set('captured_at', new Date().toISOString())
        $app.save(snapshot)

        refreshed++
        $app
          .logger()
          .info(
            'cron: refreshed business',
            'business_id',
            businessId,
            'name',
            bizName,
            'inserted',
            inserted,
            'updated',
            updated,
            'with_embedding',
            withEmbedding,
          )
      } else {
        // No external reviews to fetch yet — update last_ingested_at to signal a completed sync cycle
        business.set('last_ingested_at', new Date().toISOString())
        $app.save(business)
        skipped++
        $app
          .logger()
          .info(
            'cron: no external reviews for business (placeholder)',
            'business_id',
            businessId,
            'name',
            bizName,
          )
      }
    } catch (bizErr) {
      $app
        .logger()
        .error(
          'cron: error processing business',
          'business_id',
          businessId,
          'name',
          bizName,
          'error',
          bizErr.message || '',
        )
    }
  }

  const endTime = new Date()
  const durationMs = endTime.getTime() - startTime.getTime()
  $app
    .logger()
    .info(
      'cron refresh_all_businesses completed',
      'started_at',
      startTime.toISOString(),
      'completed_at',
      endTime.toISOString(),
      'duration_ms',
      durationMs,
      'total_businesses',
      totalBusinesses,
      'refreshed',
      refreshed,
      'skipped',
      skipped,
    )
})
