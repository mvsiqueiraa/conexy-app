-- Pré-cadastros vindos do site (landing page). Antes do app, sem login.
-- Qualquer visitante pode INSERIR; ninguém além de admins pode LER.

create table public.pre_cadastros (
  id                 uuid primary key default gen_random_uuid(),
  tipo               text not null check (tipo in ('empresa', 'motorista', 'barqueiro')),
  nome               text not null check (char_length(nome) between 2 and 120),
  empresa            text check (empresa is null or char_length(empresa) <= 160),
  whatsapp           text not null check (whatsapp ~ '^\+55[0-9]{10,11}$'),
  cidade             text not null check (char_length(cidade) between 2 and 80),
  uf                 char(2),
  veiculo            text check (veiculo is null or char_length(veiculo) <= 40),
  embarcacao         text check (embarcacao is null or char_length(embarcacao) <= 120),
  rota               text check (rota is null or char_length(rota) <= 160),
  consentimento_lgpd boolean not null check (consentimento_lgpd),
  origem             text not null default 'site' check (char_length(origem) <= 40),
  status             text not null default 'novo' check (status in ('novo', 'contatado', 'convertido', 'descartado')),
  observacao         text,
  created_at         timestamptz not null default now()
);
create index pre_cadastros_status_idx on public.pre_cadastros (status, created_at desc);

alter table public.pre_cadastros enable row level security;

-- Visitante: só insere um registro novo, sempre com status 'novo' e sem observação interna.
create policy pre_cadastros_insert on public.pre_cadastros
  for insert to anon, authenticated
  with check (status = 'novo' and observacao is null and consentimento_lgpd);

-- Equipe: lê e atualiza o funil de atendimento.
create policy pre_cadastros_admin_select on public.pre_cadastros
  for select to authenticated using (public.eh_admin());
create policy pre_cadastros_admin_update on public.pre_cadastros
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

grant insert on public.pre_cadastros to anon;
