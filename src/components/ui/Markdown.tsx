import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

// ─── Render de markdown ──────────────────────────────────────────────────────
type Size = 'sm' | 'base';

const SHARED: Components = {
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="text-violet-600 dark:text-violet-400 underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-gray-300 dark:border-gray-600 pl-3 my-2 text-gray-600 dark:text-gray-300">{children}</blockquote>
  ),
  hr: () => <hr className="my-4 border-gray-200 dark:border-gray-700" />,
  code: ({ children }) => (
    <code className="font-mono text-[0.85em] px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-pink-700 dark:text-pink-300">{children}</code>
  ),
  pre: ({ children }) => (
    <pre className="my-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-x-auto text-gray-800 dark:text-gray-100 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit">{children}</pre>
  ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-[0.95em]">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-left font-semibold bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-100">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 align-top text-gray-700 dark:text-gray-200">{children}</td>
  ),
  strong: ({ children }) => <strong className="font-semibold text-gray-900 dark:text-gray-100">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="line-through opacity-70">{children}</del>,
};

const BY_SIZE: Record<Size, Components> = {
  sm: {
    ...SHARED,
    h1: ({ children }) => <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-3 mb-1">{children}</h1>,
    h2: ({ children }) => <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mt-3 mb-1">{children}</h2>,
    h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-2 mb-0.5">{children}</h3>,
    h4: ({ children }) => <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-2 mb-0.5">{children}</h4>,
    p: ({ children }) => <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-2">{children}</p>,
    ul: ({ children }) => <ul className="mb-2 pl-5" style={{ listStyleType: 'disc' }}>{children}</ul>,
    ol: ({ children }) => <ol className="mb-2 pl-5" style={{ listStyleType: 'decimal' }}>{children}</ol>,
    li: ({ children }) => <li className="text-sm text-gray-700 dark:text-gray-200 mb-0.5 leading-relaxed">{children}</li>,
  },
  base: {
    ...SHARED,
    h1: ({ children }) => <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-7 mb-2 first:mt-0">{children}</h1>,
    h2: ({ children }) => <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-6 mb-2 first:mt-0">{children}</h2>,
    h3: ({ children }) => <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mt-5 mb-1.5 first:mt-0">{children}</h3>,
    h4: ({ children }) => <h4 className="text-base font-semibold text-gray-800 dark:text-gray-100 mt-4 mb-1 first:mt-0">{children}</h4>,
    p: ({ children }) => <p className="text-base text-gray-700 dark:text-gray-200 leading-7 mb-3">{children}</p>,
    ul: ({ children }) => <ul className="mb-3 pl-6" style={{ listStyleType: 'disc' }}>{children}</ul>,
    ol: ({ children }) => <ol className="mb-3 pl-6" style={{ listStyleType: 'decimal' }}>{children}</ol>,
    li: ({ children }) => <li className="text-base text-gray-700 dark:text-gray-200 mb-1 leading-7">{children}</li>,
  },
};

export function MarkdownPreview({
  content,
  size = 'sm',
  emptyText = 'Sin contenido aún',
}: {
  content: string;
  size?: Size;
  emptyText?: string;
}) {
  if (!content) return <p className="text-sm text-gray-400 dark:text-gray-500 italic">{emptyText}</p>;
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={BY_SIZE[size]}>
      {content}
    </ReactMarkdown>
  );
}
