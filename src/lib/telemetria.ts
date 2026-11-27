import { Platform } from 'react-native';
import { supabase } from './supabase';

/**
 * Eventos do funil do piloto. Publicação, proposta, aceite, cancelamento e
 * conclusão são gravados pelo próprio banco (triggers/RPC), então não dependem
 * do app. Aqui ficam só os eventos de interface.
 */
export type EventoApp = 'app_aberto' | 'frete_visualizado' | 'contato_whatsapp' | 'filtro_aplicado';

export async function registrar(nome: EventoApp, freteId?: string, props: Record<string, unknown> = {}) {
  try {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return;
    await supabase.from('eventos_telemetria').insert({
      usuario_id: uid,
      nome,
      frete_id: freteId ?? null,
      props,
      plataforma: Platform.OS,
    });
  } catch {
    // Telemetria nunca pode quebrar a jornada do usuário.
  }
}
