-- =====================================================================
-- CONEXY · MVP 1.0 (dez/2026) · esquema inicial
-- Jornada: empresa publica frete -> motorista/barqueiro propõe ->
-- empresa aceita -> status manual -> conclusão com histórico.
-- =====================================================================

-- ---------- Tipos ----------
create type public.papel as enum ('empresa', 'motorista', 'barqueiro', 'admin');
create type public.modal as enum ('rodoviario', 'fluvial', 'misto');
create type public.frete_status as enum (
  'aberto',          -- publicado, aguardando propostas
  'em_negociacao',   -- recebeu ao menos uma proposta
  'confirmado',      -- empresa aceitou uma proposta
  'em_transito',     -- transportador informou coleta/saída
  'entregue',        -- transportador informou entrega
  'concluido',       -- empresa confirmou a entrega (fecha o frete)
  'cancelado'
);
create type public.proposta_status as enum ('enviada', 'aceita', 'recusada', 'retirada');
create type public.verificacao_status as enum ('pendente', 'aprovada', 'reprovada');

-- ---------- Perfis ----------
-- Um perfil por usuário do Supabase Auth. Dados públicos para a contraparte.
create table public.perfis (
  id              uuid primary key references auth.users (id) on delete cascade,
  papel           public.papel not null,
  nome            text not null check (char_length(nome) between 2 and 120),
  telefone        text,                       -- WhatsApp, formato E.164 (+5593...)
  cidade          text,
  uf              char(2),
  -- empresa
  razao_social    text,
  -- motorista
  veiculo_tipo    text,                       -- ex.: truck, carreta, 3/4, VUC
  capacidade_kg   integer check (capacidade_kg is null or capacidade_kg > 0),
  -- barqueiro
  embarcacao_nome text,
  rotas           text[] not null default '{}', -- ex.: {'Santarém-Manaus','Santarém-Itaituba'}
  verificado      boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Documentos ficam fora de "perfis": só o dono e admins leem.
create table public.verificacoes (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  tipo        text not null check (tipo in ('cpf', 'cnpj', 'cnh', 'antt', 'capitania')),
  documento   text not null,
  status      public.verificacao_status not null default 'pendente',
  observacao  text,
  created_at  timestamptz not null default now(),
  revisado_em timestamptz
);

-- ---------- Fretes ----------
create table public.fretes (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references public.perfis (id) on delete restrict,
  origem_cidade       text not null,
  origem_uf           char(2) not null,
  destino_cidade      text not null,
  destino_uf          char(2) not null,
  modal               public.modal not null,
  tipo_carga          text not null,           -- ex.: alimentos, bebidas, materiais de construção
  peso_kg             numeric(12,2) not null check (peso_kg > 0),
  volume_m3           numeric(12,2) check (volume_m3 is null or volume_m3 > 0),
  data_coleta         date not null,
  valor_sugerido      numeric(12,2) check (valor_sugerido is null or valor_sugerido >= 0),
  observacoes         text,
  status              public.frete_status not null default 'aberto',
  transportador_id    uuid references public.perfis (id),
  proposta_aceita_id  uuid,
  valor_fechado       numeric(12,2),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index fretes_status_idx on public.fretes (status, data_coleta);
create index fretes_rota_idx on public.fretes (origem_cidade, destino_cidade);
create index fretes_empresa_idx on public.fretes (empresa_id);
create index fretes_transportador_idx on public.fretes (transportador_id);

-- ---------- Propostas ----------
create table public.propostas (
  id                 uuid primary key default gen_random_uuid(),
  frete_id           uuid not null references public.fretes (id) on delete cascade,
  transportador_id   uuid not null references public.perfis (id),
  valor              numeric(12,2) not null check (valor > 0),
  data_entrega_prev  date,
  mensagem           text,
  status             public.proposta_status not null default 'enviada',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index propostas_frete_idx on public.propostas (frete_id);
create index propostas_transportador_idx on public.propostas (transportador_id);
-- Uma proposta ativa por transportador por frete.
create unique index propostas_uma_ativa
  on public.propostas (frete_id, transportador_id) where status = 'enviada';

alter table public.fretes
  add constraint fretes_proposta_aceita_fk
  foreign key (proposta_aceita_id) references public.propostas (id);

-- ---------- Trilha de auditoria ----------
create table public.frete_eventos (
  id           bigint generated always as identity primary key,
  frete_id     uuid not null references public.fretes (id) on delete cascade,
  autor_id     uuid references public.perfis (id),
  status_de    public.frete_status,
  status_para  public.frete_status not null,
  nota         text,
  created_at   timestamptz not null default now()
);
create index frete_eventos_frete_idx on public.frete_eventos (frete_id, created_at);

-- ---------- Telemetria mínima do funil ----------
-- publicação, interesse, fechamento, cancelamento e retorno do usuário.
create table public.eventos_telemetria (
  id         bigint generated always as identity primary key,
  usuario_id uuid references auth.users (id) on delete set null,
  nome       text not null check (nome ~ '^[a-z_]{3,48}$'),
  frete_id   uuid references public.fretes (id) on delete set null,
  props      jsonb not null default '{}'::jsonb,
  plataforma text,
  created_at timestamptz not null default now()
);
create index eventos_nome_data_idx on public.eventos_telemetria (nome, created_at);

-- =====================================================================
-- Funções auxiliares
-- =====================================================================
create or replace function public.meu_papel()
returns public.papel
language sql stable security definer set search_path = public
as $$ select papel from public.perfis where id = auth.uid() $$;

create or replace function public.eh_transportador()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.meu_papel() in ('motorista', 'barqueiro'), false) $$;

create or replace function public.eh_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.meu_papel() = 'admin', false) $$;

-- Evita recursão de RLS entre fretes e propostas.
create or replace function public.tenho_proposta(p_frete_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.propostas
                      where frete_id = p_frete_id and transportador_id = auth.uid()) $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger perfis_updated before update on public.perfis
  for each row execute function public.set_updated_at();
create trigger fretes_updated before update on public.fretes
  for each row execute function public.set_updated_at();
create trigger propostas_updated before update on public.propostas
  for each row execute function public.set_updated_at();

-- Status, transportador e valor fechado só mudam pelas funções abaixo,
-- que ligam a flag "conexy.rpc" durante a transação.
create or replace function public.proteger_campos_frete()
returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('conexy.rpc', true), '') <> 'on' then
    if new.status is distinct from old.status
       or new.transportador_id is distinct from old.transportador_id
       or new.proposta_aceita_id is distinct from old.proposta_aceita_id
       or new.valor_fechado is distinct from old.valor_fechado
       or new.empresa_id is distinct from old.empresa_id then
      raise exception 'Use as funções aceitar_proposta / atualizar_status_frete para mudar o status do frete';
    end if;
  end if;
  return new;
