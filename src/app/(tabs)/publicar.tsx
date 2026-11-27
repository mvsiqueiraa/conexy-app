import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Field, Row, Screen, T, Traco } from '@/components/ui';
import { avisar } from '@/lib/avisar';
import { dataParaIso, nomeModal, numero } from '@/lib/format';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import type { Modal } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { space } from '@/theme';

const CARGAS = ['Alimentos', 'Bebidas', 'Materiais de construção', 'Combustível', 'Eletro', 'Grãos', 'Outros'];

export default function Publicar() {
  const { perfil } = useAuth();
  const [modal, setModal] = useState<Modal>('rodoviario');
  const [origemCidade, setOrigemCidade] = useState(perfil?.cidade ?? 'Santarém');
  const [origemUf, setOrigemUf] = useState(perfil?.uf ?? 'PA');
  const [destinoCidade, setDestinoCidade] = useState('');
  const [destinoUf, setDestinoUf] = useState('PA');
  const [tipoCarga, setTipoCarga] = useState('');
  const [peso, setPeso] = useState('');
  const [volume, setVolume] = useState('');
  const [dataColeta, setDataColeta] = useState('');
  const [valor, setValor] = useState('');
  const [obs, setObs] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function publicar() {
    const dataIso = dataParaIso(dataColeta);
    const pesoKg = numero(peso);
    if (!destinoCidade.trim()) return avisar('Informe o destino');
    if (!tipoCarga) return avisar('Escolha o tipo de carga');
    if (!(pesoKg > 0)) return avisar('Informe o peso em kg');
    if (!dataIso) return avisar('Data de coleta inválida', 'Use o formato dd/mm/aaaa.');

    setSalvando(true);
    const { data, error } = await supabase
      .from('fretes')
      .insert({
        empresa_id: perfil!.id,
        modal,
        origem_cidade: origemCidade.trim(),
        origem_uf: origemUf.trim().toUpperCase(),
        destino_cidade: destinoCidade.trim(),
        destino_uf: destinoUf.trim().toUpperCase(),
        tipo_carga: tipoCarga,
        peso_kg: pesoKg,
        volume_m3: volume ? numero(volume) : null,
        data_coleta: dataIso,
        valor_sugerido: valor ? numero(valor) : null,
        observacoes: obs.trim() || null,
      })
      .select('id')
      .single();
    setSalvando(false);
    if (error) return avisar('Não foi possível publicar', mensagemDeErro(error));

    setDestinoCidade(''); setTipoCarga(''); setPeso(''); setVolume(''); setDataColeta(''); setValor(''); setObs('');
    router.push({ pathname: '/frete/[id]', params: { id: data.id } });
  }

  return (
    <Screen>
      <T v="eyebrow">Nova carga</T>
      <T v="title">Publicar frete</T>
      <Traco />

      <T v="small">Modal</T>
      <Row>
        {(Object.keys(nomeModal) as Modal[]).map((m) => (
          <Chip key={m} label={nomeModal[m]} active={modal === m} onPress={() => setModal(m)} />
        ))}
      </Row>

      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}><Field label="Origem" value={origemCidade} onChangeText={setOrigemCidade} /></View>
        <View style={{ width: 70 }}><Field label="UF" value={origemUf} onChangeText={setOrigemUf} maxLength={2} autoCapitalize="characters" /></View>
      </Row>
      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}><Field label="Destino" value={destinoCidade} onChangeText={setDestinoCidade} placeholder="Itaituba" /></View>
        <View style={{ width: 70 }}><Field label="UF" value={destinoUf} onChangeText={setDestinoUf} maxLength={2} autoCapitalize="characters" /></View>
      </Row>

      <T v="small">Tipo de carga</T>
      <Row>
        {CARGAS.map((c) => (
          <Chip key={c} label={c} active={tipoCarga === c} onPress={() => setTipoCarga(c)} />
        ))}
      </Row>

      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}><Field label="Peso (kg)" value={peso} onChangeText={setPeso} keyboardType="decimal-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Volume (m³)" value={volume} onChangeText={setVolume} keyboardType="decimal-pad" placeholder="opcional" /></View>
      </Row>
      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}><Field label="Data de coleta" value={dataColeta} onChangeText={setDataColeta} placeholder="dd/mm/aaaa" keyboardType="numbers-and-punctuation" /></View>
        <View style={{ flex: 1 }}><Field label="Valor sugerido (R$)" value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="a combinar" /></View>
      </Row>
      <Field label="Observações" value={obs} onChangeText={setObs} multiline placeholder="Horário de coleta, embalagem, ajudante, exigências do porto…" />

      <Button title="Publicar frete" onPress={publicar} loading={salvando} style={{ marginTop: space.sm }} />
    </Screen>
  );
}
