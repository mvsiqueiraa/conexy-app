import { Linking } from 'react-native';
import { Button, Card, Row, Screen, T, Traco } from '@/components/ui';
import { nomePapel, whatsappUrl } from '@/lib/format';
import { useAuth } from '@/providers/auth';

// Número do suporte operacional do piloto — trocar pelo real.
const SUPORTE = process.env.EXPO_PUBLIC_SUPORTE_WHATSAPP ?? '';

export default function Perfil() {
  const { perfil, session, sair } = useAuth();
  if (!perfil) return null;

  return (
    <Screen>
      <T v="eyebrow">{nomePapel[perfil.papel]}</T>
      <T v="title">{perfil.razao_social || perfil.nome}</T>
      <Traco />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="small">Conta</T>
          <T v="small">{perfil.verificado ? 'Verificada ✓' : 'Em verificação'}</T>
        </Row>
        <T>{session?.user.email}</T>
        {perfil.telefone && <T v="small">WhatsApp {perfil.telefone}</T>}
        {perfil.cidade && <T v="small">{perfil.cidade}{perfil.uf ? `/${perfil.uf}` : ''}</T>}
        {perfil.veiculo_tipo && <T v="small">Veículo: {perfil.veiculo_tipo}{perfil.capacidade_kg ? ` · ${perfil.capacidade_kg} kg` : ''}</T>}
        {perfil.embarcacao_nome && <T v="small">Embarcação: {perfil.embarcacao_nome}</T>}
      </Card>
      {SUPORTE ? (
        <Button
          title="Falar com o suporte"
          kind="secondary"
          onPress={() => Linking.openURL(whatsappUrl(SUPORTE, `Olá, sou ${perfil.nome} (${nomePapel[perfil.papel]}) e preciso de ajuda com o app CONEXY.`))}
        />
      ) : null}
      <Button title="Sair" kind="ghost" onPress={sair} />
      <T v="small" style={{ textAlign: 'center' }}>CONEXY · MVP 1.0 piloto</T>
    </Screen>
  );
}
