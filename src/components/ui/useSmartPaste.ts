import { useCallback } from 'react';
import TurndownService from 'turndown';

// ─── HTML → Markdown al pegar (texto copiado desde una IA, una web, etc.) ────
const td = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
});

export function useSmartPaste(onChange: (val: string) => void, currentValue: string) {
  return useCallback((e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData.getData('text/html');
    if (!html) return; // no hay HTML, dejar comportamiento por defecto
    e.preventDefault();
    const markdown = td.turndown(html);
    const ta = e.currentTarget;
    const start = ta.selectionStart ?? currentValue.length;
    const end = ta.selectionEnd ?? currentValue.length;
    const next = currentValue.slice(0, start) + markdown + currentValue.slice(end);
    onChange(next);
    // restaurar cursor después del texto pegado
    requestAnimationFrame(() => {
      ta.selectionStart = ta.selectionEnd = start + markdown.length;
    });
  }, [onChange, currentValue]);
}
