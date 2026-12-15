import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

interface MarkdownRendererProps {
  content?: string | null;
  className?: string;
}

/**
 * Safely renders AI-generated Markdown into clean, document-style legal formatting
 * with XSS sanitization and graceful fallback for plain or malformed text.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content || !content.trim()) {
    return null;
  }

  return (
    <div className={`veritax-markdown text-sm text-ink-main leading-relaxed break-words space-y-3 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base font-bold text-navy-primary mt-4 mb-1.5 border-b border-surface-border pb-1">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm font-bold text-navy-primary mt-3.5 mb-1">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-ink-main mt-3 mb-1">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary mt-2.5 mb-1">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="text-sm leading-relaxed text-ink-main">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold text-navy-primary">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-main">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1.5 text-sm text-ink-main">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-gold-accent bg-surface-page pl-3 py-1.5 text-xs text-ink-secondary italic rounded-r">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-2 rounded-lg border border-surface-border">
              <table className="w-full text-left text-xs border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-surface-page text-ink-secondary uppercase">{children}</thead>,
          th: ({ children }) => <th className="px-3 py-2 font-semibold border-b border-surface-border">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2 border-b border-surface-border text-ink-main">{children}</td>,
          code: ({ className: codeClass, children }) => {
            const isBlock = Boolean(codeClass && codeClass.includes('language-'));
            if (isBlock) {
              return (
                <pre className="overflow-x-auto rounded-lg bg-surface-page border border-surface-border p-3 text-xs font-mono text-ink-main">
                  <code>{children}</code>
                </pre>
              );
            }
            return (
              <code className="rounded bg-surface-page px-1.5 py-0.5 text-xs font-mono text-navy-primary border border-surface-border">
                {children}
              </code>
            );
          },
          hr: () => <hr className="border-surface-border my-3" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
