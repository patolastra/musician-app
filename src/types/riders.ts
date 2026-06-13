export type DocumentType = 'rider_tecnico' | 'rider_hospitalidad' | 'contrato' | 'otro';

export interface RiderDocument {
  id: string;
  title: string;
  type: DocumentType;
  content: string;
  isTemplate: boolean;
  showId?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
