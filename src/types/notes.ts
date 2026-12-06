export interface Note {
  id: string;
  /** Título de la página. Opcional: las notas antiguas no lo tienen y se muestra la primera línea. */
  title?: string;
  /** Cuerpo de la página, en markdown. */
  text: string;
  createdAt: string;
  /** Se setea al editar título o texto. */
  updatedAt?: string;
}
