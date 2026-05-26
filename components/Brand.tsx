import Image from "next/image";
import Link from "next/link";

type Variant = "icon" | "wordmark" | "compact";

interface BrandProps {
  variant?: Variant;
  size?: number;
  href?: string | null;
  className?: string;
  textClassName?: string;
  priority?: boolean;
}

/**
 * Brand — logo wrapper. Uses public/logo.png.
 *
 * variants:
 *   - icon: logo only
 *   - wordmark: logo + "AI-Link" text (default)
 *   - compact: logo + "AL" abbreviation
 *
 * If `href` is set or omitted, wraps in <Link>. Pass `href={null}` to render plain.
 */
export function Brand({
  variant = "wordmark",
  size = 36,
  href = "/",
  className = "",
  textClassName = "",
  priority = false,
}: BrandProps) {
  const content = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Image
        src="/logo.png"
        alt="AI-Link"
        width={size}
        height={size}
        priority={priority}
        className="object-contain"
        style={{ width: size, height: size }}
      />
      {variant === "wordmark" && (
        <span className={`font-bold text-lg tracking-tight text-foreground ${textClassName}`}>
          AI-Link
        </span>
      )}
      {variant === "compact" && (
        <span className={`font-bold text-sm tracking-tight text-foreground ${textClassName}`}>
          AL
        </span>
      )}
    </span>
  );

  if (href === null) return content;
  return <Link href={href} aria-label="AI-Link, ir al inicio">{content}</Link>;
}