end $$;
create trigger fretes_proteger before update on public.fretes
  for each row execute function public.proteger_campos_frete();

-- Registra a publicação na trilha de auditoria.
create or replace function public.registrar_publicacao()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.frete_eventos (frete_id, autor_id, status_de, status_para, nota)
  values (new.id, new.empresa_id, null, new.status, 'Frete publicado');
  insert into public.eventos_telemetria (usuario_id, nome, frete_id, props)
  values (new.empresa_id, 'frete_publicado', new.id,
          jsonb_build_object('modal', new.modal, 'origem', new.origem_cidade, 'destino', new.destino_cidade));
  return new;
end $$;
create trigger fretes_publicado after insert on public.fretes
  for each row execute function public.registrar_publicacao();

-- Primeira proposta coloca o frete "em negociação".
create or replace function public.ao_receber_proposta()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_status public.frete_status;
begin
  select status into v_status from public.fretes where id = new.frete_id for update;
  if v_status not in ('aberto', 'em_negociacao') then
    raise exception 'Este frete não está aceitando propostas';
  end if;
  if v_status = 'aberto' then
    perform set_config('conexy.rpc', 'on', true);
    update public.fretes set status = 'em_negociacao' where id = new.frete_id;
    perform set_config('conexy.rpc', 'off', true);
    insert into public.frete_eventos (frete_id, autor_id, status_de, status_para, nota)
    values (new.frete_id, new.transportador_id, 'aberto', 'em_negociacao', 'Primeira proposta recebida');
  end if;
  insert into public.eventos_telemetria (usuario_id, nome, frete_id, props)
  values (new.transportador_id, 'proposta_enviada', new.frete_id, jsonb_build_object('valor', new.valor));
  return new;
end $$;
create trigger propostas_recebida before insert on public.propostas
  for each row execute function public.ao_receber_proposta();

-- =====================================================================
-- Regras de aceite e de status (RPC)
-- =====================================================================

-- Empresa aceita uma proposta: frete confirmado, demais propostas recusadas.
create or replace function public.aceitar_proposta(p_proposta_id uuid)
returns public.fretes
language plpgsql security definer set search_path = public
as $$
declare
  v_prop  public.propostas;
  v_frete public.fretes;
  v_de    public.frete_status;
