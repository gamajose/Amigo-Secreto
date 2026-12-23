# 🎁 Amigo Secreto 2.0 — Sorteio Inteligente & Experiência Festiva

Web App + **PWA Mobile-First** reformulado do zero para organizar sorteios de Amigo Secreto em família, entre amigos ou em empresas — com foco em **privacidade real (criptografia no banco)**, **simplicidade à prova de idosos** e **todos os diferenciais dos melhores apps do mercado**.

---

## ✨ Principais Funcionalidades

- **📱 Web App + PWA Instalável:** Funciona perfeitamente no navegador do celular e pode ser instalado na tela inicial (iOS/Android/Desktop) sem precisar passar por loja de aplicativos.
- **🔐 Privacidade Real no Banco (AES-256-GCM):** Os pares sorteados são criptografados com AES-256-GCM e AAD vinculado ao par `(eventId, participantId)`. Nem o organizador nem quem acessar o banco de dados diretamente consegue descobrir quem tirou quem.
- **👵 À Prova de Idosos (Acesso Híbrido):**
  - **Organizador:** cria conta segura (e-mail + senha com `scrypt` e cookie `HttpOnly`).
  - **Participantes:** **não precisam criar conta!** Entram em 1 toque pelo **Link Mágico** enviado no WhatsApp ou digitando o **Código do Evento + PIN de 6 dígitos, CPF ou Telefone**.
  - Botão **Letra Grande (Modo Fácil)** disponível em todas as telas.
- **🧠 Sorteio Inteligente com Grupos & Restrições:**
  - Grupos familiares/equipes (pessoas do mesmo grupo não se tiram).
  - Restrições pontuais ou mútuas (ex: casais ou quem já se tirou no ano passado).
  - Validação automática de viabilidade antes de sortear.
- **💝 Lista de Desejos (Wishlist) Completa:** Links de loja, preço estimado, prioridade, tamanhos de roupa/calçado e seção destacada de **"O que NÃO quero ganhar / Alergias"**.
- **💬 WhatsApp em 1 Toque & Importação em Lote:** Cole uma lista do WhatsApp para cadastrar todos de uma vez, compartilhe link de auto-inscrição ou dispare convites/revelações personalizadas pelo WhatsApp.
- **🎉 Envelope Interativo + Painel de Status:** Tela de suspense com confetes na revelação, botão de esconder tela (privacidade) e acompanhamento no painel do organizador de quem já abriu o sorteio.
- **🕵️ Chat Anônimo Criptografado:** Envie perguntas anônimas para quem você tirou e responda às mensagens do seu Amigo Secreto sem revelar identidades — com `pairHash` cego (HMAC) e mensagens cifradas.
- **🎨 6 Modos de Jogo:** Tradicional, Natal em Família, Amigo da Onça, Amigo Chocolate, Corporativo/Equipe e Personalizado.

---

## 🛠️ Stack Tecnológica

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Estilo:** Tailwind CSS + Lucide Icons + Canvas Confetti
- **Banco & ORM:** Prisma ORM (SQLite pronto para rodar localmente sem Docker; schema PostgreSQL pronto em `prisma/schema.postgresql.prisma`)
- **Validação & Segurança:** Zod, Node `crypto` nativo (`scrypt`, `AES-256-GCM`, `HMAC-SHA256`, `randomInt`)
- **Testes:** Vitest

---

## 🚀 Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Gerar Prisma Client e criar banco local
npx prisma generate
npx prisma db push

# 4. (Opcional) Popular com evento de demonstração
npm run db:seed
# Organizador demo: demo@amigosecreto.app / demo1234
# Código do evento demo: NATAL-DEMO-2026

# 5. Iniciar servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## 🧪 Testes & Validação

```bash
npm test         # Executa suíte Vitest (sorteio, criptografia e auth)
npm run typecheck # Verifica tipagem TypeScript estrita
npm run build    # Gera build de produção Next.js
```

---

## 🐳 Deploy com Docker ou PostgreSQL

```bash
docker compose up --build
```

Para produção com **PostgreSQL** (Neon, Supabase, Railway, RDS ou container próprio):
1. Substitua `prisma/schema.prisma` por `prisma/schema.postgresql.prisma`.
2. Configure `DATABASE_URL` com sua connection string PostgreSQL e defina uma `APP_SECRET` forte de 64 caracteres aleatórios.
3. Execute `npx prisma migrate deploy` e `npm run build && npm start`.
