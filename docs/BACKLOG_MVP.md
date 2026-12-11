# Backlog · MVP 1.0 (dezembro/2026)

Escopo tirado do Documento Estratégico (seção 06). ✅ = já existe no código-base · ⬜ = a fazer.

## O que o MVP precisa permitir

| Requisito do documento | Situação |
|---|---|
| Cadastro de empresa, motorista e barqueiro com dados mínimos por perfil | ✅ onboarding por papel |
| Publicação de frete: origem, destino, carga, peso, data, observações | ✅ + modal, volume e valor sugerido |
| Listagem e filtros para encontrar oportunidades | ✅ modal, origem, destino · ⬜ filtro por data e peso máximo |
| Contato, proposta ou negociação com registro da confirmação | ✅ proposta com valor/prazo/mensagem, aceite no servidor, WhatsApp após aceite |
| Atualização manual de status e suporte a incidentes | ✅ status por papel com trilha · ✅ botão de suporte · ⬜ painel interno para o responsável por incidentes |
| Telemetria: publicação, interesse, fechamento, cancelamento, retorno | ✅ eventos + view `funil_diario` |

## Para fechar antes do piloto

- ✅ Site com landing page e pré-cadastro (`site/`), gravando em `pre_cadastros`
- ⬜ Publicar o site (Netlify/Vercel) e apontar o domínio — ver `site/README.md`

- ⬜ Logo oficial, ícone do app e splash (arquivos do manual)
- ⬜ Recuperar senha (tela + link de e-mail)
- ⬜ Editar perfil e frete ainda aberto
- ⬜ Envio de documento para verificação (tabela `verificacoes` já existe) e marcação "verificado" pelo admin
- ⬜ Termos de uso e política de privacidade (LGPD), aceite no cadastro
- ⬜ Notificação de proposta recebida / aceita (push ou, no mínimo, e-mail)
- ⬜ Telefone fora da leitura pública de `perfis` (ver ARQUITETURA.md)
- ⬜ Projeto Supabase de produção (região São Paulo), backups ligados
- ⬜ APK de preview via EAS para os parceiros

## Portões de qualidade (do documento) — não abrir amplamente sem

- [ ] Fretes reais cadastrados por empresas âncora
- [ ] Jornada testada de ponta a ponta com usuários reais (empresa → transportador → conclusão)
- [ ] Suporte operacional definido (canal e horário)
- [ ] Segurança básica dos dados (RLS ✅, termos, telefone protegido)
- [ ] Uma pessoa responsável por incidentes
- [ ] Processo para mediar cancelamentos

Se algum portão não estiver pronto: piloto com acesso restrito a parceiros de confiança.

## Fora do MVP (não construir em dezembro)

Rastreamento GPS em tempo real · garantia financeira/escrow · automação fiscal · roteirização com IA · vários estados ao mesmo tempo · SaaS completo · cobrança de comissão (validar fechamento antes de cobrar).

## Ciclo bimestral (a partir de fev/2027)

Semanas 1–2 ouvir e medir · 3–4 priorizar · 5–7 construir e testar · 8 decidir se lança, reduz ou adia.
