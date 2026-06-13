export type ShowStatus = 'confirmado' | 'pendiente' | 'cancelado';

export interface Show {
  id: string;
  title: string;
  venue: string;
  city: string;
  date: string;
  callTime: string;
  showTime: string;
  status: ShowStatus;
  cachet: number;
  currency: string;
  paid: boolean;
  notes: string;
  setlistId?: string;
  contactIds: string[];
  opportunityId?: string;
  createdAt: string;
  updatedAt: string;
}
