migrate(
  (app) => {
    const businessColId = app.findCollectionByNameOrId('business').id
    const collection = new Collection({
      name: 'review',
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
        { name: 'source', type: 'text', required: true },
        { name: 'external_id', type: 'text', required: true },
        { name: 'author_name', type: 'text' },
        { name: 'rating', type: 'number', onlyInt: true, min: 1, max: 5 },
        { name: 'text', type: 'text' },
        { name: 'text_embedding', type: 'vector', dimensions: 1536, distance: 'cosine' },
        { name: 'language', type: 'text' },
        { name: 'reviewed_at', type: 'date' },
        { name: 'existing_reply', type: 'text' },
        { name: 'replied', type: 'bool' },
        { name: 'created_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_review_biz_source_ext ON review (business_id, source, external_id)',
        'CREATE INDEX idx_review_business ON review (business_id)',
        'CREATE INDEX idx_review_rating ON review (rating)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('review')
    app.delete(collection)
  },
)
