interface BrandWordmarkProps {
  className?: string;
}

export function BrandWordmark({ className = 'h-5 md:h-6 w-auto' }: BrandWordmarkProps) {
  return (
    <svg
      viewBox="0 0 184 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="STREAME"
    >
      <defs>
        <path id="streame-arch" d="M 4 30 Q 92 22 180 30" />
      </defs>
      <text
        x="92"
        y="27"
        textAnchor="middle"
        fill="#e50914"
        fontFamily="Inter, -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif"
        fontWeight="900"
        fontSize="28"
        letterSpacing="2.5"
      >
        STREAME
      </text>
      <path
        d="M 10 33.5 Q 92 28.5 174 33.5"
        stroke="#b91c1c"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
