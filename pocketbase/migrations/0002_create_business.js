migrate(
  (app) => {
    const collection = new Collection({
      name: 'business',
      type: 'base',
      listRule: "@request.auth.id != '' && owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && owner = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'vertical', type: 'text' },
        { name: 'address', type: 'text' },
        { name: 'brand_voice', type: 'json' },
        { name: 'current_rating', type: 'number' },
        { name: 'review_count', type: 'number', onlyInt: true },
        { name: 'last_ingested_at', type: 'date' },
        { name: 'created_at', type: 'date' },
        {
          name: 'owner',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_business_owner ON business (owner)'],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('business')
    app.delete(collection)
  },
)
