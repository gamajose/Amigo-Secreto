# Amigo-Secreto — Regras e Ponteiros para Agentes

Web App & PWA Mobile-First (Next.js 15 App Router + React 19 + Prisma/SQLite + Zod + Vitest) para sorteio de Amigo Secreto com criptografia de pares, restrições, wishlist e chat anônimo.

## Ponteiros de Navegação

- Rotas & API: `src/app/` (`api/`, `dashboard/`, `e/`, `p/`, `entrar/`, `login/`, `cadastro/`)
- Componentes UI: `src/components/`
- Lógica de domínio & criptografia: `src/lib/`
- Vocabulário de domínio: `GLOSSARY.md`
- Schema & seeds do banco: `prisma/schema.prisma`, `prisma/schema.postgresql.prisma`, `prisma/seed.ts`
- Testes automatizados: `tests/` (`vitest.config.ts`)
- Deploy: `Dockerfile`, `docker-compose.yml`

## Comandos de Verificação

- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Testes: `npm test`
- Build completo: `npm run build`

## Invariantes & Fluxo Obrigatório

1. **Git / PR / SemVer:** criar branch dedicada a partir da `main` (`feat/...`, `fix/...`, `chore/...`), atualizar `VERSION`, `package.json` e `CHANGELOG.md`, abrir PR, fazer merge na `main` após checks passarem e publicar tag `vX.Y.Z`.
2. **Privacidade & Segredos:** nunca commitar `.env`, `prisma/dev.db`, chaves de criptografia, `cpfHash` real ou `magicToken` de usuários. Manter `encryptedMatch` criptografado em repouso.
3. **Integridade do Sorteio:** alterações no algoritmo de sorteio ou restrições (`Exclusion`) exigem testes de regressão em `tests/` provando ausência de auto-sorteio e respeito a todas as exclusões.
