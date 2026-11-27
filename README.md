# CONEXY · App (MVP 1.0)

Marketplace de fretes rodoviários e fluviais com entrada em Santarém e no Oeste do Pará.
Este repositório é o ambiente de desenvolvimento do app: **Expo (React Native) + Supabase (Postgres, Auth, RLS)**.

> Meta: piloto controlado em **dezembro de 2026** — uma empresa publica uma carga, um motorista ou barqueiro encontra, propõe, a empresa aceita e o frete termina com histórico.

---

## O que já vem pronto

| Camada | Conteúdo |
|---|---|
| App (`src/app`) | Login, cadastro, escolha de papel (empresa / motorista / barqueiro), lista de fretes com filtros (modal, origem, destino), publicação de frete, detalhe com proposta, aceite, status, cancelamento com motivo, histórico, contato por WhatsApp liberado após o aceite, perfil e suporte |
| Tema (`src/theme`) | Cores e tipografia do Manual de Identidade (Azul Noite, Azul Profundo, Laranja Amazonas, Cobre, Prata · Montserrat) |
| Banco (`supabase/migrations`) | Tabelas, regras de aceite e de status no servidor, trilha de auditoria, telemetria do funil, RLS por papel, view `funil_diario` |
| Dados de teste (`supabase/seed.sql`) | 3 usuários e 4 fretes de Santarém para o ambiente local |
| Testes (`scripts/testar-banco.mjs`) | Roda a jornada inteira e 10 tentativas de abuso num Postgres em memória — sem Docker |
| Build (`eas.json`) | Perfis development / preview (APK para o piloto) / production |
| CI (`.github/workflows/ci.yml`) | Typecheck + teste do banco a cada push/PR |

## Pré-requisitos

- Node.js 20+ (testado com 22)
- Celular com o app **Expo Go** (Android ou iOS) — ou só o navegador para começar
- Para o banco local: **Docker Desktop** rodando (o Supabase CLI já vem nas dependências)
- Conta gratuita em [supabase.com](https://supabase.com) e em [expo.dev](https://expo.dev) quando for publicar

## Começando (10 minutos)

```bash
npm install
npm run db:test          # confere migrações e regras de segurança (não precisa de Docker)
```

### Opção A — Supabase local (recomendado para desenvolver)

```bash
npm run db:start         # sobe Postgres/Auth/Studio no Docker e aplica migrações + seed
cp .env.example .env     # cole a "anon key" que o comando acima mostrou
npm start                # abre o Expo; leia o QR code com o Expo Go, ou tecle "w" para web
```

- Studio do banco: http://127.0.0.1:54323
- Usuários de teste (senha `conexy123`): `empresa@conexy.dev`, `motorista@conexy.dev`, `barqueiro@conexy.dev`
- No celular físico, troque `127.0.0.1` no `.env` pelo IP do computador na rede Wi-Fi.
- `npm run db:reset` recria o banco do zero (migrações + seed).

### Opção B — Supabase na nuvem (para o piloto)

1. Crie um projeto em supabase.com (região **São Paulo**).
2. `npx supabase login` e `npx supabase link --project-ref <ref-do-projeto>`
3. `npm run db:push` — aplica as migrações (o seed **não** vai para a nuvem).
4. Em *Project Settings → API*, copie URL e anon key para o `.env`.
5. Em *Authentication → Providers → Email*, decida se exige confirmação de e-mail no piloto.

## Comandos

| Comando | Para quê |
|---|---|
| `npm start` | Servidor de desenvolvimento Expo |
| `npm run typecheck` | Verificação de tipos |
| `npm run db:test` | Jornada + RLS em Postgres em memória |
| `npm run db:start` / `db:reset` | Supabase local |
| `npm run db:push` | Envia migrações ao projeto na nuvem |
| `npm run db:types` | Gera `src/lib/database.types.ts` a partir do banco real |
| `npm run build:preview` | APK Android para distribuir aos parceiros do piloto (EAS) |

## Estrutura

```
src/
  app/                  rotas (Expo Router) — cada arquivo é uma tela
    _layout.tsx         fontes, sessão e proteção de rotas por estado de login/perfil
    login.tsx, cadastro.tsx, onboarding.tsx
    (tabs)/             Fretes · Publicar (empresa) · Propostas (transportador) · Perfil
    frete/[id].tsx      detalhe, proposta, aceite, status, cancelamento, histórico
  components/           UI base com o tema da marca
  lib/                  supabase, telemetria, formatação, tipos
  providers/auth.tsx    sessão + perfil
  theme/                tokens do Manual de Identidade
supabase/
  migrations/           esquema versionado (nunca edite uma migração já aplicada; crie outra)
  seed.sql              dados locais de demonstração
docs/                   arquitetura e backlog do MVP
```

## Pendências antes do piloto

- **Logo oficial**: colocar os arquivos em `assets/brand/` e trocar o texto "CONEXY" do login pela imagem; gerar ícone do app (só o X sobre Azul Noite) e splash. O manual proíbe digitar o logotipo.
- **Número do suporte** em `EXPO_PUBLIC_SUPORTE_WHATSAPP`.
- **Termos de uso e política de privacidade** (LGPD) — exigidos pelas lojas e pelo cadastro.
- Ver os portões de qualidade em [`docs/BACKLOG_MVP.md`](docs/BACKLOG_MVP.md).
