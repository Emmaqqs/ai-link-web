import { cn } from "@/lib/utils";

interface PriceInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function PriceInput({ label, className, id, ...props }: PriceInputProps) {
  const inputId = id ?? "price-input";
  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold text-gray-700 dark:text-white/80">
          {label}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-500 dark:text-white/55 font-bold">
          $
        </div>
        <input
          id={inputId}
          inputMode="decimal"
          {...props}
          className={cn(
            "w-full bg-background/60 border border-gray-200 dark:border-white/10 rounded-xl py-4 pl-8 pr-16 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent font-bold transition-all",
            className
          )}
        />
        <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-gray-500 dark:text-white/45 text-xs font-semibold">
          MXN
        </span>
      </div>
    </div>
  );
}
