import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FreteCard } from '@/components/frete-card';
import { Chip, Field, Row, T, Vazio } from '@/components/ui';
import { nomeModal } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { registrar } from '@/lib/telemetria';
import type { Frete, FreteStatus, Modal } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { colors, space } from '@/theme';

const SELECT = '*, empresa:perfis!fretes_empresa_id_fkey(nome, cidade, verificado)';
const ATIVOS: FreteStatus[] = ['aberto', 'em_negociacao', 'confirmado', 'em_transito', 'entregue'];

type Aba = 'disponiveis' | 'meus' | 'ativos' | 'historico';

export default function Fretes() {
  const { perfil } = useAuth();
  const empresa = perfil?.papel === 'empresa';
  const [aba, setAba] = useState<Aba>(empresa ? 'ativos' : 'disponiveis');
  const [modal, setModal] = useState<Modal | null>(null);
  const [origem, setOrigem] = useState('');
  const [destino, setDestino] = useState('');
  const [fretes, setFretes] = useState<Frete[]>([]);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    if (!perfil) return;
    setCarregando(true);
    let q = supabase.from('fretes').select(SELECT);

    if (aba === 'disponiveis') {
      q = q.in('status', ['aberto', 'em_negociacao']).order('data_coleta', { ascending: true });
      if (modal) q = q.eq('modal', modal);
      if (origem.trim()) q = q.ilike('origem_cidade', `%${origem.trim()}%`);
      if (destino.trim()) q = q.ilike('destino_cidade', `%${destino.trim()}%`);
    } else if (aba === 'meus') {
      q = q.eq('transportador_id', perfil.id).order('data_coleta', { ascending: false });
    } else {
      q = q
        .eq('empresa_id', perfil.id)
        .in('status', aba === 'ativos' ? ATIVOS : ['concluido', 'cancelado'])
        .order('created_at', { ascending: false });
    }

    const { data } = await q.limit(100);
    setFretes((data as Frete[] | null) ?? []);
    setCarregando(false);
  }, [perfil, aba, modal, origem, destino]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  const abas: { id: Aba; label: string }[] = empresa
    ? [
        { id: 'ativos', label: 'Ativos' },
        { id: 'historico', label: 'Histórico' },
      ]
    : [
        { id: 'disponiveis', label: 'Disponíveis' },
        { id: 'meus', label: 'Meus fretes' },
      ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['left', 'right']}>
      <FlatList
        data={fretes}
        keyExtractor={(f) => f.id}
        contentContainerStyle={{ padding: space.lg, gap: space.md }}
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={colors.accent} />}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.sm }}>
            <Row>
              {abas.map((a) => (
                <Chip key={a.id} label={a.label} active={aba === a.id} onPress={() => setAba(a.id)} />
              ))}
            </Row>
            {aba === 'disponiveis' && (
              <>
                <Row>
                  <Chip label="Todos" active={!modal} onPress={() => setModal(null)} />
                  {(Object.keys(nomeModal) as Modal[]).map((m) => (
                    <Chip key={m} label={nomeModal[m]} active={modal === m} onPress={() => { setModal(m); registrar('filtro_aplicado', undefined, { modal: m }); }} />
                  ))}
                </Row>
                <Row style={{ flexWrap: 'nowrap' }}>
                  <View style={{ flex: 1 }}>
                    <Field label="Origem" value={origem} onChangeText={setOrigem} placeholder="Santarém" onSubmitEditing={carregar} returnKeyType="search" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Destino" value={destino} onChangeText={setDestino} placeholder="Itaituba" onSubmitEditing={carregar} returnKeyType="search" />
                  </View>
                </Row>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => <FreteCard frete={item} mostrarEmpresa={!empresa} onPress={() => router.push({ pathname: '/frete/[id]', params: { id: item.id } })} />}
        ListEmptyComponent={
          carregando ? undefined : (
            <Vazio
              titulo={empresa ? 'Nenhum frete aqui ainda' : 'Nenhum frete encontrado'}
              texto={empresa ? 'Publique sua primeira carga na aba Publicar.' : 'Tente outro filtro ou volte mais tarde.'}
            />
          )
        }
      />
      {!empresa && aba === 'disponiveis' && fretes.length > 0 && (
        <T v="small" style={{ textAlign: 'center', paddingBottom: space.sm }}>
          {fretes.length} frete(s) disponível(is)
        </T>
      )}
    </SafeAreaView>
  );
}
