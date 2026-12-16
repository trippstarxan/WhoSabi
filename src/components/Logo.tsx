export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/assets/logo-mark.png"
      width={size}
      height={size}
      alt="WhoSabi"
      className={className}
      fetchPriority="high"
      decoding="async"
    />
  );
}

/**
 * The original WhoSabi wordmark is used exactly as supplied in the brand kit
 * (no redrawing, no substituted typeface).
 */
export function Wordmark({
  tone = 'ink',
  className,
  alt = 'WhoSabi',
}: {
  tone?: 'ink' | 'white';
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={tone === 'white' ? '/assets/logo-white.png' : '/assets/logo-black.png'}
      alt={alt}
      className={className}
      decoding="async"
    />
  );
}
