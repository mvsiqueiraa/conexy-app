# Arquitetura · CONEXY MVP 1.0

## Visão geral

```
 App Expo (Android · iOS · Web)
   │  supabase-js (anon key + JWT do usuário)
   ▼
 Supabase
   ├─ Auth (e-mail/senha)
   ├─ PostgREST  →  tabelas com RLS por papel
   ├─ RPC        →  aceitar_proposta · atualizar_status_frete · contato_da_contraparte
   └─ Postgres   →  triggers de auditoria e telemetria
```

Não há servidor próprio no MVP. Toda regra que importa para confiança (quem aceita, quem muda status, quando o telefone aparece) vive **no banco**, não no app — um app modificado não consegue burlar.

## Papéis

| Papel | Pode |
|---|---|
| `empresa` | Publicar e editar fretes enquanto abertos; ver propostas recebidas; aceitar uma; cancelar; confirmar conclusão |
| `motorista` / `barqueiro` | Ver fretes abertos; enviar uma proposta ativa por frete; retirar; informar coleta e entrega; desistir com motivo |
| `admin` | Tudo, inclusive ler telemetria e aprovar verificações. Só é atribuído direto no banco |

## Máquina de estados do frete

```
aberto ──(1ª proposta)──▶ em_negociacao ──(empresa aceita)──▶ confirmado
                                                               │
                                     (transportador) em_transito ◀┘
                                                     │
                                     (transportador) entregue
                                                     │
                                         (empresa) concluido

cancelado ◀── empresa: aberto / em_negociacao / confirmado
          ◀── transportador: confirmado (motivo obrigatório)
```

- Status, transportador e valor fechado **só** mudam pelas funções RPC (um trigger bloqueia `update` direto).
- Cada transição grava uma linha em `frete_eventos` (trilha de auditoria — "fraude e descumprimento" nos riscos).
- Ao aceitar, as demais propostas viram `recusada` automaticamente.

## Privacidade

- O telefone (WhatsApp) da contraparte só é entregue por `contato_da_contraparte`, e só depois do aceite, para as duas partes do frete.
- Documentos (CPF/CNPJ/CNH/ANTT/Capitania) ficam em `verificacoes`, visíveis só ao dono e a admins.
- Ponto de atenção: `perfis` ainda é legível por usuários logados (inclui a coluna telefone). Antes de abrir além do piloto, troque por uma view pública sem telefone.

## Telemetria (funil do piloto)

| Evento | Origem |
|---|---|
| `frete_publicado`, `proposta_enviada`, `proposta_aceita`, `frete_cancelado`, `frete_concluido` | Banco (trigger/RPC) — confiável |
| `app_aberto`, `frete_visualizado`, `filtro_aplicado`, `contato_whatsapp` | App |

A view `funil_diario` resume por dia: publicados, visualizações, propostas, fechamentos, cancelamentos, concluídos e usuários ativos. Ligue o Metabase ou consulte no Studio.

## Decisões e próximos passos técnicos

- **Notificações push** (proposta recebida / aceita) — Expo Notifications + Edge Function no 1.1.
- **Fotos e comprovantes** — Supabase Storage com política por frete.
- **Offline** para operação fluvial — fila local de mudanças de status, quando os dados do piloto justificarem.
- **Pagamento/escrow, GPS em tempo real, roteirização** — fora do MVP, conforme o documento estratégico.
