routerAdd(
  'POST',
  '/backend/v1/ingest',
  (e) => {
    const body = e.requestInfo().body || {}
    const businessId = body.business_id
    const reviews = body.reviews

    if (!businessId) {
      return e.badRequestError('business_id is required')
    }
    if (!Array.isArray(reviews) || reviews.length === 0) {
      return e.badRequestError('reviews must be a non-empty array')
    }

    let business
    try {
      business = $app.findRecordById('business', businessId)
    } catch (_) {
      return e.notFoundError('business not found')
    }

    const reviewCol = $app.findCollectionByNameOrId('review')
    let inserted = 0
    let updated = 0
    let withEmbedding = 0

    for (const r of reviews) {
      if (!r.source || !r.external_id) {
        continue
      }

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
          } catch (err) {
            $app
              .logger()
              .error('embedding failed for review ' + existing.id, 'error', err.message || '')
          }
        }

        try {
          $app.save(existing)
          updated++
        } catch (err) {
          $app
            .logger()
            .error(
              'failed to update review',
              'external_id',
              r.external_id,
              'error',
              err.message || '',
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
            } catch (err) {
              $app
                .logger()
                .error('embedding failed for new review ' + record.id, 'error', err.message || '')
            }
          }
        } catch (err) {
          $app
            .logger()
            .error(
              'failed to create review',
              'external_id',
              r.external_id,
              'error',
              err.message || '',
            )
        }
      }
    }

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

    const snapshotCol = $app.findCollectionByNameOrId('rating_snapshot')
    const snapshot = new Record(snapshotCol)
    snapshot.set('business_id', businessId)
    snapshot.set('rating', avgRating)
    snapshot.set('review_count', allReviews.length)
    snapshot.set('captured_at', new Date().toISOString())
    $app.save(snapshot)

    return e.json(200, {
      inserted: inserted,
      updated: updated,
      with_embedding: withEmbedding,
    })
  },
  $apis.requireAuth(),
)
