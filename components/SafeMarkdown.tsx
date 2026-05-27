"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";

function isSafeHref(href?: string) {
    if (!href) return false;
    const normalized = href.trim().toLowerCase();
    return !normalized.startsWith("javascript:") && !normalized.startsWith("data:") && !normalized.startsWith("vbscript:");
}

export function SafeMarkdown({
    content,
    className = "",
}: {
    content: string;
    className?: string;
}) {
    return (
        <div className={className}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeSanitize]}
                skipHtml
                components={{
                    h1: ({ children }) => <h1 className="mt-0 mb-4 text-3xl md:text-4xl font-black tracking-tight italic uppercase text-foreground">{children}</h1>,
                    h2: ({ children }) => <h2 className="mt-8 mb-3 border-t border-foreground/10 pt-6 text-xl md:text-2xl font-black tracking-tight text-foreground">{children}</h2>,
                    h3: ({ children }) => <h3 className="mt-6 mb-2 text-lg font-black tracking-tight text-foreground">{children}</h3>,
                    p: ({ children }) => <p className="my-3 leading-7 text-foreground/80">{children}</p>,
                    ul: ({ children }) => <ul className="my-4 ml-5 list-disc space-y-2 text-foreground/80">{children}</ul>,
                    ol: ({ children }) => <ol className="my-4 ml-5 list-decimal space-y-2 text-foreground/80">{children}</ol>,
                    li: ({ children }) => <li className="pl-1 leading-7 marker:text-brand">{children}</li>,
                    blockquote: ({ children }) => <blockquote className="my-5 border-l-4 border-brand/40 bg-brand/5 px-4 py-3 text-foreground/75 italic rounded-r-2xl">{children}</blockquote>,
                    hr: () => <hr className="my-8 border-foreground/10" />,
                    table: ({ children }) => <div className="my-5 overflow-x-auto rounded-2xl border border-foreground/10 bg-background/50 shadow-sm"><table className="w-full border-collapse text-sm">{children}</table></div>,
                    thead: ({ children }) => <thead className="bg-foreground/5">{children}</thead>,
                    tbody: ({ children }) => <tbody>{children}</tbody>,
                    tr: ({ children }) => <tr className="border-b border-foreground/10 last:border-b-0">{children}</tr>,
                    th: ({ children }) => <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-widest text-foreground">{children}</th>,
                    td: ({ children }) => <td className="px-4 py-3 align-top text-foreground/80">{children}</td>,
                    code: ({ children, className }) => {
                        const isBlock = className?.includes("language-");
                        if (isBlock) {
                            return <code className="block whitespace-pre-wrap rounded-2xl border border-foreground/10 bg-black/50 p-4 font-mono text-[13px] leading-6 text-brand-100">{children}</code>;
                        }
                        return <code className="rounded-lg bg-foreground/10 px-1.5 py-0.5 font-mono text-[12px] text-marketing">{children}</code>;
                    },
                    pre: ({ children }) => <pre className="my-5 overflow-x-auto rounded-2xl border border-foreground/10 bg-black/40 p-0">{children}</pre>,
                    a: ({ href, children, ...props }) => {
                        if (!isSafeHref(href)) {
                            return <span {...props}>{children}</span>;
                        }
                        return (
                            <a href={href} target="_blank" rel="noreferrer noopener" {...props}>
                                {children}
                            </a>
                        );
                    },
                    img: () => null,
                    script: () => null,
                    iframe: () => null,
                    object: () => null,
                    embed: () => null,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
