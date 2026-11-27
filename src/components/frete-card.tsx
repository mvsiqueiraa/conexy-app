import { View } from 'react-native';
import { brl, data, kg, nomeModal } from '@/lib/format';
import type { Frete } from '@/lib/types';
import { colors, space } from '@/theme';
import { Card, Row, StatusBadge, T } from './ui';

export function FreteCard({ frete, onPress, mostrarEmpresa = true }: { frete: Frete; onPress?: () => void; mostrarEmpresa?: boolean }) {
  return (
    <Card onPress={onPress}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="eyebrow">{nomeModal[frete.modal]}</T>
        <StatusBadge status={frete.status} />
      </Row>
      <T v="subtitle">
        {frete.origem_cidade}/{frete.origem_uf} → {frete.destino_cidade}/{frete.destino_uf}
      </T>
      <T v="small">
        {frete.tipo_carga} · {kg(Number(frete.peso_kg))} · coleta {data(frete.data_coleta)}
      </T>
      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.xs }} />
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="small">{mostrarEmpresa ? `${frete.empresa?.nome ?? ''}${frete.empresa?.verificado ? ' ✓' : ''}` : `Publicado em ${new Date(frete.created_at).toLocaleDateString('pt-BR')}`}</T>
        <T style={{ color: colors.accent }}>
          {frete.valor_fechado != null ? brl(Number(frete.valor_fechado)) : frete.valor_sugerido != null ? `sugerido ${brl(Number(frete.valor_sugerido))}` : 'a combinar'}
        </T>
      </Row>
    </Card>
  );
}
