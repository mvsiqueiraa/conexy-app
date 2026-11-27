import { useState } from 'react';
import { Button, Card, Chip, Field, Row, Screen, T, Traco } from '@/components/ui';
import { avisar } from '@/lib/avisar';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import type { Papel } from '@/lib/types';
import { useAuth } from '@/providers/auth';

const opcoes: { papel: Exclude<Papel, 'admin'>; titulo: string; texto: string }[] = [
  { papel: 'empresa', titulo: 'Empresa', texto: 'Tenho carga para transportar.' },
  { papel: 'motorista', titulo: 'Motorista / frotista', texto: 'Transporto por estrada.' },
  { papel: 'barqueiro', titulo: 'Barqueiro / operador', texto: 'Transporto por rio.' },
];

export default function Onboarding() {
  const { session, recarregarPerfil, sair } = useAuth();
  const [papel, setPapel] = useState<Exclude<Papel, 'admin'> | null>(null);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cidade, setCidade] = useState('Santarém');
  const [uf, setUf] = useState('PA');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [veiculo, setVeiculo] = useState('');
  const [capacidade, setCapacidade] = useState('');
  const [embarcacao, setEmbarcacao] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!papel || !session) return;
    if (nome.trim().length < 2) return avisar('Informe seu nome');
    setSalvando(true);
    const { error } = await supabase.from('perfis').insert({
      id: session.user.id,
      papel,
      nome: nome.trim(),
      telefone: telefone ? `+55${telefone.replace(/\D/g, '')}` : null,
      cidade: cidade.trim() || null,
      uf: uf.trim().toUpperCase().slice(0, 2) || null,
      razao_social: papel === 'empresa' ? razaoSocial.trim() || null : null,
      veiculo_tipo: papel === 'motorista' ? veiculo.trim() || null : null,
      capacidade_kg: papel === 'motorista' && capacidade ? Number(capacidade.replace(/\D/g, '')) : null,
      embarcacao_nome: papel === 'barqueiro' ? embarcacao.trim() || null : null,
    });
    setSalvando(false);
    if (error) return avisar('Não foi possível salvar', mensagemDeErro(error));
    await recarregarPerfil();
  }

  return (
    <Screen>
      <T v="eyebrow">Primeiro acesso</T>
      <T v="title">Como você usa a CONEXY?</T>
      <Traco />

      {opcoes.map((o) => (
        <Card key={o.papel} onPress={() => setPapel(o.papel)} style={papel === o.papel ? { borderColor: '#E8833A' } : undefined}>
          <T v="subtitle">{o.titulo}</T>
          <T v="small">{o.texto}</T>
        </Card>
      ))}

      {papel && (
        <>
          <Field label={papel === 'empresa' ? 'Nome do responsável' : 'Seu nome'} value={nome} onChangeText={setNome} />
          {papel === 'empresa' && <Field label="Nome da empresa" value={razaoSocial} onChangeText={setRazaoSocial} />}
          <Field label="WhatsApp (com DDD)" value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="93 99999-0000" hint="Só aparece para a outra parte depois que o frete é confirmado." />
          <Row>
            <Field label="Cidade" value={cidade} onChangeText={setCidade} style={{ minWidth: 200 }} />
            <Field label="UF" value={uf} onChangeText={setUf} maxLength={2} autoCapitalize="characters" style={{ width: 70 }} />
          </Row>
          {papel === 'motorista' && (
            <>
              <T v="small">Tipo de veículo</T>
              <Row>
                {['VUC', '3/4', 'Toco', 'Truck', 'Carreta', 'Bitrem'].map((v) => (
                  <Chip key={v} label={v} active={veiculo === v} onPress={() => setVeiculo(v)} />
                ))}
              </Row>
              <Field label="Capacidade (kg)" value={capacidade} onChangeText={setCapacidade} keyboardType="number-pad" />
            </>
          )}
          {papel === 'barqueiro' && <Field label="Nome da embarcação" value={embarcacao} onChangeText={setEmbarcacao} />}
          <Button title="Continuar" onPress={salvar} loading={salvando} />
        </>
      )}
      <Button title="Sair" kind="ghost" onPress={sair} />
    </Screen>
  );
}
