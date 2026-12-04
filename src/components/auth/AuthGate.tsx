import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Music4, Loader2 } from 'lucide-react';
import { supabase, supabaseEnabled } from '../../lib/supabase';
import { startSync, stopSync } from '../../lib/sync';

type Status = 'loading' | 'in' | 'out';

export default function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(supabaseEnabled ? 'loading' : 'in');

  useEffect(() => {
    if (!supabaseEnabled) return; // sin credenciales: modo 100% local
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) { setStatus('in'); void startSync(session.user.id); }
      else { setStatus('out'); stopSync(); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (status === 'loading') return <Splash />;
  if (status === 'out') return <Login />;
  return <>{children}</>;
}

function Splash() {
  return (
    <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900 text-violet-600 dark:text-violet-400">
      <Loader2 className="animate-spin" size={28} />
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => { emailRef.current?.focus(); }, []);

  const entrar = async () => {
    if (!email || !password) { setMsg({ text: 'Completa correo y contraseña.', error: true }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg({ text: traducir(error.message), error: true });
    // si entra bien, AuthGate reacciona solo
  };

  const crear = async () => {
    if (!email || !password) { setMsg({ text: 'Completa correo y contraseña.', error: true }); return; }
    if (password.length < 6) { setMsg({ text: 'La contraseña debe tener al menos 6 caracteres.', error: true }); return; }
    setBusy(true); setMsg(null);
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (error) { setMsg({ text: traducir(error.message), error: true }); return; }
    if (!data.session) {
      setMsg({ text: 'Esa cuenta ya existe. Entra con tu contraseña.', error: true });
    }
    // con "Confirm email" apagado, signUp entrega sesión y AuthGate entra solo
  };

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <Music4 className="text-violet-600 dark:text-violet-400" size={24} />
          <span className="text-lg font-bold text-violet-700 dark:text-violet-300">Mi Música</span>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          Entra una vez en este aparato para ver tus datos sincronizados.
        </p>

        <form onSubmit={(e) => { e.preventDefault(); void entrar(); }} className="flex flex-col gap-3">
          <input
            ref={emailRef}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
          />

          {msg && (
            <div className={`text-xs ${msg.error ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
              {msg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-violet-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-violet-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="animate-spin" size={15} />} Entrar
          </button>
          <button
            type="button"
            onClick={() => void crear()}
            disabled={busy}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 disabled:opacity-50"
          >
            Primera vez — crear cuenta
          </button>
        </form>
      </div>
    </div>
  );
}

function traducir(m: string): string {
  const s = m.toLowerCase();
  if (s.includes('invalid login') || s.includes('invalid credentials')) return 'Correo o contraseña incorrectos.';
  if (s.includes('already registered') || s.includes('already been registered')) return 'Esa cuenta ya existe. Entra con tu contraseña.';
  if (s.includes('email not confirmed')) return 'Tu correo aún no está confirmado.';
  if (s.includes('password') && s.includes('6')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (s.includes('failed to fetch') || s.includes('network')) return 'Sin conexión. Revisa tu internet.';
  return m;
}
