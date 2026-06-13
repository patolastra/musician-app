import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Contact } from '../types/contacts';

interface ContactsState {
  contacts: Contact[];
  addContact: (c: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateContact: (id: string, updates: Partial<Omit<Contact, 'id' | 'createdAt'>>) => void;
  deleteContact: (id: string) => void;
  getContactById: (id: string) => Contact | undefined;
}

export const useContactsStore = create<ContactsState>()(
  persist(
    (set, get) => ({
      contacts: [],
      addContact: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ contacts: [...s.contacts, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateContact: (id, updates) => {
        set((s) => ({
          contacts: s.contacts.map((c) =>
            c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
          ),
        }));
      },
      deleteContact: (id) => set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
      getContactById: (id) => get().contacts.find((c) => c.id === id),
    }),
    { name: 'musician-contacts' }
  )
);
