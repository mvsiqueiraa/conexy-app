import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { Button, Card, Carregando, Field, Row, Screen, StatusBadge, T, Traco, Vazio } from '@/components/ui';
import { avisar, confirmar } from '@/lib/avisar';
import { brl, data, dataParaIso, kg, nomeModal, nomeStatus, nomeStatusProposta, numero, whatsappUrl } from '@/lib/format';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import { registrar } from '@/lib/telemetria';
import type { Frete, FreteEvento, FreteStatus, Proposta } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { colors, space } from '@/theme';

const FECHADOS: FreteStatus[] = ['confirmado', 'em_transito', 'entregue', 'concluido'];

export default function DetalheFrete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { perfil } = useAuth();
  const [frete, setFrete] = useState<Frete | null>(null);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [eventos, setEventos] = useState<FreteEvento[]>([]);
  const [contato, setContato] = useState<{ nome: string; telefone: string | null } | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  // formulário de proposta
  const [valor, setValor] = useState('');
  const [entrega, setEntrega] = useState('');
  const [mensagem, setMensagem] = useState('');
  // cancelamento
  const [motivo, setMotivo] = useState('');
  const [cancelando, setCancelando] = useState(false);

  const souEmpresa = !!frete && frete.empresa_id === perfil?.id;
  const souTransportador = !!frete && frete.transportador_id === perfil?.id;
  const ehTransportador = perfil?.papel === 'motorista' || perfil?.papel === 'barqueiro';

  const carregar = useCallback(async () => {
    const { data: f } = await supabase
      .from('fretes')
      .select('*, empresa:perfis!fretes_empresa_id_fkey(nome, cidade, verificado)')
      .eq('id', id)
      .maybeSingle();
    setFrete(f as Frete | null);

    const { data: ps } = await supabase
      .from('propostas')
      .select('*, transportador:perfis!propostas_transportador_id_fkey(nome, papel, veiculo_tipo, embarcacao_nome, verificado)')
      .eq('frete_id', id)
      .order('valor', { ascending: true });
    setPropostas((ps as Proposta[] | null) ?? []);

    const { data: ev } = await supabase.from('frete_eventos').select('*').eq('frete_id', id).order('created_at');
    setEventos((ev as FreteEvento[] | null) ?? []);

    if (f && FECHADOS.includes((f as Frete).status)) {
      const { data: c } = await supabase.rpc('contato_da_contraparte', { p_frete_id: id });
      setContato(Array.isArray(c) && c.length ? c[0] : null);
    }
    setCarregado(true);
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (frete && perfil && frete.empresa_id !== perfil.id) registrar('frete_visualizado', frete.id);
    // registra uma vez por abertura da tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frete?.id]);

  async function executar(acao: () => PromiseLike<{ error: unknown }>, sucesso?: string) {
    setOcupado(true);
    const { error } = await acao();
    setOcupado(false);
    if (error) return avisar('Não foi possível concluir', mensagemDeErro(error));
    if (sucesso) avisar(sucesso);
    await carregar();
  }

  async function enviarProposta() {
    const v = numero(valor);
    if (!(v > 0)) return avisar('Informe o valor da proposta');
    const prev = entrega ? dataParaIso(entrega) : null;
    if (entrega && !prev) return avisar('Data de entrega inválida', 'Use dd/mm/aaaa.');
    await executar(
      () =>
        supabase.from('propostas').insert({
          frete_id: id,
          transportador_id: perfil!.id,
          valor: v,
          data_entrega_prev: prev,
          mensagem: mensagem.trim() || null,
        }),
      'Proposta enviada! A empresa será avisada.',
    );
    setValor(''); setEntrega(''); setMensagem('');
  }

  async function aceitar(p: Proposta) {
    const ok = await confirmar('Aceitar proposta?', `${p.transportador?.nome ?? 'Transportador'} por ${brl(Number(p.valor))}. As outras propostas serão recusadas.`, 'Aceitar');
    if (ok) await executar(() => supabase.rpc('aceitar_proposta', { p_proposta_id: p.id }), 'Frete confirmado!');
  }

  async function mudarStatus(novo: FreteStatus, nota?: string) {
    await executar(() => supabase.rpc('atualizar_status_frete', { p_frete_id: id, p_novo: novo, p_nota: nota ?? null }));
    setCancelando(false); setMotivo('');
  }

  if (!carregado) return <Carregando />;
  if (!frete) return <Screen><Vazio titulo="Frete não encontrado" texto="Ele pode ter sido fechado com outro transportador." /></Screen>;

  const minhaProposta = propostas.find((p) => p.transportador_id === perfil?.id && p.status === 'enviada');
  const aberto = frete.status === 'aberto' || frete.status === 'em_negociacao';

  // próxima ação de status para quem está vendo
  const proxima: { status: FreteStatus; label: string } | null =
    souTransportador && frete.status === 'confirmado' ? { status: 'em_transito', label: 'Informar coleta / saída' }
    : souTransportador && frete.status === 'em_transito' ? { status: 'entregue', label: 'Informar entrega' }
    : souEmpresa && frete.status === 'entregue' ? { status: 'concluido', label: 'Confirmar recebimento e concluir' }
    : null;
  const podeCancelar = (souEmpresa && (aberto || frete.status === 'confirmado')) || (souTransportador && frete.status === 'confirmado');

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="eyebrow">{nomeModal[frete.modal]}</T>
        <StatusBadge status={frete.status} />
      </Row>
      <T v="title">{frete.origem_cidade}/{frete.origem_uf} → {frete.destino_cidade}/{frete.destino_uf}</T>
      <Traco />

      <Card>
        <Linha k="Carga" v={frete.tipo_carga} />
        <Linha k="Peso" v={kg(Number(frete.peso_kg))} />
        {frete.volume_m3 != null && <Linha k="Volume" v={`${frete.volume_m3} m³`} />}
        <Linha k="Coleta" v={data(frete.data_coleta)} />
        <Linha k="Valor sugerido" v={frete.valor_sugerido != null ? brl(Number(frete.valor_sugerido)) : 'a combinar'} />
        {frete.valor_fechado != null && <Linha k="Valor fechado" v={brl(Number(frete.valor_fechado))} destaque />}
        <Linha k="Empresa" v={`${frete.empresa?.nome ?? '—'}${frete.empresa?.verificado ? ' ✓' : ''}`} />
        {frete.observacoes ? <T v="small" style={{ marginTop: space.xs }}>{frete.observacoes}</T> : null}
      </Card>

      {/* Contato liberado após o aceite */}
      {contato && (souEmpresa || souTransportador) && (
        <Card>
          <T v="eyebrow">{souEmpresa ? 'Transportador' : 'Empresa'}</T>
          <T v="subtitle">{contato.nome}</T>
          {contato.telefone && (
            <Button
              title="Conversar no WhatsApp"
              kind="secondary"
              onPress={() => {
                registrar('contato_whatsapp', frete.id);
                Linking.openURL(whatsappUrl(contato.telefone!, `Olá! Sobre o frete CONEXY ${frete.origem_cidade} → ${frete.destino_cidade} (${data(frete.data_coleta)}).`));
              }}
            />
          )}
        </Card>
      )}

      {proxima && <Button title={proxima.label} onPress={() => mudarStatus(proxima.status)} loading={ocupado} />}

      {/* Transportador: enviar ou acompanhar proposta */}
      {ehTransportador && aberto && !souEmpresa && (
        minhaProposta ? (
          <Card>
            <T v="eyebrow">Sua proposta</T>
            <T v="subtitle">{brl(Number(minhaProposta.valor))}</T>
            <T v="small">Aguardando resposta da empresa.</T>
            <Button title="Retirar proposta" kind="ghost" loading={ocupado}
              onPress={() => executar(() => supabase.from('propostas').update({ status: 'retirada' }).eq('id', minhaProposta.id))} />
          </Card>
        ) : (
          <Card>
            <T v="eyebrow">Enviar proposta</T>
            <Field label="Valor (R$)" value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder={frete.valor_sugerido ? String(frete.valor_sugerido) : ''} />
            <Field label="Entrega prevista" value={entrega} onChangeText={setEntrega} placeholder="dd/mm/aaaa (opcional)" />
            <Field label="Mensagem" value={mensagem} onChangeText={setMensagem} multiline placeholder="Veículo, disponibilidade, condições…" />
            <Button title="Enviar proposta" onPress={enviarProposta} loading={ocupado} />
          </Card>
        )
      )}

      {/* Empresa: propostas recebidas */}
      {souEmpresa && (
        <View style={{ gap: space.md }}>
          <T v="subtitle">Propostas ({propostas.length})</T>
          {propostas.length === 0 && <T v="small">Ainda sem propostas. Transportadores da região estão vendo seu frete.</T>}
          {propostas.map((p) => (
            <Card key={p.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="subtitle">{brl(Number(p.valor))}</T>
                <T v="small">{nomeStatusProposta[p.status]}</T>
              </Row>
              <T>{p.transportador?.nome}{p.transportador?.verificado ? ' ✓' : ''}</T>
              <T v="small">
                {p.transportador?.veiculo_tipo ?? p.transportador?.embarcacao_nome ?? ''}
                {p.data_entrega_prev ? ` · entrega ${data(p.data_entrega_prev)}` : ''}
              </T>
              {p.mensagem ? <T v="small">“{p.mensagem}”</T> : null}
              {aberto && p.status === 'enviada' && <Button title="Aceitar proposta" onPress={() => aceitar(p)} loading={ocupado} />}
            </Card>
          ))}
        </View>
      )}

      {/* Cancelamento com motivo */}
      {podeCancelar && (
        cancelando ? (
          <Card>
            <Field label="Motivo do cancelamento" value={motivo} onChangeText={setMotivo} multiline />
            <Row>
              <Button title="Voltar" kind="ghost" onPress={() => setCancelando(false)} />
              <Button title="Confirmar cancelamento" kind="danger" loading={ocupado} onPress={() => mudarStatus('cancelado', motivo)} />
            </Row>
          </Card>
        ) : (
          <Button title="Cancelar frete" kind="danger" onPress={() => setCancelando(true)} />
        )
      )}

      {/* Histórico / trilha de auditoria */}
      {eventos.length > 0 && (
        <View style={{ gap: space.sm }}>
          <T v="subtitle">Histórico</T>
          {eventos.map((e) => (
            <Row key={e.id} style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.detail, marginTop: 6 }} />
              <View style={{ flex: 1 }}>
                <T>{nomeStatus[e.status_para]}</T>
                <T v="small">{new Date(e.created_at).toLocaleString('pt-BR')}{e.nota ? ` · ${e.nota}` : ''}</T>
              </View>
            </Row>
          ))}
        </View>
      )}
    </Screen>
  );
}

function Linha({ k, v, destaque }: { k: string; v: string; destaque?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
      <T v="small">{k}</T>
      <T style={[{ flexShrink: 1, textAlign: 'right' }, destaque && { color: colors.accent }]}>{v}</T>
    </Row>
  );
}
