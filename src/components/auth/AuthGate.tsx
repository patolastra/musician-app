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
  const [phase, setPhase] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, [phase]);

  const enviarCodigo = async () => {
    const correo = email.trim();
    if (!correo) { setMsg({ text: 'Escribe tu correo.', error: true }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({ email: correo, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) { setMsg({ text: traducir(error.message), error: true }); return; }
    setCode('');
    setPhase('code');
    setMsg({ text: 'Te enviamos un código a tu correo. Puede tardar un minuto.', error: false });
  };

  const verificar = async () => {
    const token = code.trim();
    if (!token) { setMsg({ text: 'Escribe el código del correo.', error: true }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'email' });
    setBusy(false);
    if (error) setMsg({ text: traducir(error.message), error: true });
    // si verifica bien, AuthGate reacciona solo
  };

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <Music4 className="text-violet-600 dark:text-violet-400" size={24} />
          <span className="text-lg font-bold text-violet-700 dark:text-violet-300">Mi Música</span>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          {phase === 'email'
            ? 'Entra una vez en este aparato para ver tus datos sincronizados.'
            : `Escribe el código que enviamos a ${email.trim()}.`}
        </p>

        {phase === 'email' ? (
          <form onSubmit={(e) => { e.preventDefault(); void enviarCodigo(); }} className="flex flex-col gap-3">
            <input
              ref={inputRef}
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
            />
            {msg && <Msg {...msg} />}
            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-violet-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-violet-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="animate-spin" size={15} />} Enviarme el código
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void verificar(); }} className="flex flex-col gap-3">
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Código del correo"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2.5 text-sm tracking-widest outline-none focus:border-violet-500"
            />
            {msg && <Msg {...msg} />}
            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-violet-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-violet-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="animate-spin" size={15} />} Entrar
            </button>
            <button
              type="button"
              onClick={() => { setPhase('email'); setMsg(null); }}
              disabled={busy}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 disabled:opacity-50"
            >
              ← Usar otro correo
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Msg({ text, error }: { text: string; error: boolean }) {
  return <div className={`text-xs ${error ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{text}</div>;
}

function traducir(m: string): string {
  const s = m.toLowerCase();
  if (s.includes('expired')) return 'El código venció. Pide uno nuevo.';
  if (s.includes('invalid') && (s.includes('otp') || s.includes('token'))) return 'Código incorrecto. Revísalo o pide uno nuevo.';
  if (s.includes('rate limit') || s.includes('too many') || s.includes('for security purposes')) return 'Demasiados intentos. Espera un minuto y reintenta.';
  if (s.includes('failed to fetch') || s.includes('network')) return 'Sin conexión. Revisa tu internet.';
  return m;
}
