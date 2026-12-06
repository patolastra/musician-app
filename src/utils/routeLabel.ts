/**
 * Traduce un pathname a una etiqueta legible del módulo, para saber "dónde"
 * se anotó un bug/mejora. Coincidencia por prefijo (la más larga gana).
 */
const MAP: Array<[string, string]> = [
  ['/booking/op/', 'Booking · Detalle oportunidad'],
  ['/booking/tablero', 'Booking · Tablero'],
  ['/booking/lista', 'Booking · Lista'],
  ['/booking/calendario', 'Booking · Calendario'],
  ['/booking/metricas', 'Booking · Métricas'],
  ['/booking', 'Booking'],
  ['/proyectos', 'Proyectos'],
  ['/shows', 'Shows'],
  ['/finanzas', 'Finanzas'],
  ['/repertorio', 'Repertorio'],
  ['/contactos', 'Contactos'],
  ['/tareas', 'Tareas'],
  ['/prensa', 'Prensa'],
  ['/riders', 'Riders'],
  ['/dev', 'Notas de desarrollo'],
  ['/notas', 'Notas'],
  ['/', 'Dashboard'],
];

export function routeLabel(pathname: string): string {
  const hit = MAP.find(([prefix]) =>
    prefix === '/' ? pathname === '/' : pathname.startsWith(prefix)
  );
  return hit ? hit[1] : pathname;
}
