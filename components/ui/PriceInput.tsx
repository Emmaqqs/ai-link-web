import { cn } from "@/lib/utils";

interface PriceInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function PriceInput({ label, className, ...props }: PriceInputProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-white/60">
          {label}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40">
          $
        </div>
        <input
          {...props}
          className={cn(
            "w-full bg-black/50 border border-white/10 rounded-xl py-4 pl-8 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand font-bold",
            className
          )}
        />
      </div>
    </div>
  );
}
