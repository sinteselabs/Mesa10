migrate(
  (app) => {
    const businessColId = app.findCollectionByNameOrId('business').id
    const collection = new Collection({
      name: 'analysis',
      type: 'base',
      listRule: "@request.auth.id != '' && business_id.owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && business_id.owner = @request.auth.id",
      createRule: "@request.auth.id != '' && business_id.owner = @request.auth.id",
      updateRule: "@request.auth.id != '' && business_id.owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && business_id.owner = @request.auth.id",
      fields: [
        {
          name: 'business_id',
          type: 'relation',
          collectionId: businessColId,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'status',
          type: 'select',
          values: ['pending', 'running', 'done', 'failed'],
          maxSelect: 1,
        },
        { name: 'model', type: 'text' },
        { name: 'summary', type: 'text' },
        { name: 'metrics', type: 'json' },
        { name: 'reviews_analyzed', type: 'number', onlyInt: true },
        { name: 'error', type: 'text' },
        { name: 'created_at', type: 'date' },
        { name: 'completed_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_analysis_business ON analysis (business_id)',
        'CREATE INDEX idx_analysis_status ON analysis (status)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('analysis')
    app.delete(collection)
  },
)
