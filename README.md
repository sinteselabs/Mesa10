# Mesa 10 | Projeto de referência da Turma 2

Esta cópia para estudo vem do protótipo do Don't Skip Challenge. Ela permite comparar as escolhas de produto e de implementação com as entregas das equipes A e B. O histórico começa na exportação do código para a turma.

## Um percurso para comparar

1. Em `src/pages/Avaliacoes.tsx`, acompanhe o caminho de uma avaliação até a sugestão de resposta. Compare a edição individual com o fluxo de `src/components/BatchReplyButton.tsx`. Onde o comerciante pode intervir?
2. Compare `src/pages/Analise.tsx` com `pocketbase/hooks/analyze.js`. Confira a origem das notas por tema e o que acontece quando uma avaliação muda.
3. Leia `pocketbase/hooks/cron_refresh_businesses.js`. A chamada ao Google aparece comentada. Indique quais evidências faltariam para demonstrar uma sincronização real.

## Ambiente de estudo

Use Node.js e npm em ambiente local. Copie `.env.example` para `.env` e aponte VITE_POCKETBASE_URL para sua própria instância de desenvolvimento. Rode `npm install` e `npm run dev` para iniciar o frontend. Para compilar, use `npm run build`. O comando `npm test` deste protótipo apenas informa que não há testes.

O frontend precisa de um backend compatível para autenticação e dados. As definições estão em `src/lib/pocketbase/schema.json`, `pocketbase/migrations/` e `pocketbase/hooks/`. A configuração de hospedagem do Skip não acompanha a cópia. Revise os hooks e suas dependências antes de configurar a instância. Use uma base vazia, crie seu próprio usuário e use apenas dados fictícios.

## O que mudou para distribuição

Foram retirados o endereço do ambiente original, a configuração do Skip, o lockfile binário do Bun e as migrações 0001 e 0009 que criavam uma conta fixa e dados vinculados a ela. A numeração das outras migrações foi preservada. As alterações se limitam à preparação da cópia, documentação e exclusões do Git. A aplicação não foi validada em produção.
