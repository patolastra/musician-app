import { supabase } from './supabase';
import { useShowsStore } from '../stores/useShowsStore';
import { useFinancesStore } from '../stores/useFinancesStore';
import { useRepertoireStore } from '../stores/useRepertoireStore';
import { useContactsStore } from '../stores/useContactsStore';
import { useProjectsStore } from '../stores/useProjectsStore';
import { useTasksStore } from '../stores/useTasksStore';
import { usePressStore } from '../stores/usePressStore';
import { useRidersStore } from '../stores/useRidersStore';
import { useOpportunitiesStore } from '../stores/useOpportunitiesStore';
import { useOrganizationsStore } from '../stores/useOrganizationsStore';
import { useDevNotesStore } from '../stores/useDevNotesStore';
import { useFollowupsStore } from '../stores/useFollowupsStore';
import { useNotesStore } from '../stores/useNotesStore';

// Mínimo que necesitamos de cada store persistido de Zustand.
type SyncableStore = {
  persist: { getOptions: () => { name?: string }; rehydrate: () => void | Promise<void> };
  subscribe: (listener: () => void) => () => void;
};

const STORES = [
  useShowsStore, useFinancesStore, useRepertoireStore, useContactsStore,
  useProjectsStore, useTasksStore, usePressStore, useRidersStore,
  useOpportunitiesStore, useOrganizationsStore, useDevNotesStore,
  useFollowupsStore, useNotesStore,
] as unknown as SyncableStore[];

const TABLE = 'musician_app_state';
const META_KEY = 'musician-sync-meta';     // { [key]: updated_at remoto conocido }
const DIRTY_KEY = 'musician-sync-dirty';   // claves pendientes de subir (offline)
const PUSH_DEBOUNCE = 800;

type SyncStatus = 'idle' | 'syncing' | 'offline';
let onStatus: ((s: SyncStatus) => void) | null = null;
export function onSyncStatus(cb: (s: SyncStatus) => void) { onStatus = cb; }
function setStatus(s: SyncStatus) { try { onStatus?.(s); } catch { /* noop */ } }

let userId: string | null = null;
let applyingRemote = false;
const timers: Record<string, ReturnType<typeof setTimeout>> = {};
const byName = new Map<string, SyncableStore>();
const nameOf = (s: SyncableStore) => s.persist.getOptions().name as string;

function readJSON<T>(k: string, fallback: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function meta(): Record<string, string> { return readJSON<Record<string, string>>(META_KEY, {}); }
function setMeta(key: string, ts: string) { const m = meta(); m[key] = ts; try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* noop */ } }
function dirty(): string[] { return readJSON<string[]>(DIRTY_KEY, []); }
function setDirty(list: string[]) { try { localStorage.setItem(DIRTY_KEY, JSON.stringify([...new Set(list)])); } catch { /* noop */ } }
function addDirty(key: string) { setDirty([...dirty(), key]); }
function clearDirty(key: string) { setDirty(dirty().filter((k) => k !== key)); }

/** Baja del servidor lo que esté más nuevo que la copia local y rehidrata los stores. */
export async function pullAll() {
  if (!userId) return;
  setStatus('syncing');
  const { data, error } = await supabase.from(TABLE).select('key, data, updated_at');
  if (error || !data) { setStatus('offline'); return; }
  applyingRemote = true;
  try {
    const m = meta();
    for (const row of data as Array<{ key: string; data: unknown; updated_at: string }>) {
      const store = byName.get(row.key);
      if (!store) continue;
      if (!m[row.key] || row.updated_at > m[row.key]) {
        try { localStorage.setItem(row.key, JSON.stringify(row.data)); } catch { continue; }
        await store.persist.rehydrate();
        setMeta(row.key, row.updated_at);
      }
    }
  } finally { applyingRemote = false; setStatus('idle'); }
}

/** Sube la copia local de una clave (último en guardar manda). */
async function pushKey(key: string) {
  if (!userId) return;
  const raw = localStorage.getItem(key);
  if (!raw) return;
  let dataObj: unknown;
  try { dataObj = JSON.parse(raw); } catch { return; }
  setStatus('syncing');
  const now = new Date().toISOString();
  const { error } = await supabase
    .from(TABLE)
    .upsert({ owner: userId, key, data: dataObj, updated_at: now }, { onConflict: 'owner,key' });
  if (error) { addDirty(key); setStatus('offline'); return; }
  setMeta(key, now);
  clearDirty(key);
  setStatus('idle');
}

function schedulePush(key: string) {
  if (applyingRemote) return;
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => { void pushKey(key); }, PUSH_DEBOUNCE);
}

function flushDirty() { for (const k of dirty()) void pushKey(k); }

/** Arranca la sincronización tras el login. Idempotente. */
export async function startSync(uid: string) {
  if (userId) return;
  userId = uid;
  for (const s of STORES) byName.set(nameOf(s), s);

  // 1. Traer primero lo remoto.
  await pullAll();

  // 2. Sembrar lo local que aún no está en el servidor (primera vez en este equipo).
  const m = meta();
  for (const s of STORES) {
    const key = nameOf(s);
    if (localStorage.getItem(key) && !m[key]) void pushKey(key);
  }

  // 3. Reintentar lo que quedó pendiente sin conexión.
  flushDirty();

  // 4. Cada cambio local se sube (con debounce).
  for (const s of STORES) {
    const key = nameOf(s);
    s.subscribe(() => schedulePush(key));
  }

  // 5. Al volver a la app o recuperar conexión, re-sincronizar.
  const refresh = () => { void pullAll(); flushDirty(); };
  window.addEventListener('focus', refresh);
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}

export function stopSync() { userId = null; byName.clear(); }
