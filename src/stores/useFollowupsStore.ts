import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Followup, FollowupTouch } from '../types/followups';
import { FOLLOWUP_DAYS, isActive } from '../types/followups';

function inDays(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

interface FollowupsState {
  followups: Followup[];
  /** Crea un seguimiento. Por defecto registra que ya le escribiste hoy y agenda el próximo follow-up. */
  addFollowup: (data: { contactId: string; subject: string; note?: string; logFirstSent?: boolean; cadenceDays?: number }) => void;
  /** "Le escribí": registra un mensaje enviado y agenda el próximo follow-up. */
  logSent: (id: string, note?: string) => void;
  /** "Me respondió": registra respuesta y lo saca de la cola. */
  logReply: (id: string, note?: string) => void;
  /** "Posponer": corre el próximo follow-up unos días. */
  snooze: (id: string, days?: number) => void;
  /** "Cerrar": cerrado bien o sin éxito. */
  close: (id: string, exito: boolean) => void;
  /** Reabrir un seguimiento cerrado / en pausa. */
  reopen: (id: string) => void;
  updateFollowup: (id: string, updates: Partial<Pick<Followup, 'subject' | 'nextFollowupDate' | 'status'>>) => void;
  deleteFollowup: (id: string) => void;
  /** Seguimiento activo de un contacto (si tiene). */
  activeByContact: (contactId: string) => Followup | undefined;
}

function touch(kind: FollowupTouch['kind'], note?: string): FollowupTouch {
  return { id: nanoid(), kind, date: new Date().toISOString(), note: note?.trim() || undefined };
}

export const useFollowupsStore = create<FollowupsState>()(
  persist(
    (set, get) => ({
      followups: [],

      addFollowup: ({ contactId, subject, note, logFirstSent = true, cadenceDays = FOLLOWUP_DAYS }) => {
        const now = new Date().toISOString();
        const f: Followup = {
          id: nanoid(),
          contactId,
          subject: subject.trim(),
          status: 'esperando',
          nextFollowupDate: logFirstSent ? inDays(cadenceDays) : undefined,
          cadenceDays,
          touches: logFirstSent ? [touch('enviado', note)] : [],
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ followups: [f, ...s.followups] }));
      },

      logSent: (id, note) =>
        set((s) => ({
          followups: s.followups.map((f) =>
            f.id === id
              ? { ...f, status: 'esperando', nextFollowupDate: inDays(f.cadenceDays ?? FOLLOWUP_DAYS), touches: [...f.touches, touch('enviado', note)], updatedAt: new Date().toISOString() }
              : f
          ),
        })),

      logReply: (id, note) =>
        set((s) => ({
          followups: s.followups.map((f) =>
            f.id === id
              ? { ...f, status: 'respondio', nextFollowupDate: undefined, touches: [...f.touches, touch('recibido', note)], updatedAt: new Date().toISOString() }
              : f
          ),
        })),

      snooze: (id, days) =>
        set((s) => ({
          followups: s.followups.map((f) => {
            if (f.id !== id) return f;
            // Si eligió un plazo explícito, además pasa a ser el ritmo del seguimiento.
            const d = days ?? f.cadenceDays ?? FOLLOWUP_DAYS;
            return {
              ...f,
              status: 'esperando',
              nextFollowupDate: inDays(d),
              cadenceDays: days ?? f.cadenceDays,
              updatedAt: new Date().toISOString(),
            };
          }),
        })),

      close: (id, exito) =>
        set((s) => ({
          followups: s.followups.map((f) =>
            f.id === id
              ? { ...f, status: exito ? 'cerrado_ok' : 'cerrado_sin_exito', nextFollowupDate: undefined, updatedAt: new Date().toISOString() }
              : f
          ),
        })),

      reopen: (id) =>
        set((s) => ({
          followups: s.followups.map((f) =>
            f.id === id
              ? { ...f, status: 'esperando', nextFollowupDate: inDays(f.cadenceDays ?? FOLLOWUP_DAYS), updatedAt: new Date().toISOString() }
              : f
          ),
        })),

      updateFollowup: (id, updates) =>
        set((s) => ({
          followups: s.followups.map((f) =>
            f.id === id ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f
          ),
        })),

      deleteFollowup: (id) => set((s) => ({ followups: s.followups.filter((f) => f.id !== id) })),

      activeByContact: (contactId) => get().followups.find((f) => f.contactId === contactId && isActive(f.status)),
    }),
    { name: 'musician-followups' }
  )
);
