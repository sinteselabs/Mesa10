routerAdd(
  'POST',
  '/backend/v1/analyze',
  (e) => {
    const body = e.requestInfo().body || {}
    const businessId = body.business_id
    const analysisId = body.analysis_id

    if (!businessId) return e.badRequestError('business_id is required')
    if (!analysisId) return e.badRequestError('analysis_id is required')

    let business
    try {
      business = $app.findRecordById('business', businessId)
    } catch (_) {
      return e.notFoundError('business not found')
    }

    let analysis
    try {
      analysis = $app.findRecordById('analysis', analysisId)
    } catch (_) {
      return e.notFoundError('analysis not found')
    }

    analysis.set('status', 'running')
    analysis.set('model', 'fast')
    $app.save(analysis)

    try {
      const allReviews = $app.findRecordsByFilter(
        'review',
        'business_id = {:bid}',
        '-reviewed_at',
        100000,
        0,
        { bid: businessId },
      )

      let totalRating = 0,
        validCount = 0,
        answeredCount = 0
      const reviewsWithText = []
      for (const rv of allReviews) {
        const rating = rv.get('rating')
        if (typeof rating === 'number' && rating > 0) {
          totalRating += rating
          validCount++
        }
        if (rv.get('replied')) answeredCount++
        const text = rv.getString('text')
        if (text && text.trim()) reviewsWithText.push(rv)
      }
      const avgRating = validCount > 0 ? totalRating / validCount : 0
      const pctAnswered = allReviews.length > 0 ? (answeredCount / allReviews.length) * 100 : 0

      if (reviewsWithText.length === 0) {
        analysis.set('status', 'done')
        analysis.set('summary', 'Nao ha avaliacoes com texto para analise tematica.')
        analysis.set('metrics', {
          avg_rating: avgRating,
          pct_answered: pctAnswered,
          total_reviews: allReviews.length,
        })
        analysis.set('reviews_analyzed', allReviews.length)
        analysis.set('completed_at', new Date().toISOString())
        $app.save(analysis)
        return e.json(200, { status: 'done', themes: 0 })
      }

      const MAX_REVIEWS = 60
      const reviewsToCluster = reviewsWithText.slice(0, MAX_REVIEWS)
      const embeddings = []
      for (const rv of reviewsToCluster) {
        let emb = rv.get('text_embedding')
        if (!emb || !Array.isArray(emb) || emb.length !== 1536) {
          try {
            const res = $ai.embed({ input: rv.getString('text').trim() })
            emb = res.data[0].embedding
          } catch (_) {
            emb = null
          }
        }
        embeddings.push(emb)
      }

      const SIM_THRESHOLD = 0.72
      const assigned = new Array(reviewsToCluster.length).fill(false)
      const clusters = []
      for (let i = 0; i < reviewsToCluster.length; i++) {
        if (assigned[i] || !embeddings[i]) continue
        const cluster = [i]
        assigned[i] = true
        for (let j = i + 1; j < reviewsToCluster.length; j++) {
          if (assigned[j] || !embeddings[j]) continue
          let dot = 0,
            normA = 0,
            normB = 0
          const a = embeddings[i],
            b = embeddings[j]
          for (let k = 0; k < a.length; k++) {
            dot += a[k] * b[k]
            normA += a[k] * a[k]
            normB += b[k] * b[k]
          }
          const sim = dot / (Math.sqrt(normA) * Math.sqrt(normB))
          if (sim >= SIM_THRESHOLD) {
            cluster.push(j)
            assigned[j] = true
          }
        }
        clusters.push(cluster)
      }
      clusters.sort((a, b) => b.length - a.length)
      const selectedClusters = clusters.slice(0, 15)

      const themeCol = $app.findCollectionByNameOrId('theme')
      const themeReviewCol = $app.findCollectionByNameOrId('theme_review')
      const bizName = business.getString('name')
      const bizVertical = business.getString('vertical')
      const bizAddress = business.getString('address')
      const sentimentCounts = { positive: 0, neutral: 0, negative: 0 }
      const themesToSave = []

      const systemPromptPtBr =
        'Voce e um analista de avaliacoes de negocios locais. ' +
        'Toda a sua resposta DEVE ser exclusivamente em Portugues do Brasil (PT-BR). ' +
        'Nao utilize outros idiomas sob nenhuma circunstancia. ' +
        'Responda apenas com JSON valido, sem markdown.'

      for (const cluster of selectedClusters) {
        const reviewTexts = cluster.slice(0, 12).map(function (idx) {
          const rv = reviewsToCluster[idx]
          return (
            (rv.getString('author_name') || 'Anonimo') +
            ' (' +
            (rv.get('rating') || 'N/A') +
            '*): ' +
            rv.getString('text').substring(0, 300)
          )
        })
        const prompt =
          'Voce e um analista de avaliacoes. Analise o grupo de avaliacoes abaixo para a empresa "' +
          bizName +
          '" (' +
          bizVertical +
          '), localizada em ' +
          bizAddress +
          '.\n\n' +
          'IMPORTANTE: Todo o conteudo gerado (label, summary, action_points, sample_quotes) DEVE ser escrito em Portugues do Brasil (PT-BR).\n' +
          'Use terminologia em portugues para os temas (exemplos: "Atendimento" em vez de "Service", "Limpeza" em vez de "Cleanliness", "Qualidade" em vez de "Quality", "Preco" em vez de "Price", "Ambiente" em vez de "Ambiance", "Espera" em vez de "Wait", "Equipe" em vez de "Staff").\n' +
          'Preserve o contexto do tipo de negocio (' +
          bizVertical +
          ') mas traduza todos os termos para portugues.\n' +
          'REGRAS CRITICAS para os action_points:\n' +
          '- Cada action_point DEVE ser especifico e mensuravel. Evite frases genericas como "Melhorar o atendimento" ou "Treinar a equipe".\n' +
          '- Cada action_point DEVE ser baseado em evidencia: cite detalhes especificos mencionados nas avaliacoes, como dias da semana, horarios, numeros recorrentes, nomes de pratos, ou situacoes concretas. Exemplo: "Reforcar a equipe de garcons aos sabados a noite, periodo com maior volume de reclamacoes de espera" em vez de "Aumentar o quadro de funcionarios".\n' +
          '- Cada action_point DEVE ser executavel dentro da semana atual (acao de curto prazo). Nao proponha reformas, redesign de cardapio ou projetos de longo prazo.\n' +
          '- Escreva cada action_point em uma unica frase clara e direta, com um verbo de acao no inicio.\n\n' +
          'Avaliacoes:\n' +
          reviewTexts.join('\n') +
          '\n\nIdentifique o tema principal. Retorne APENAS um JSON valido:\n' +
          '{"label":"Nome em Portugues","category":"quality|service|staff|wait|price|ambiance|cleanliness|other","sentiment":"positive|neutral|negative","impact":1,"summary":"Descricao em Portugues","action_points":[{"id":"ap1","text":"Acao em Portugues","done":false}],"sample_quotes":["trecho 1"]}'

        let themeData = null
        try {
          const reply = $ai.chat({
            model: 'fast',
            messages: [
              { role: 'system', content: systemPromptPtBr },
              { role: 'user', content: prompt },
            ],
          })
          let content = reply.choices[0].message.content.trim()
          if (content.startsWith('```')) {
            content = content.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
          }
          try {
            themeData = JSON.parse(content)
          } catch (_) {
            const s = content.indexOf('{'),
              e2 = content.lastIndexOf('}')
            if (s >= 0 && e2 > s) themeData = JSON.parse(content.substring(s, e2 + 1))
          }
        } catch (err) {
          $app.logger().error('AI diagnosis failed for cluster', 'error', err.message || '')
        }
        if (!themeData || !themeData.label) continue

        const frequency = cluster.length
        const sw =
          themeData.sentiment === 'negative' ? 3 : themeData.sentiment === 'neutral' ? 2 : 1
        const impact = Math.min(Math.max(parseInt(themeData.impact) || 3, 1), 5)
        const priorityScore = impact * frequency * sw
        sentimentCounts[themeData.sentiment] = (sentimentCounts[themeData.sentiment] || 0) + 1
        const clusterRatings = cluster
          .map(function (idx) {
            return reviewsToCluster[idx].get('rating')
          })
          .filter(function (r) {
            return typeof r === 'number' && r > 0
          })
        const clusterAvgRating =
          clusterRatings.length > 0
            ? Math.round(
                (clusterRatings.reduce(function (a, b) {
                  return a + b
                }, 0) /
                  clusterRatings.length) *
                  10,
              ) / 10
            : 0
        themesToSave.push({
          themeData: themeData,
          reviewIds: cluster.map(function (idx) {
            return reviewsToCluster[idx].id
          }),
          frequency: frequency,
          priorityScore: priorityScore,
          impact: impact,
          avgRating: clusterAvgRating,
        })
      }

      if (themesToSave.length === 0) {
        const allTexts = reviewsWithText.slice(0, 30).map(function (rv) {
          return (
            (rv.getString('author_name') || 'Anonimo') +
            ' (' +
            (rv.get('rating') || 'N/A') +
            '*): ' +
            rv.getString('text').substring(0, 300)
          )
        })
        const fbPrompt =
          'Voce e um analista de avaliacoes. Analise as avaliacoes para "' +
          bizName +
          '" (' +
          bizVertical +
          '), ' +
          bizAddress +
          '.\n\n' +
          'IMPORTANTE: Todo o conteudo gerado DEVE ser escrito exclusivamente em Portugues do Brasil (PT-BR).\n' +
          'Use terminologia em portugues para os temas (exemplos: "Atendimento", "Limpeza", "Qualidade", "Preco", "Ambiente", "Espera", "Equipe").\n' +
          'Preserve o contexto do tipo de negocio (' +
          bizVertical +
          ') mas traduza todos os termos para portugues.\n' +
          'REGRAS CRITICAS para os action_points:\n' +
          '- Cada action_point DEVE ser especifico e mensuravel. Evite frases genericas como "Melhorar o atendimento" ou "Treinar a equipe".\n' +
          '- Cada action_point DEVE ser baseado em evidencia: cite detalhes especificos mencionados nas avaliacoes, como dias da semana, horarios, numeros recorrentes, nomes de pratos, ou situacoes concretas. Exemplo: "Reforcar a equipe de garcons aos sabados a noite, periodo com maior volume de reclamacoes de espera" em vez de "Aumentar o quadro de funcionarios".\n' +
          '- Cada action_point DEVE ser executavel dentro da semana atual (acao de curto prazo). Nao proponha reformas, redesign de cardapio ou projetos de longo prazo.\n' +
          '- Escreva cada action_point em uma unica frase clara e direta, com um verbo de acao no inicio.\n\n' +
          'Avaliacoes:\n' +
          allTexts.join('\n') +
          '\n\nIdentifique todos os temas. Retorne APENAS um array JSON:\n' +
          '[{"label":"Nome em Portugues","category":"quality|service|staff|wait|price|ambiance|cleanliness|other","sentiment":"positive|neutral|negative","impact":1,"summary":"Descricao em Portugues","action_points":[{"id":"ap1","text":"Acao em Portugues","done":false}],"sample_quotes":["trecho 1"]}]'
        try {
          const reply = $ai.chat({
            model: 'fast',
            messages: [
              { role: 'system', content: systemPromptPtBr },
              { role: 'user', content: fbPrompt },
            ],
          })
          let content = reply.choices[0].message.content.trim()
          if (content.startsWith('```')) {
            content = content.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
          }
          let themesArray
          try {
            themesArray = JSON.parse(content)
          } catch (_) {
            const s = content.indexOf('['),
              e2 = content.lastIndexOf(']')
            if (s >= 0 && e2 > s) themesArray = JSON.parse(content.substring(s, e2 + 1))
          }
          if (Array.isArray(themesArray)) {
            for (const td of themesArray) {
              if (!td.label) continue
              const sw = td.sentiment === 'negative' ? 3 : td.sentiment === 'neutral' ? 2 : 1
              const impact = Math.min(Math.max(parseInt(td.impact) || 3, 1), 5)
              const priorityScore = impact * reviewsWithText.length * sw
              const fbRatings = reviewsWithText
                .map(function (rv) {
                  return rv.get('rating')
                })
                .filter(function (r) {
                  return typeof r === 'number' && r > 0
                })
              const fbAvgRating =
                fbRatings.length > 0
                  ? Math.round(
                      (fbRatings.reduce(function (a, b) {
                        return a + b
                      }, 0) /
                        fbRatings.length) *
                        10,
                    ) / 10
                  : 0
              sentimentCounts[td.sentiment] = (sentimentCounts[td.sentiment] || 0) + 1
              themesToSave.push({
                themeData: td,
                reviewIds: reviewsWithText.map(function (rv) {
                  return rv.id
                }),
                frequency: reviewsWithText.length,
                priorityScore: priorityScore,
                impact: impact,
                avgRating: fbAvgRating,
              })
            }
          }
        } catch (err) {
          $app.logger().error('Fallback LLM failed', 'error', err.message || '')
        }
      }

      themesToSave.sort(function (a, b) {
        return b.priorityScore - a.priorityScore
      })
      const totalThemes = themesToSave.length

      for (let i = 0; i < themesToSave.length; i++) {
        const t = themesToSave[i]
        const theme = new Record(themeCol)
        theme.set('analysis_id', analysisId)
        theme.set('label', t.themeData.label)
        theme.set('category', t.themeData.category || 'other')
        theme.set('sentiment', t.themeData.sentiment || 'neutral')
        theme.set('priority', i + 1)
        theme.set('priority_score', t.priorityScore)
        theme.set('frequency', t.frequency)
        theme.set('avg_rating', t.avgRating || 0)
        theme.set('summary', t.themeData.summary || '')
        theme.set('action_points', t.themeData.action_points || [])
        theme.set('sample_quotes', t.themeData.sample_quotes || [])
        $app.save(theme)
        for (const rid of t.reviewIds) {
          const tr = new Record(themeReviewCol)
          tr.set('theme_id', theme.id)
          tr.set('review_id', rid)
          $app.save(tr)
        }
      }

      const topLabels = themesToSave
        .slice(0, 5)
        .map(function (t) {
          return t.themeData.label
        })
        .join(', ')
      const summary =
        'Análise de ' +
        allReviews.length +
        ' avaliações. ' +
        totalThemes +
        ' temas identificados, como: ' +
        topLabels +
        '. Negativos: ' +
        sentimentCounts.negative +
        ', Positivos: ' +
        sentimentCounts.positive +
        ', Neutros: ' +
        sentimentCounts.neutral +
        '.'

      analysis.set('status', 'done')
      analysis.set('summary', summary)
      analysis.set('metrics', {
        avg_rating: avgRating,
        pct_answered: pctAnswered,
        positive_percentage: totalThemes > 0 ? (sentimentCounts.positive / totalThemes) * 100 : 0,
        negative_percentage: totalThemes > 0 ? (sentimentCounts.negative / totalThemes) * 100 : 0,
        neutral_percentage: totalThemes > 0 ? (sentimentCounts.neutral / totalThemes) * 100 : 0,
        total_reviews: allReviews.length,
      })
      analysis.set('reviews_analyzed', allReviews.length)
      analysis.set('completed_at', new Date().toISOString())
      $app.save(analysis)

      return e.json(200, { status: 'done', themes: totalThemes })
    } catch (err) {
      analysis.set('status', 'failed')
      analysis.set('error', (err.message || 'Unknown error').substring(0, 500))
      analysis.set('completed_at', new Date().toISOString())
      $app.save(analysis)
      $app.logger().error('analysis failed', 'analysis_id', analysisId, 'error', err.message || '')
      return e.json(500, { status: 'failed', error: err.message || 'Unknown error' })
    }
  },
  $apis.requireAuth(),
)
