import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { Card, Row, StatusBadge, T, Vazio } from '@/components/ui';
import { brl, data, nomeStatusProposta } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Proposta } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { colors, space } from '@/theme';

/** Transportador: acompanha as propostas que enviou. */
export default function MinhasPropostas() {
  const { perfil } = useAuth();
  const [lista, setLista] = useState<Proposta[]>([]);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    if (!perfil) return;
    setCarregando(true);
    const { data: rows } = await supabase
      .from('propostas')
      .select('*, frete:fretes(origem_cidade, destino_cidade, status, data_coleta)')
      .eq('transportador_id', perfil.id)
      .order('created_at', { ascending: false })
      .limit(100);
    setLista((rows as Proposta[] | null) ?? []);
    setCarregando(false);
  }, [perfil]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={lista}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: space.lg, gap: space.md }}
      refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={colors.accent} />}
      renderItem={({ item }) => (
        <Card onPress={() => router.push({ pathname: '/frete/[id]', params: { id: item.frete_id } })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="eyebrow">Proposta {nomeStatusProposta[item.status].toLowerCase()}</T>
            {item.frete && <StatusBadge status={item.frete.status} />}
          </Row>
          <T v="subtitle">{item.frete ? `${item.frete.origem_cidade} → ${item.frete.destino_cidade}` : 'Frete'}</T>
          <T v="small">Coleta {data(item.frete?.data_coleta)} · enviada em {data(item.created_at)}</T>
          <T style={{ color: colors.accent }}>{brl(Number(item.valor))}</T>
        </Card>
      )}
      ListEmptyComponent={carregando ? undefined : <Vazio titulo="Nenhuma proposta enviada" texto="Encontre um frete na aba Fretes e envie sua proposta." />}
    />
  );
}
