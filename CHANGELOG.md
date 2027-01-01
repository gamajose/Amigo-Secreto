# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo seguindo [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [2.0.1] - 2027-01-01

### Adicionado
- `AGENTS.md` com ponteiros de navegação, comandos de verificação (`typecheck`, `lint`, `test`) e invariantes de privacidade/Git.
- `GLOSSARY.md` estabelecendo a linguagem ubíqua do domínio (`Organizer`, `Event`, `Participant`, `Encrypted Match`, `Exclusion`, `Wishlist Item`).

## [2.0.0] - 2026-12-23

### Reformulação Completa do Zero (Web App + PWA Mobile-First)

- **Arquitetura Full-Stack Moderna:** Reescrito do zero em **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS + Prisma ORM**, substituindo o protótipo incompleto em Express da v1.
- **PWA Mobile-First Instalável:** Manifesto Web (`manifest.ts`), ícones vetoriais/maskable, Service Worker (`public/sw.js`) e banner de instalação na tela inicial.
- **Autenticação Híbrida Segura:**
  - Organizadores com cadastro/login usando hash `scrypt` com salt aleatório e sessão via cookie `HttpOnly` assinado com HMAC-SHA256.
  - Participantes entram **sem precisar criar conta**: via **Link Mágico** em 1 toque no WhatsApp (`/p/[token]`), página pública do evento (`/e/[slug]`) ou entrada manual (`/entrar`) usando **PIN de 6 dígitos, CPF ou Telefone**.
- **Acessibilidade ("À Prova de Idosos"):** Toggle global **Letra Grande (Modo Fácil)** persistido no navegador, contrastes altos, passos numerados e botão de ocultar nome na tela (modo privacidade).
- **Motor de Sorteio Inteligente & Criptografado:**
  - Algoritmo de busca com heurística MRV + backtracking aleatório criptográfico (`crypto.randomInt`), garantindo bijeção perfeita sem autossorteio.
  - Suporte completo a **Grupos/Famílias** (membros do mesmo grupo não se tiram) e **Restrições Individuais/Bidirecionais** (ex: casais ou quem se tirou ano passado).
  - Validação prévia de viabilidade em tempo real no painel do organizador.
  - **Criptografia AES-256-GCM com AAD** vinculada a `(eventId, participantId)` no banco de dados — nem o organizador nem quem inspecionar o banco consegue ver quem tirou quem.
- **Lista de Desejos (Wishlist) Completa:** Itens com links de loja, faixa de preço estimada, prioridade, tamanhos de roupa/calçado e seção destacada de **"O que NÃO quero ganhar / Alergias"**.
- **Compartilhamento Inteligente via WhatsApp:** Mensagens prontas personalizadas por participante (convite antes do sorteio e link secreto de revelação depois do sorteio), além de importação em lote colando listas do WhatsApp.
- **Experiência de Revelação & Painel de Status:** Contagem regressiva de suspense, envelope interativo com chuva de confetes (`canvas-confetti`) e acompanhamento em tempo real no painel do organizador de quem já abriu o sorteio (sem expor os pares).
- **Chat Anônimo Criptografado:** Conversa bidirecional entre quem tirou (anônimo) e quem foi tirado usando `pairHash` cego (HMAC-SHA256) e corpo cifrado com AES-256-GCM, mantendo zero rastreabilidade dos pares no banco.
- **6 Modos de Jogo:** Tradicional, Natal em Família, Amigo da Onça, Amigo Chocolate, Corporativo/Equipe e Personalizado.
- **Testes & Deploy:** Suíte automatizada com **Vitest** (motor de sorteio, criptografia, autenticação), `Dockerfile`, `docker-compose.yml` e schema de referência para PostgreSQL.

## [1.0.0] - 2024-03-15

- Protótipo inicial de API em Express + Prisma + PostgreSQL com autenticação básica por data e rotas parciais de eventos.
