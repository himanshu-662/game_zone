export function BrandLogo({
  size = 24,
  showWordmark = true,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 256 256"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fill="currentColor"
          d="M44 44 H212 L172 84 H84 L44 44 Z M156 96 H212 L100 208 H44 L156 96 Z M116 172 H212 L172 212 H76 L116 172 Z"
        />
        <polygon fill="#5E6AD2" points="44,104 85.6,128 44,152" />
      </svg>
      {showWordmark && (
        <span className="text-sm font-semibold tracking-[0.14em] text-[#f5f5f7]">
          GAMEZONE
        </span>
      )}
    </span>
  );
}
