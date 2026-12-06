export interface Note {
  id: string;
  /** Texto libre de la nota (puede tener varias líneas). */
  text: string;
  createdAt: string;
  /** Se setea al editar el texto. */
  updatedAt?: string;
}
