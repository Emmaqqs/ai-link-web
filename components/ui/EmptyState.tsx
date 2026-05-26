import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className = "" }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-3xl border border-dashed border-foreground/15 ${className}`}>
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center mb-5 text-foreground/30">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-black uppercase tracking-widest text-foreground/50 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-foreground/35 font-medium max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
