import { Screen, T, Traco } from './ui';
import { Card } from './ui';

/** Mostrada quando o .env ainda não tem as chaves do Supabase. */
export function ConfigurarSupabase() {
  return (
    <Screen>
      <T v="eyebrow">Ambiente de desenvolvimento</T>
      <T v="title">Conecte o Supabase</T>
      <Traco />
      <T>O app precisa das chaves do projeto Supabase para funcionar.</T>
      <Card>
        <T v="small">1. Copie o arquivo .env.example para .env</T>
        <T v="small">2. Preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY</T>
        <T v="small">3. Reinicie com: npx expo start -c</T>
      </Card>
      <T v="small">Veja o passo a passo completo no README.md.</T>
    </Screen>
  );
}
