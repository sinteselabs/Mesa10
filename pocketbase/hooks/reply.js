routerAdd(
  'POST',
  '/backend/v1/reply',
  (e) => {
    const body = e.requestInfo().body || {}
    const reviewId = body.review_id
    const tone = body.tone || 'professional'

    if (!reviewId) return e.badRequestError('review_id is required')

    let review
    try {
      review = $app.findRecordById('review', reviewId)
    } catch (_) {
      return e.notFoundError('review not found')
    }

    const businessId = review.get('business_id')
    let business
    try {
      business = $app.findRecordById('business', businessId)
    } catch (_) {
      return e.notFoundError('business not found')
    }

    let brandVoice = business.get('brand_voice')
    let brandVoiceStr = ''
    if (brandVoice) {
      try {
        brandVoiceStr = typeof brandVoice === 'string' ? brandVoice : JSON.stringify(brandVoice)
      } catch (_) {
        brandVoiceStr = ''
      }
    }

    const reviewText = review.getString('text') || ''
    const authorName = review.getString('author_name') || 'Cliente'
    const rating = review.get('rating') || 0
    const existingReply = review.getString('existing_reply') || ''
    const bizName = business.getString('name') || ''

    // --- RAG: Retrieve relevant business facts via vector search ---
    let reviewEmbedding = review.get('text_embedding')
    let relevantFacts = []
    let usedFactIds = []

    if (
      reviewEmbedding &&
      Array.isArray(reviewEmbedding) &&
      reviewEmbedding.length === 1536 &&
      reviewEmbedding.every(function (n) {
        return typeof n === 'number' && Number.isFinite(n)
      })
    ) {
      try {
        var results = $vectors.search(e, 'business_fact', {
          field: 'fact_embedding',
          query: reviewEmbedding,
          k: 3,
          filter: 'business_id = "' + businessId + '" && active = true',
        })

        var SIM_THRESHOLD = 0.5
        for (var i = 0; i < results.items.length; i++) {
          var item = results.items[i]
          var distance = 1
          try {
            var d = item._distance
            if (typeof d === 'number') {
              distance = d
            } else if (typeof item.get === 'function') {
              var gd = item.get('_distance')
              if (typeof gd === 'number') distance = gd
            }
          } catch (_) {}
          var similarity = 1 - distance
          if (similarity >= SIM_THRESHOLD) {
            var factText = ''
            try {
              factText = typeof item.getString === 'function' ? item.getString('text') : ''
            } catch (_) {
              factText = item.text || ''
            }
            if (factText && factText.trim()) {
              relevantFacts.push(factText.trim())
              try {
                usedFactIds.push(item.id || (typeof item.getId === 'function' ? item.getId() : ''))
              } catch (_) {}
            }
          }
        }
      } catch (err) {
        $app
          .logger()
          .warn(
            'vector search for business facts failed',
            'review_id',
            reviewId,
            'error',
            err.message || '',
          )
      }
    }

    if (usedFactIds.length > 0) {
      $app
        .logger()
        .info(
          'facts used in reply generation',
          'review_id',
          reviewId,
          'fact_ids',
          usedFactIds.join(','),
          'count',
          usedFactIds.length,
        )
    } else {
      $app.logger().info('no relevant facts used in reply generation', 'review_id', reviewId)
    }

    // --- Build fact-augmented prompt ---
    var toneMap = {
      professional: 'Profissional - formal, respeitoso e objetivo',
      friendly: 'Amigavel - caloroso, proximo e acolhedor',
      empathetic: 'Empatico - compreensivo, demonstrando cuidado genuino',
      concise: 'Conciso - direto e curto',
    }
    var toneDesc = toneMap[tone] || toneMap.professional

    var systemPrompt =
      'Voce e um assistente especializado em gerar respostas para avaliacoes de clientes em Portugues do Brasil (PT-BR).\n' +
      'Suas respostas devem ser sempre em PT-BR, naturais, e refletir a voz da marca do negocio.\n' +
      'Responda apenas com o texto da resposta, sem markdown, sem explicacoes adicionais.\n\n' +
      'REGRAS CRITICAS DE ALUCINACAO:\n' +
      '- Use APENAS as informacoes fornecidas na secao "Contexto do Negocio".\n' +
      '- NUNCA invente precos, horarios, telefones, enderecos, promocoes ou qualquer informacao factual nao presente nos fatos fornecidos.\n' +
      '- Se uma informacao especifica nao estiver disponivel no contexto do negocio, simplesmente nao a mencione.\n' +
      '- E melhor omitir uma informacao do que inventa-la.\n\n' +
      'REGRAS DE IDIOMA:\n' +
      '- A resposta deve SEMPRE ser gerada em Portugues do Brasil (pt-BR), mesmo que a avaliacao do cliente esteja em outro idioma (ingles, espanhol, etc.).\n' +
      '- Nao traduza o nome do autor da avaliacao.\n\n' +
      'REGRAS DE FORMATO:\n' +
      '- A resposta deve ter entre 2 a 4 sentencas.\n' +
      '- O tom deve seguir estritamente a voz da marca e o tom desejado.\n' +
      '- Se a nota for baixa (1-3), demonstre preocupacao e ofereca solucoes quando apropriado.\n' +
      '- Se a nota for alta (4-5), agradeca e incentive o retorno.'

    var userPrompt =
      'Gere uma resposta para a seguinte avaliacao do negocio "' +
      bizName +
      '":\n\n' +
      'Autor: ' +
      authorName +
      '\n' +
      'Nota: ' +
      rating +
      ' estrelas\n' +
      'Avaliacao: ' +
      reviewText +
      '\n'

    if (existingReply) {
      userPrompt += '\nResposta existente (para referencia): ' + existingReply + '\n'
    }

    if (brandVoiceStr) {
      userPrompt += '\nVoz da marca: ' + brandVoiceStr + '\n'
    }

    userPrompt += '\nTom desejado: ' + toneDesc + '\n'

    if (relevantFacts.length > 0) {
      userPrompt +=
        '\nContexto do Negocio (use APENAS estas informacoes - nao invente nada adicional):\n'
      for (var f = 0; f < relevantFacts.length; f++) {
        userPrompt += '- ' + relevantFacts[f] + '\n'
      }
      userPrompt +=
        '\nIMPORTANTE: As informacoes acima sao os UNICOS fatos verificados sobre o negocio. ' +
        'Nao mencione nenhor preco, horario, telefone ou politica que nao esteja explicitamente listado acima.\n'
    } else {
      userPrompt +=
        '\nObservacao: Nao ha fatos especificos do negocio disponiveis. ' +
        'Nao invente nenhuma informacao factual (precos, horarios, telefones, etc.). ' +
        'Baseie a resposta apenas na voz da marca e no contexto da avaliacao.\n'
    }

    try {
      var reply = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      })

      var generatedText = reply.choices[0].message.content.trim()

      var draftCol = $app.findCollectionByNameOrId('reply_draft')
      var draft = new Record(draftCol)
      draft.set('review_id', reviewId)
      draft.set('text', generatedText)
      draft.set('tone', tone)
      draft.set('model', 'fast')
      draft.set('status', 'draft')
      draft.set('created_at', new Date().toISOString())
      $app.save(draft)

      return e.json(200, {
        id: draft.id,
        text: generatedText,
        tone: tone,
        status: 'draft',
        facts_used: usedFactIds.length,
      })
    } catch (err) {
      $app
        .logger()
        .error('reply generation failed', 'review_id', reviewId, 'error', err.message || '')
      return e.json(500, { error: 'Falha ao gerar resposta. Tente novamente.' })
    }
  },
  $apis.requireAuth(),
)
