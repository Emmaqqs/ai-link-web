import { cn } from "@/lib/utils";

interface InfoBoxProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
}

export function InfoBox({ title, children, className, ...props }: InfoBoxProps) {
  return (
    <div
      className={cn(
        " dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 backdrop-blur-md",
        className
      )}
      {...props}
    >
      {title && (
        <h3 className="text-xl font-semibold text-foreground mb-4">{title}</h3>
      )}
      {children}
    </div>
  );
}