begin
  select * into v_prop from public.propostas where id = p_proposta_id for update;
  if not found then raise exception 'Proposta não encontrada'; end if;

  select * into v_frete from public.fretes where id = v_prop.frete_id for update;
  if v_frete.empresa_id <> auth.uid() then
    raise exception 'Apenas a empresa dona do frete pode aceitar propostas';
  end if;
  if v_frete.status not in ('aberto', 'em_negociacao') then
    raise exception 'Frete não está mais em negociação';
  end if;
  if v_prop.status <> 'enviada' then
    raise exception 'Proposta não está ativa';
  end if;
  v_de := v_frete.status;

  update public.propostas set status = 'aceita' where id = v_prop.id;
  update public.propostas set status = 'recusada'
    where frete_id = v_frete.id and id <> v_prop.id and status = 'enviada';

  perform set_config('conexy.rpc', 'on', true);
  update public.fretes
     set status = 'confirmado',
         transportador_id = v_prop.transportador_id,
         proposta_aceita_id = v_prop.id,
         valor_fechado = v_prop.valor
   where id = v_frete.id
   returning * into v_frete;
  perform set_config('conexy.rpc', 'off', true);

  insert into public.frete_eventos (frete_id, autor_id, status_de, status_para, nota)
  values (v_frete.id, auth.uid(), v_de, 'confirmado',
          format('Proposta aceita: R$ %s', v_prop.valor));

  insert into public.eventos_telemetria (usuario_id, nome, frete_id, props)
  values (auth.uid(), 'proposta_aceita', v_frete.id, jsonb_build_object('valor', v_prop.valor));

  return v_frete;
end $$;

-- Transições permitidas:
--   transportador: confirmado -> em_transito -> entregue
--   empresa:       entregue -> concluido; aberto/em_negociacao/confirmado -> cancelado
--   transportador: confirmado -> cancelado (desistência, com nota obrigatória)
create or replace function public.atualizar_status_frete(
  p_frete_id uuid,
  p_novo public.frete_status,
  p_nota text default null
)
returns public.fretes
language plpgsql security definer set search_path = public
as $$
declare
  v_frete public.fretes;
  v_uid   uuid := auth.uid();
  v_ok    boolean := false;
  v_de    public.frete_status;
begin
  select * into v_frete from public.fretes where id = p_frete_id for update;
  if not found then raise exception 'Frete não encontrado'; end if;
  v_de := v_frete.status;

  if v_uid = v_frete.transportador_id then
    v_ok := (v_de = 'confirmado' and p_novo = 'em_transito')
         or (v_de = 'em_transito' and p_novo = 'entregue')
         or (v_de = 'confirmado' and p_novo = 'cancelado');
  end if;
  if v_uid = v_frete.empresa_id then
    v_ok := v_ok
         or (v_de = 'entregue' and p_novo = 'concluido')
         or (v_de in ('aberto', 'em_negociacao', 'confirmado') and p_novo = 'cancelado');
  end if;
  if public.eh_admin() then v_ok := true; end if;

  if not v_ok then
    raise exception 'Transição de % para % não permitida para este usuário', v_de, p_novo;
  end if;
  if p_novo = 'cancelado' and v_de = 'confirmado' and coalesce(trim(p_nota), '') = '' then
    raise exception 'Informe o motivo do cancelamento';
  end if;

  perform set_config('conexy.rpc', 'on', true);
  update public.fretes set status = p_novo where id = p_frete_id returning * into v_frete;
  perform set_config('conexy.rpc', 'off', true);

  if p_novo = 'cancelado' then
    update public.propostas set status = 'recusada'
     where frete_id = p_frete_id and status = 'enviada';
  end if;

  insert into public.frete_eventos (frete_id, autor_id, status_de, status_para, nota)
  values (p_frete_id, v_uid, v_de, p_novo, p_nota);

  if p_novo in ('cancelado', 'concluido') then
    insert into public.eventos_telemetria (usuario_id, nome, frete_id, props)
    values (v_uid, 'frete_' || p_novo::text, p_frete_id, jsonb_build_object('de', v_de));
  end if;

  return v_frete;
end $$;

-- Contato da contraparte (telefone) só depois do aceite, ou para o dono do frete.
create or replace function public.contato_da_contraparte(p_frete_id uuid)
returns table (nome text, telefone text)
language sql stable security definer set search_path = public
as $$
  select p.nome, p.telefone
    from public.fretes f
    join public.perfis p
      on p.id = case when auth.uid() = f.empresa_id then f.transportador_id else f.empresa_id end
   where f.id = p_frete_id
     and f.status in ('confirmado', 'em_transito', 'entregue', 'concluido')
     and auth.uid() in (f.empresa_id, f.transportador_id)
