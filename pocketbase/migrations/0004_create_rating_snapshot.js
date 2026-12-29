migrate(
  (app) => {
    const businessColId = app.findCollectionByNameOrId('business').id
    const collection = new Collection({
      name: 'rating_snapshot',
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
        { name: 'rating', type: 'number' },
        { name: 'review_count', type: 'number', onlyInt: true },
        { name: 'captured_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_snapshot_business_captured ON rating_snapshot (business_id, captured_at DESC)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('rating_snapshot')
    app.delete(collection)
  },
)
