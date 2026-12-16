import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";

interface BrandLogoProps {
  size?: number;
  variant?: "full" | "compact";
  animated?: boolean;
  className?: string;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Símbolo oficial de Capacitación: birrete académico sobre capas flotantes
 * isométricas de Liquid Glass. Fondo transparente, adaptable a modo claro y
 * oscuro mediante tokens CSS, con acento estratégico #0040FF.
 */
export function BrandLogo({
  size = 40,
  variant,
  animated = false,
  className = "",
}: BrandLogoProps) {
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const resolvedVariant = variant ?? (size <= 28 ? "compact" : "full");
  const playIdle = animated && !reduced;

  if (resolvedVariant === "compact") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`brand-logo brand-logo-compact ${className}`.trim()}
      >
        <defs>
          <linearGradient id={`cg-${uid}`} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--logo-top-start)" />
            <stop offset="100%" stopColor="var(--logo-top-end)" />
          </linearGradient>
        </defs>
        {/* Capa inferior Liquid Glass */}
        <path
          d="M32 58 8 44.5 32 31l24 13.5L32 58Z"
          fill="var(--logo-plate-1)"
          stroke="var(--logo-stroke)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Capa superior Liquid Glass con borde #0040FF */}
        <path
          d="M32 48 8 34.5 32 21l24 13.5L32 48Z"
          fill={`url(#cg-${uid})`}
          stroke="var(--logo-top-stroke)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Birrete compacto de alto contraste */}
        <path
          d="M32 10 13 19.5 32 29l19-9.5L32 10Z"
          fill="var(--logo-ink)"
          stroke="var(--logo-ink)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M21 24.5v8.2c0 2.6 5 5.3 11 5.3s11-2.7 11-5.3v-8.2"
          stroke="var(--logo-ink)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M49 20.5v10.5"
          stroke="var(--electric)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="49" cy="33" r="2.6" fill="var(--electric)" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`brand-logo brand-logo-full ${className}`.trim()}
    >
      <defs>
        <linearGradient id={`top-${uid}`} x1="12" y1="14" x2="54" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--logo-top-start)" />
          <stop offset="100%" stopColor="var(--logo-top-end)" />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="10" y1="22" x2="54" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--logo-rim-a)" />
          <stop offset="55%" stopColor="var(--electric)" stopOpacity="0.65" />
          <stop offset="100%" stopColor="var(--logo-rim-b)" />
        </linearGradient>
      </defs>

      {/* Capa 1 (base) */}
      <motion.path
        className="logo-layer logo-layer-1"
        d="M32 60 9 47.5 32 35l23 12.5L32 60Z"
        fill="var(--logo-plate-1)"
        stroke="var(--logo-stroke)"
        strokeWidth="1.25"
        strokeLinejoin="round"
        animate={playIdle ? { y: [0, 1.2, 0] } : undefined}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Capa 2 */}
      <motion.path
        className="logo-layer logo-layer-2"
        d="M32 53.5 9 41 32 28.5 55 41 32 53.5Z"
        fill="var(--logo-plate-2)"
        stroke="var(--logo-stroke)"
        strokeWidth="1.25"
        strokeLinejoin="round"
        animate={playIdle ? { y: [0, 0.4, 0] } : undefined}
        transition={{ duration: 3.4, delay: 0.15, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Capa 3 */}
      <motion.path
        className="logo-layer logo-layer-3"
        d="M32 47 9 34.5 32 22l23 12.5L32 47Z"
        fill="var(--logo-plate-3)"
        stroke="var(--logo-stroke)"
        strokeWidth="1.3"
        strokeLinejoin="round"
        animate={playIdle ? { y: [0, -0.6, 0] } : undefined}
        transition={{ duration: 3.4, delay: 0.3, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Capa 4 (cristal superior con reflejo Electric Blue #0040FF) */}
      <motion.path
        className="logo-layer logo-layer-4"
        d="M32 40.5 9 28 32 15.5 55 28 32 40.5Z"
        fill={`url(#top-${uid})`}
        stroke={`url(#rim-${uid})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
        animate={playIdle ? { y: [0, -1.6, 0] } : undefined}
        transition={{ duration: 3.4, delay: 0.45, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Birrete académico sobre las capas Liquid Glass */}
      <motion.g
        className="logo-cap"
        animate={playIdle ? { y: [0, -2.4, 0] } : undefined}
        transition={{ duration: 3.4, delay: 0.55, ease: EASE, repeat: Infinity }}
      >
        <path
          d="M32 8 15.5 16.5 32 25l16.5-8.5L32 8Z"
          fill="var(--logo-ink)"
          stroke="var(--logo-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 21v6.2c0 2.2 4.3 4.3 9.5 4.3s9.5-2.1 9.5-4.3V21"
          stroke="var(--logo-ink)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M46.5 17.5v8.2"
          stroke="var(--electric)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="46.5" cy="27.2" r="2.1" fill="var(--electric)" />
      </motion.g>
    </svg>
  );
}