$$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.perfis             enable row level security;
alter table public.verificacoes       enable row level security;
alter table public.fretes             enable row level security;
alter table public.propostas          enable row level security;
alter table public.frete_eventos      enable row level security;
alter table public.eventos_telemetria enable row level security;

-- perfis: nome/cidade/veículo são visíveis a usuários logados (para avaliar a contraparte).
-- Telefone é exposto pela função contato_da_contraparte; em produção, considere uma view sem telefone.
create policy perfis_select on public.perfis
  for select to authenticated using (true);
create policy perfis_insert on public.perfis
  for insert to authenticated
  with check (id = auth.uid() and papel <> 'admin' and verificado = false);
create policy perfis_update on public.perfis
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and papel = public.meu_papel()
              and verificado = (select p.verificado from public.perfis p where p.id = auth.uid()));

-- verificacoes: só o dono e admins.
create policy verificacoes_select on public.verificacoes
  for select to authenticated using (perfil_id = auth.uid() or public.eh_admin());
create policy verificacoes_insert on public.verificacoes
  for insert to authenticated with check (perfil_id = auth.uid() and status = 'pendente');
create policy verificacoes_admin on public.verificacoes
  for update to authenticated using (public.eh_admin());

-- fretes: abertos são vitrine para transportadores; o resto só para as partes.
create policy fretes_select on public.fretes
  for select to authenticated using (
    status in ('aberto', 'em_negociacao')
    or empresa_id = auth.uid()
    or transportador_id = auth.uid()
    or public.tenho_proposta(id)      -- transportador acompanha fretes em que propôs
    or public.eh_admin()
  );
create policy fretes_insert on public.fretes
  for insert to authenticated with check (
    empresa_id = auth.uid() and public.meu_papel() = 'empresa' and status = 'aberto'
  );
create policy fretes_update on public.fretes
  for update to authenticated
  using (empresa_id = auth.uid() and status in ('aberto', 'em_negociacao'))
  with check (empresa_id = auth.uid());

-- propostas: transportador vê as suas; empresa vê as do seu frete.
create policy propostas_select on public.propostas
  for select to authenticated using (
    transportador_id = auth.uid()
    or exists (select 1 from public.fretes f where f.id = frete_id and f.empresa_id = auth.uid())
    or public.eh_admin()
  );
create policy propostas_insert on public.propostas
  for insert to authenticated with check (
    transportador_id = auth.uid() and public.eh_transportador() and status = 'enviada'
  );
-- Transportador só pode retirar a própria proposta.
create policy propostas_retirar on public.propostas
  for update to authenticated
  using (transportador_id = auth.uid() and status = 'enviada')
  with check (transportador_id = auth.uid() and status = 'retirada');

-- frete_eventos: partes do frete leem; escrita só por funções.
create policy frete_eventos_select on public.frete_eventos
  for select to authenticated using (
    exists (select 1 from public.fretes f
             where f.id = frete_id
               and (auth.uid() in (f.empresa_id, f.transportador_id) or public.eh_admin()))
  );

-- telemetria: cada um grava os próprios eventos; leitura via painel/admin.
create policy telemetria_insert on public.eventos_telemetria
  for insert to authenticated with check (usuario_id = auth.uid());
create policy telemetria_admin on public.eventos_telemetria
  for select to authenticated using (public.eh_admin());

-- Funções RPC expostas a usuários logados.
revoke execute on function public.aceitar_proposta(uuid) from public, anon;
revoke execute on function public.atualizar_status_frete(uuid, public.frete_status, text) from public, anon;
revoke execute on function public.contato_da_contraparte(uuid) from public, anon;
grant execute on function public.aceitar_proposta(uuid) to authenticated;
grant execute on function public.atualizar_status_frete(uuid, public.frete_status, text) to authenticated;
grant execute on function public.contato_da_contraparte(uuid) to authenticated;

-- =====================================================================
-- Funil do piloto (para o painel do Supabase / Metabase)
-- =====================================================================
create or replace view public.funil_diario
with (security_invoker = true) as
select date_trunc('day', created_at)::date as dia,
       count(*) filter (where nome = 'frete_publicado')   as publicados,
       count(*) filter (where nome = 'frete_visualizado') as visualizacoes,
       count(*) filter (where nome = 'proposta_enviada')  as propostas,
       count(*) filter (where nome = 'proposta_aceita')   as fechamentos,
       count(*) filter (where nome = 'frete_cancelado')   as cancelamentos,
       count(*) filter (where nome = 'frete_concluido')   as concluidos,
       count(distinct usuario_id) filter (where nome = 'app_aberto') as usuarios_ativos
  from public.eventos_telemetria
 group by 1
 order by 1 desc;
