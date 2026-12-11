import { PGlite } from '@electric-sql/pglite';
// Testa as migrações do Supabase num Postgres em memória (PGlite), sem Docker.
// Simula a jornada completa do MVP e confere as regras de segurança (RLS).
// Uso: npm run db:test
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const db = new PGlite();
const stub = `
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public to anon, authenticated;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
`;
await db.exec(stub);
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
for (const arq of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(dir + arq, 'utf8'));
  console.log('migração aplicada:', arq);
}

const E = '00000000-0000-0000-0000-00000000000e';
const M = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const X = '00000000-0000-0000-0000-00000000000c';
await db.exec(`insert into auth.users values ('${E}'),('${M}'),('${B}'),('${X}')`);

async function as(uid, sql, params) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}
async function expectFail(label, fn) {
  try { await fn(); console.log('FALHOU (deveria bloquear):', label); process.exitCode = 1; }
  catch (e) { console.log('ok bloqueado:', label, '→', e.message.split('\n')[0]); }
}

await as(E, `insert into perfis (id,papel,nome,telefone,cidade,uf) values ($1,'empresa','Distribuidora Tapajós','+5593999990000','Santarém','PA')`, [E]);
await as(M, `insert into perfis (id,papel,nome,telefone,veiculo_tipo,capacidade_kg) values ($1,'motorista','João Motorista','+5593988880000','truck',14000)`, [M]);
await as(B, `insert into perfis (id,papel,nome,embarcacao_nome) values ($1,'barqueiro','Maria Barqueira','B/M Encontro')`, [B]);
await as(X, `insert into perfis (id,papel,nome) values ($1,'motorista','Outro Motorista')`, [X]);
await expectFail('virar admin no cadastro', () => as('00000000-0000-0000-0000-0000000000ff', `insert into perfis (id,papel,nome) values ('00000000-0000-0000-0000-0000000000ff','admin','Hacker')`));
await expectFail('trocar o próprio papel', () => as(M, `update perfis set papel='empresa' where id=$1 returning id`, [M]).then(r => { if (!r.length) throw new Error('0 linhas'); }));

const [f] = await as(E, `insert into fretes (empresa_id,origem_cidade,origem_uf,destino_cidade,destino_uf,modal,tipo_carga,peso_kg,data_coleta,valor_sugerido)
  values ($1,'Santarém','PA','Itaituba','PA','rodoviario','Bebidas',8000,'2026-12-10',2500) returning *`, [E]);
console.log('frete publicado:', f.status);
await expectFail('motorista publicar frete', () => as(M, `insert into fretes (empresa_id,origem_cidade,origem_uf,destino_cidade,destino_uf,modal,tipo_carga,peso_kg,data_coleta) values ($1,'A','PA','B','PA','rodoviario','x',1,'2026-12-10')`, [M]));
await expectFail('empresa mudar status direto', () => as(E, `update fretes set status='concluido' where id=$1`, [f.id]));

const vitrine = await as(M, `select id from fretes`);
console.log('motorista vê na vitrine:', vitrine.length);

const [p1] = await as(M, `insert into propostas (frete_id,transportador_id,valor,mensagem) values ($1,$2,2300,'Saio dia 10') returning *`, [f.id, M]);
const [p2] = await as(X, `insert into propostas (frete_id,transportador_id,valor) values ($1,$2,2200) returning *`, [f.id, X]);
await expectFail('empresa enviar proposta', () => as(E, `insert into propostas (frete_id,transportador_id,valor) values ($1,$2,1)`, [f.id, E]));
console.log('status após proposta:', (await as(E, `select status from fretes where id=$1`, [f.id]))[0].status);
console.log('motorista vê propostas:', (await as(M, `select id from propostas`)).length, '(só a sua)');
console.log('empresa vê propostas:', (await as(E, `select id from propostas where frete_id=$1`, [f.id])).length);

