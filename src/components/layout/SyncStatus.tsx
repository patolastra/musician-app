import { useEffect, useState } from 'react';
import { Cloud, CloudOff, RefreshCw, LogOut } from 'lucide-react';
import { supabase, supabaseEnabled } from '../../lib/supabase';
import { onSyncStatus } from '../../lib/sync';

type Status = 'idle' | 'syncing' | 'offline';

export default function SyncStatus() {
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => { onSyncStatus(setStatus); }, []);

  if (!supabaseEnabled) return null;

  const meta = {
    idle: { icon: Cloud, text: 'Sincronizado', cls: 'text-green-600 dark:text-green-400' },
    syncing: { icon: RefreshCw, text: 'Sincronizando…', cls: 'text-violet-600 dark:text-violet-400' },
    offline: { icon: CloudOff, text: 'Sin conexión', cls: 'text-amber-600 dark:text-amber-400' },
  }[status];
  const Icon = meta.icon;

  return (
    <div className="flex items-center justify-between px-3 py-1.5">
      <span className={`flex items-center gap-1.5 text-xs ${meta.cls}`}>
        <Icon size={13} className={status === 'syncing' ? 'animate-spin' : ''} /> {meta.text}
      </span>
      <button
        onClick={() => void supabase.auth.signOut()}
        title="Salir"
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
      >
        <LogOut size={13} /> Salir
      </button>
    </div>
  );
}
