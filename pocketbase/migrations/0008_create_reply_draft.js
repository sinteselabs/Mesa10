migrate(
  (app) => {
    const reviewColId = app.findCollectionByNameOrId('review').id
    const collection = new Collection({
      name: 'reply_draft',
      type: 'base',
      listRule: "@request.auth.id != '' && review_id.business_id.owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && review_id.business_id.owner = @request.auth.id",
      createRule: "@request.auth.id != '' && review_id.business_id.owner = @request.auth.id",
      updateRule: "@request.auth.id != '' && review_id.business_id.owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && review_id.business_id.owner = @request.auth.id",
      fields: [
        {
          name: 'review_id',
          type: 'relation',
          collectionId: reviewColId,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'text', type: 'text', required: true },
        { name: 'tone', type: 'text' },
        { name: 'model', type: 'text' },
        { name: 'status', type: 'select', values: ['draft', 'edited', 'copied'], maxSelect: 1 },
        { name: 'published_at', type: 'date' },
        { name: 'created_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_reply_draft_review ON reply_draft (review_id)',
        'CREATE INDEX idx_reply_draft_status ON reply_draft (status)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('reply_draft')
    app.delete(collection)
  },
)
