export type DevNoteKind = 'bug' | 'mejora' | 'idea';

export interface DevNote {
  id: string;
  kind: DevNoteKind;
  text: string;
  /** Ruta (pathname) donde se estaba al anotar, p. ej. "/proyectos". */
  route: string;
  /** Etiqueta legible del módulo, derivada de la ruta al anotar. */
  routeLabel: string;
  createdAt: string;
  resolved: boolean;
  resolvedAt?: string;
}
