import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigurado } from '@/lib/supabase';
import { registrar } from '@/lib/telemetria';
import type { Perfil } from '@/lib/types';

interface AuthState {
  carregando: boolean;
  session: Session | null;
  perfil: Perfil | null;
  recarregarPerfil: () => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(supabaseConfigurado);
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  const buscarPerfil = useCallback(async (uid: string | undefined) => {
    if (!uid) return setPerfil(null);
    const { data } = await supabase.from('perfis').select('*').eq('id', uid).maybeSingle();
    setPerfil((data as Perfil | null) ?? null);
  }, []);

  useEffect(() => {
    if (!supabaseConfigurado) return;
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await buscarPerfil(data.session?.user.id);
      setCarregando(false);
      if (data.session) registrar('app_aberto');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((evt, s) => {
      setSession(s);
      if (evt === 'SIGNED_IN' || evt === 'SIGNED_OUT' || evt === 'USER_UPDATED') {
        // Não chamar o Supabase direto dentro do callback (evita deadlock do supabase-js).
        setTimeout(async () => {
          setCarregando(true);
          await buscarPerfil(s?.user.id);
          setCarregando(false);
        }, 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [buscarPerfil]);

  const value: AuthState = {
    carregando,
    session,
    perfil,
    recarregarPerfil: () => buscarPerfil(session?.user.id),
    sair: async () => {
      await supabase.auth.signOut();
      setPerfil(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
