import { createClient } from '@supabase/supabase-js';

// Credenciales de Supabase. Se toman de .env en dev; si faltan (p. ej. en el
// build de producción sin secretos), se usan estas por defecto. La publishable
// key es pública por diseño (va en el frontend); los datos los protege RLS.
const url = (import.meta.env.VITE_SUPABASE_URL as string) || 'https://qobujafwamjpqdqxccew.supabase.co';
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || 'sb_publishable_iL_-rrhTw0zY2A53R8fQZg_jCuF41FF';

/** true si hay credenciales; si no, la app corre 100% local (sin nube). */
export const supabaseEnabled = Boolean(url && key);

// Cliente único. La sesión se guarda en localStorage (persistSession), así el
// login sobrevive recargas y funciona offline tras el primer ingreso.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'public-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
});
