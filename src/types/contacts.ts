export type ContactRole =
  | 'productor'
  | 'manager'
  | 'venue'
  | 'periodista'
  | 'tecnico'
  | 'musico'
  | 'sello'
  | 'programador'
  | 'gestor_cultural'
  | 'dueno_local'
  | 'supervisor_musical'
  | 'otro';

export interface Contact {
  id: string;
  name: string;
  role: ContactRole;
  phone: string;
  email: string;
  instagram?: string;
  city: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
