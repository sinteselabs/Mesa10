onRecordAfterCreateSuccess((e) => {
  const businessId = e.record.getString('business_id')
  if (!businessId) return e.next()

  try {
    const analysis = $app.findFirstRecordByFilter(
      'analysis',
      'business_id = {:bid} && status = "done"',
      { bid: businessId },
    )
    if (!analysis) return e.next()

    if (analysis.getBool('is_stale')) return e.next()

    analysis.set('is_stale', true)
    $app.saveNoValidate(analysis)
  } catch (_) {
    // No prior analysis exists for this business — graceful exit
  }

  return e.next()
}, 'review')
