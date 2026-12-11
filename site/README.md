# Site CONEXY (landing page + pré-cadastro)

Página única, HTML puro, sem build. Abre direto no navegador: `site/index.html`.

## Para onde vão os pré-cadastros

O formulário grava na tabela `pre_cadastros` do Supabase (migração `20261211000000_pre_cadastros.sql`).
Visitantes só conseguem **inserir**; ler a lista é só para usuários com papel `admin`.

Enquanto `CONEXY_CONFIG` estiver vazio, o site roda em **modo demonstração** e avisa que nada foi enviado.

## Colocar no ar

1. Aplique a migração no projeto Supabase: `npm run db:push`
   (ou cole o arquivo no SQL Editor do Supabase e clique em Run).
2. Em `site/index.html`, preencha no bloco `CONEXY_CONFIG`:
   ```js
   window.CONEXY_CONFIG = {
     supabaseUrl: "https://SEU-PROJETO.supabase.co",
     supabaseAnonKey: "SUA-ANON-KEY"
   };
   ```
   A *anon key* é pública por natureza; quem protege os dados são as regras (RLS) do banco.
3. Publique a pasta `site/` em qualquer hospedagem estática:
   - **Netlify Drop**: arraste a pasta em app.netlify.com/drop.
   - **Vercel**: importe o repositório e defina *Root Directory* = `site`.
   - **GitHub Pages**: *Settings → Pages*, branch `main`, pasta `/site` (exige mover para `/docs` ou usar uma Action).
4. Aponte o domínio (ex.: `conexy.com.br`) na hospedagem escolhida.

## Ver os cadastros

No Supabase: *Table Editor → pre_cadastros*. Use a coluna `status`
(`novo` → `contatado` → `convertido` ou `descartado`) para controlar o atendimento.

## Imagens

Logo, símbolo e fotos foram extraídos do Manual de Identidade Visual (`img/`).
Quando a agência entregar os arquivos oficiais em alta, substitua mantendo os mesmos nomes.
