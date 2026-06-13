import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Organization } from '../types/booking';

interface OrganizationsState {
  organizations: Organization[];
  addOrganization: (o: Omit<Organization, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateOrganization: (id: string, updates: Partial<Omit<Organization, 'id' | 'createdAt'>>) => void;
  deleteOrganization: (id: string) => void;
  getOrganizationById: (id: string) => Organization | undefined;
}

export const useOrganizationsStore = create<OrganizationsState>()(
  persist(
    (set, get) => ({
      organizations: [],
      addOrganization: (data) => {
        const id = nanoid();
        const now = new Date().toISOString();
        set((s) => ({ organizations: [...s.organizations, { ...data, id, createdAt: now, updatedAt: now }] }));
        return id;
      },
      updateOrganization: (id, updates) => {
        set((s) => ({
          organizations: s.organizations.map((o) =>
            o.id === id ? { ...o, ...updates, updatedAt: new Date().toISOString() } : o
          ),
        }));
      },
      deleteOrganization: (id) => set((s) => ({ organizations: s.organizations.filter((o) => o.id !== id) })),
      getOrganizationById: (id) => get().organizations.find((o) => o.id === id),
    }),
    { name: 'musician-organizations' }
  )
);
