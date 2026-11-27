import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** false enquanto o .env não estiver preenchido — o app mostra a tela de configuração. */
export const supabaseConfigurado = Boolean(url && anonKey);

export const supabase = createClient(url || 'http://localhost:54321', anonKey || 'chave-ausente', {
  auth: {
    // No web o supabase-js usa localStorage; no celular, AsyncStorage.
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Renova o token só com o app em primeiro plano (recomendação do Supabase para RN).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Mensagem legível para erros vindos do Supabase/Postgres. */
export function mensagemDeErro(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) {
    const msg = String((e as { message: string }).message);
    if (msg.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.';
    if (msg.includes('row-level security')) return 'Você não tem permissão para esta ação.';
    if (msg.includes('propostas_uma_ativa')) return 'Você já tem uma proposta ativa para este frete.';
    return msg;
  }
  return 'Algo deu errado. Tente novamente.';
}
