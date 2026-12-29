migrate(
  (app) => {
    const analysisColId = app.findCollectionByNameOrId('analysis').id
    const collection = new Collection({
      name: 'theme',
      type: 'base',
      listRule: "@request.auth.id != '' && analysis_id.business_id.owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && analysis_id.business_id.owner = @request.auth.id",
      createRule: "@request.auth.id != '' && analysis_id.business_id.owner = @request.auth.id",
      updateRule: "@request.auth.id != '' && analysis_id.business_id.owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && analysis_id.business_id.owner = @request.auth.id",
      fields: [
        {
          name: 'analysis_id',
          type: 'relation',
          collectionId: analysisColId,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'label', type: 'text', required: true },
        {
          name: 'category',
          type: 'select',
          values: [
            'quality',
            'service',
            'staff',
            'wait',
            'price',
            'ambiance',
            'cleanliness',
            'other',
          ],
          maxSelect: 1,
        },
        {
          name: 'sentiment',
          type: 'select',
          values: ['positive', 'neutral', 'negative'],
          maxSelect: 1,
        },
        { name: 'priority', type: 'number', onlyInt: true },
        { name: 'priority_score', type: 'number' },
        { name: 'frequency', type: 'number', onlyInt: true },
        { name: 'summary', type: 'text' },
        { name: 'action_points', type: 'json' },
        { name: 'sample_quotes', type: 'json' },
        { name: 'centroid', type: 'vector', dimensions: 1536, distance: 'cosine' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_theme_analysis ON theme (analysis_id)',
        'CREATE INDEX idx_theme_category_sentiment ON theme (category, sentiment)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('theme')
    app.delete(collection)
  },
)
