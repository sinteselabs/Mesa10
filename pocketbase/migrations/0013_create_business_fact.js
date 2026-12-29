migrate(
  (app) => {
    const businessColId = app.findCollectionByNameOrId('business').id
    const collection = new Collection({
      name: 'business_fact',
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
        { name: 'category', type: 'text', required: false },
        { name: 'text', type: 'text', required: true },
        { name: 'fact_embedding', type: 'vector', dimensions: 1536, distance: 'cosine' },
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_business_fact_business_category ON business_fact (business_id, category)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('business_fact')
    app.delete(collection)
  },
)
