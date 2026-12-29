migrate(
  (app) => {
    const themeColId = app.findCollectionByNameOrId('theme').id
    const reviewColId = app.findCollectionByNameOrId('review').id
    const collection = new Collection({
      name: 'theme_review',
      type: 'base',
      listRule:
        "@request.auth.id != '' && theme_id.analysis_id.business_id.owner = @request.auth.id",
      viewRule:
        "@request.auth.id != '' && theme_id.analysis_id.business_id.owner = @request.auth.id",
      createRule:
        "@request.auth.id != '' && theme_id.analysis_id.business_id.owner = @request.auth.id",
      updateRule:
        "@request.auth.id != '' && theme_id.analysis_id.business_id.owner = @request.auth.id",
      deleteRule:
        "@request.auth.id != '' && theme_id.analysis_id.business_id.owner = @request.auth.id",
      fields: [
        {
          name: 'theme_id',
          type: 'relation',
          collectionId: themeColId,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'review_id',
          type: 'relation',
          collectionId: reviewColId,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_theme_review_unique ON theme_review (theme_id, review_id)',
        'CREATE INDEX idx_theme_review_theme ON theme_review (theme_id)',
        'CREATE INDEX idx_theme_review_review ON theme_review (review_id)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('theme_review')
    app.delete(collection)
  },
)
