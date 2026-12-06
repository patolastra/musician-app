import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useEditor, EditorContent, Extension, type Editor } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';

/**
 * Editor visual de notas, estilo Notion: el formato se ve mientras se escribe.
 * Atajos (como en Notion): «- » o «* » → viñetas · «1. » → lista numerada ·
 * Enter sigue la lista · Enter en un ítem vacío la termina · Tab / Shift+Tab
 * anidan · «# », «## », «### » → títulos · «> » → cita · **negrita**.
 * Entra y sale markdown, así lo guardado sigue siendo texto markdown.
 */

const LOOKS_LIKE_MD = /^(\s*([-*+]|\d+\.)\s|#{1,6}\s|>\s|\|.*\|)/m;

// Pegar texto plano que ya viene en markdown (sin HTML) → se convierte en formato.
// El pegado con HTML (desde una web o una IA) lo convierte el editor solo.
const MarkdownPaste = Extension.create({
  name: 'markdownPaste',
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey('markdownPaste'),
        props: {
          handlePaste: (_view, event) => {
            const dt = event.clipboardData;
            if (!dt || dt.getData('text/html')) return false;
            const text = dt.getData('text/plain');
            if (!text || !(LOOKS_LIKE_MD.test(text) || /\*\*[^*]+\*\*/.test(text))) return false;
            return editor.commands.insertContent(text, { contentType: 'markdown' });
          },
        },
      }),
    ];
  },
});

export default function NoteEditor({
  content,
  onChange,
  placeholder,
  editorRef,
}: {
  /** Markdown inicial (solo se lee al montar). */
  content: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  editorRef?: RefObject<Editor | null>;
}) {
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        underline: false, // no existe en markdown
        link: { openOnClick: true, autolink: true, HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } },
      }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder: ({ editor: ed }) => (ed.isEmpty ? placeholder ?? '' : '') }),
      Markdown,
      MarkdownPaste,
    ],
    content,
    contentType: 'markdown',
    editorProps: { attributes: { class: 'note-editor' } },
    onUpdate: ({ editor: ed }) => onChangeRef.current(ed.getMarkdown()),
  });

  useEffect(() => {
    if (editorRef) editorRef.current = editor;
  }, [editor, editorRef]);

  return <EditorContent editor={editor} />;
}
