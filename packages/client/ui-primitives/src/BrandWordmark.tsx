import type { IconProps } from './icons/props.ts'

/** Display options for the official brand wordmark. */
export interface BrandWordmarkProps extends IconProps {
  /** Whether to include the leading whale mark; defaults to true. */
  includeMark?: boolean | undefined
}

/**
 * Render the full brand wordmark.
 * @param props - Display options for the official brand wordmark.
 * @returns the wordmark svg (aria-hidden decorative brand art).
 */
export function BrandWordmark({ size = 24, className, includeMark = true }: BrandWordmarkProps) {
  const width = includeMark ? 148 : 118
  return (
    <svg
      width={(size * width) / 24}
      height={size}
      className={className}
      viewBox={includeMark ? '0 0 148 24' : '30 0 118 24'}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dsh-brand-cyan-blue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00f0ff" />
          <stop offset="45%" stopColor="#00c8ff" />
          <stop offset="100%" stopColor="#0072ff" />
        </linearGradient>
        <filter id="dsh-brand-neon-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#00f0ff" floodOpacity="0.6" />
        </filter>
      </defs>
      {includeMark && (
        <g filter="url(#dsh-brand-neon-glow)">
          <path
            d="M4 19L16 4H24L12 19H4Z"
            fill="url(#dsh-brand-cyan-blue)"
          />
          <path
            d="M1 19L9 9H13L5 19H1Z"
            fill="#00f0ff"
            opacity="0.8"
          />
        </g>
      )}
      <text
        x={includeMark ? '28' : '32'}
        y="18.5"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="18"
        letterSpacing="0.05em"
        fill="url(#dsh-brand-cyan-blue)"
        filter="url(#dsh-brand-neon-glow)"
      >
        简涛&nbsp;<tspan fontWeight="900" fontStyle="italic" letterSpacing="0.08em">CLI</tspan>
      </text>
    </svg>
  )
}
