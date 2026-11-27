-- Dados de demonstração para o ambiente LOCAL (supabase db reset).
-- Nunca rode isto em produção. Senha de todos: conexy123

do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('11111111-1111-1111-1111-111111111111'::uuid, 'empresa@conexy.dev'),
      ('22222222-2222-2222-2222-222222222222'::uuid, 'motorista@conexy.dev'),
      ('33333333-3333-3333-3333-333333333333'::uuid, 'barqueiro@conexy.dev')
    ) as t(id, email)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                            created_at, updated_at, confirmation_token, recovery_token,
                            email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
            crypt('conexy123', gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text,
            jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            'email', now(), now(), now());
  end loop;
end $$;

insert into public.perfis (id, papel, nome, telefone, cidade, uf, razao_social, veiculo_tipo, capacidade_kg, embarcacao_nome, rotas, verificado) values
  ('11111111-1111-1111-1111-111111111111', 'empresa',   'Ana (Logística)', '+5593999990001', 'Santarém', 'PA', 'Distribuidora Encontro das Águas', null, null, null, '{}', true),
  ('22222222-2222-2222-2222-222222222222', 'motorista', 'João Ribeiro',    '+5593999990002', 'Santarém', 'PA', null, 'Truck', 14000, null, '{"Santarém-Itaituba","Santarém-Rurópolis"}', true),
  ('33333333-3333-3333-3333-333333333333', 'barqueiro', 'Maria Tapajós',   '+5593999990003', 'Santarém', 'PA', null, null, null, 'B/M Encontro', '{"Santarém-Manaus","Santarém-Óbidos"}', false);

insert into public.fretes (empresa_id, origem_cidade, origem_uf, destino_cidade, destino_uf, modal, tipo_carga, peso_kg, volume_m3, data_coleta, valor_sugerido, observacoes) values
  ('11111111-1111-1111-1111-111111111111', 'Santarém', 'PA', 'Itaituba',  'PA', 'rodoviario', 'Bebidas',                 8000,  30, current_date + 3,  2500, 'Coleta às 7h no galpão da BR-163.'),
  ('11111111-1111-1111-1111-111111111111', 'Santarém', 'PA', 'Manaus',    'AM', 'fluvial',    'Materiais de construção', 22000, null, current_date + 6, 9500, 'Embarque no porto da Docas.'),
  ('11111111-1111-1111-1111-111111111111', 'Santarém', 'PA', 'Óbidos',    'PA', 'fluvial',    'Alimentos',               3500,  12, current_date + 2,  1400, null),
  ('11111111-1111-1111-1111-111111111111', 'Santarém', 'PA', 'Rurópolis', 'PA', 'rodoviario', 'Eletro',                  1200,  18, current_date + 1,   480, 'Carga frágil.');
