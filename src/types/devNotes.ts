export type DevNoteKind = 'bug' | 'mejora' | 'idea';

/** Elemento concreto de la pantalla al que se apuntó con el "modo señalar". */
export interface DevNoteTarget {
  /** Descripción legible del elemento, p. ej. 'botón «Exportar datos»'. */
  label: string;
  /** Contexto contenedor (fila/tarjeta/sección) si aporta, p. ej. el nombre de un contacto. */
  context?: string;
}

export interface DevNote {
  id: string;
  kind: DevNoteKind;
  text: string;
  /** Ruta (pathname) donde se estaba al anotar, p. ej. "/proyectos". */
  route: string;
  /** Etiqueta legible del módulo, derivada de la ruta al anotar. */
  routeLabel: string;
  /** Elemento señalado en pantalla al anotar (opcional, modo señalar). */
  target?: DevNoteTarget;
  createdAt: string;
  resolved: boolean;
  resolvedAt?: string;
}
