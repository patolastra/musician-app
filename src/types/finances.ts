export type TransactionType = 'ingreso' | 'gasto';
export type PaymentStatus = 'cobrado' | 'pendiente' | 'cancelado';

export const TRANSACTION_CATEGORIES = [
  'show', 'estudio', 'equipo', 'promo', 'transporte', 'otro',
] as const;
export type TransactionCategory = typeof TRANSACTION_CATEGORIES[number];

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  description: string;
  category: TransactionCategory;
  date: string;
  paymentStatus: PaymentStatus;
  showId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
