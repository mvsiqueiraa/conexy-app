@AGENTS.md

## Como trabalhamos (duas sessões do Claude no mesmo projeto)

- O repositório no GitHub é a fonte da verdade. Antes de começar: `git pull`. Ao terminar: commit pequeno e `git push`.
- Cada tarefa em uma branch própria (`feat/recuperar-senha`, `fix/filtro-data`) e Pull Request para `main`. Nada de push direto em `main`.
- **Claude Code (máquina local):** o que precisa do computador e do celular — `npm run db:start` (Docker), rodar o app no Expo Go, testar com o banco real, gerar APK com EAS, revisar e fazer merge dos PRs.
- **Claude na nuvem (claude.ai):** features e correções em branches, migrações novas, documentação, revisão de PRs.
- Antes de abrir PR: `npm run typecheck` e `npm run db:test` passando.
- Backlog e prioridades: `docs/BACKLOG_MVP.md` — marque ✅ o que for concluído no mesmo PR.
