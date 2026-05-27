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
    <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-3xl border border-dashed border-gray-200 dark:border-white/15 ${className}`}>
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-5 text-gray-400 dark:text-white/30">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-white/50 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-gray-400 dark:text-white/35 font-medium max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
