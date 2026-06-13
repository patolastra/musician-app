import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Transaction } from '../types/finances';

interface FinancesState {
  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTransaction: (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>) => void;
  deleteTransaction: (id: string) => void;
  getTotalIngresos: () => number;
  getTotalGastos: () => number;
  getBalance: () => number;
}

export const useFinancesStore = create<FinancesState>()(
  persist(
    (set, get) => ({
      transactions: [],
      addTransaction: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ transactions: [...s.transactions, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateTransaction: (id, updates) => {
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },
      deleteTransaction: (id) => set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) })),
      getTotalIngresos: () => get().transactions.filter((t) => t.type === 'ingreso').reduce((acc, t) => acc + t.amount, 0),
      getTotalGastos: () => get().transactions.filter((t) => t.type === 'gasto').reduce((acc, t) => acc + t.amount, 0),
      getBalance: () => get().getTotalIngresos() - get().getTotalGastos(),
    }),
    { name: 'musician-finances' }
  )
);