await expectFail('motorista aceitar a própria proposta', () => as(M, `select aceitar_proposta($1)`, [p1.id]));
const [ac] = await as(E, `select * from aceitar_proposta($1)`, [p1.id]);
console.log('aceite:', ac.status, ac.valor_fechado);
console.log('proposta concorrente:', (await as(X, `select status from propostas where id=$1`, [p2.id]))[0].status);
console.log('concorrente ainda vê o frete?', (await as(X, `select id from fretes where id=$1`, [f.id])).length === 1);
console.log('contato p/ motorista:', JSON.stringify(await as(M, `select * from contato_da_contraparte($1)`, [f.id])));
console.log('contato p/ estranho:', JSON.stringify(await as(X, `select * from contato_da_contraparte($1)`, [f.id])));

await expectFail('empresa marcar em trânsito', () => as(E, `select atualizar_status_frete($1,'em_transito')`, [f.id]));
await as(M, `select atualizar_status_frete($1,'em_transito','Coletado')`, [f.id]);
await as(M, `select atualizar_status_frete($1,'entregue')`, [f.id]);
await expectFail('motorista concluir', () => as(M, `select atualizar_status_frete($1,'concluido')`, [f.id]));
await as(E, `select atualizar_status_frete($1,'concluido','Recebido OK')`, [f.id]);

const ev = await as(E, `select status_de, status_para, nota from frete_eventos where frete_id=$1 order by id`, [f.id]);
console.log('trilha:', ev.map(e => `${e.status_de ?? '∅'}→${e.status_para}`).join(' | '));

await as(M, `insert into eventos_telemetria (usuario_id,nome,frete_id) values ($1,'frete_visualizado',$2)`, [M, f.id]);
await expectFail('gravar telemetria de outro usuário', () => as(M, `insert into eventos_telemetria (usuario_id,nome) values ($1,'app_aberto')`, [E]));
console.log('funil (superuser):', JSON.stringify((await db.query('select * from funil_diario')).rows));

// cancelamento com motivo obrigatório após confirmação
const [f2] = await as(E, `insert into fretes (empresa_id,origem_cidade,origem_uf,destino_cidade,destino_uf,modal,tipo_carga,peso_kg,data_coleta) values ($1,'Santarém','PA','Manaus','AM','fluvial','Cimento',20000,'2026-12-15') returning id`, [E]);
const [pb] = await as(B, `insert into propostas (frete_id,transportador_id,valor) values ($1,$2,9000) returning id`, [f2.id, B]);
await as(E, `select aceitar_proposta($1)`, [pb.id]);
await expectFail('barqueiro cancelar sem motivo', () => as(B, `select atualizar_status_frete($1,'cancelado')`, [f2.id]));
await as(B, `select atualizar_status_frete($1,'cancelado','Embarcação em manutenção')`, [f2.id]);
console.log('f2:', (await as(E, `select status from fretes where id=$1`, [f2.id]))[0].status);

// ---------- Pré-cadastros do site (visitante sem login) ----------
async function anon(sql, params) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`);
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}
const PC = `insert into pre_cadastros (tipo,nome,whatsapp,cidade,uf,consentimento_lgpd,rota) values ($1,$2,$3,$4,'PA',$5,$6)`;
await anon(PC, ['motorista', 'Pedro Site', '+5593999998888', 'Santarém', true, 'Santarém → Itaituba']);
console.log('pré-cadastro anônimo gravado');
console.log('visitante lê pré-cadastros:', (await anon('select id from pre_cadastros')).length, '(deve ser 0)');
console.log('motorista logado lê pré-cadastros:', (await as(M, 'select id from pre_cadastros')).length, '(deve ser 0)');
await expectFail('pré-cadastro sem consentimento LGPD', () => anon(PC, ['empresa', 'Sem Consentimento', '+5593999998888', 'Santarém', false, null]));
await expectFail('pré-cadastro com WhatsApp inválido', () => anon(PC, ['empresa', 'Fone Ruim', '999', 'Santarém', true, null]));
await expectFail('visitante marcar o próprio cadastro como convertido', () => anon(`insert into pre_cadastros (tipo,nome,whatsapp,cidade,consentimento_lgpd,status) values ('empresa','X Y','+5593999998888','Santarém',true,'convertido')`));

console.log(process.exitCode ? '\n❌ Algum teste falhou' : '\n✅ Jornada e regras de segurança OK');
