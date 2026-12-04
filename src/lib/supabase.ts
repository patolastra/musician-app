import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** true si hay credenciales; si no, la app corre 100% local (sin nube). */
export const supabaseEnabled = Boolean(url && key);

// Cliente único. La sesión se guarda en localStorage (persistSession), así el
// login sobrevive recargas y funciona offline tras el primer ingreso.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'public-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
});
