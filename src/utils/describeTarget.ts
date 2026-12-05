import type { DevNoteTarget } from '../types/devNotes';

/**
 * Traduce un elemento del DOM a una descripción legible en español, para el
 * "modo señalar" de las notas de desarrollo. Ej: botón «Exportar datos».
 */

const NOUN: Record<string, string> = {
  BUTTON: 'botón',
  A: 'enlace',
  INPUT: 'campo',
  TEXTAREA: 'campo',
  SELECT: 'selector',
  IMG: 'imagen',
  SVG: 'ícono',
  H1: 'título',
  H2: 'título',
  H3: 'título',
  H4: 'título',
  LI: 'ítem',
  TR: 'fila',
  TD: 'celda',
  TH: 'columna',
  LABEL: 'etiqueta',
};

function clean(s: string | null | undefined, max = 60): string {
  if (!s) return '';
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max).trimEnd() + '…' : t;
}

function nameOf(el: Element): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return clean(aria);
  const ph = (el as HTMLInputElement).placeholder;
  if (ph) return clean(ph);
  const title = el.getAttribute('title');
  if (title) return clean(title);
  const alt = el.getAttribute('alt');
  if (alt) return clean(alt);
  const txt = clean((el as HTMLElement).innerText || el.textContent || '');
  if (txt) return txt;
  const val = (el as HTMLInputElement).value;
  if (val) return clean(val);
  return '';
}

function nounOf(el: Element): string {
  if (NOUN[el.tagName]) return NOUN[el.tagName];
  const role = el.getAttribute('role');
  if (role === 'button') return 'botón';
  if (role === 'link') return 'enlace';
  if (role === 'heading') return 'título';
  if (role === 'textbox') return 'campo';
  return 'elemento';
}

export function describeTarget(start: Element | null): DevNoteTarget | null {
  if (!start) return null;

  // Subir al ancestro interactivo/etiquetable más cercano (unas pocas saltos),
  // así un clic sobre el ícono de un botón describe el botón, no el <svg>.
  const interactive = start.closest(
    'button, a, [role="button"], [role="link"], input, textarea, select, label, [role="textbox"]'
  );
  const el = interactive ?? start;

  const name = nameOf(el);
  const noun = nounOf(el);
  const label = name ? `${noun} «${name}»` : noun;

  // Contexto contenedor (fila/tarjeta/sección) para ubicar mejor el elemento,
  // útil sobre todo cuando el elemento no tiene texto propio (íconos, etc.).
  let context = '';
  const container = el.closest('tr, li, [data-card], section, article');
  if (container && container !== el) {
    const ctxText = clean((container as HTMLElement).innerText || '', 80);
    if (ctxText && ctxText !== name) context = ctxText;
  }

  return context ? { label, context } : { label };
}
