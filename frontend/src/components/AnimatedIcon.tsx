import { motion, useReducedMotion } from "motion/react";

export type CourseIconVariant =
  | "programming"
  | "cybersecurity"
  | "databases"
  | "ai"
  | "networks"
  | "general";

export function resolveCourseIcon(
  name?: string,
  category?: string,
): CourseIconVariant {
  const haystack = `${name ?? ""} ${category ?? ""}`;
  if (/seguridad|ciber|security|protecci[oó]n|auditor[ií]a/i.test(haystack)) {
    return "cybersecurity";
  }
  if (/inteligencia|artificial|\bia\b|machine|neural|deep|llm/i.test(haystack)) {
    return "ai";
  }
  if (/red(es)?|network|cloud|nube|infraestructura|servidor/i.test(haystack)) {
    return "networks";
  }
  if (/datos|database|sql|tidb|mysql|postgres|almac[eé]n/i.test(haystack)) {
    return "databases";
  }
  if (
    /program|c[oó]digo|web|java|python|react|software|arquitectura|desarrollo/i.test(
      haystack,
    )
  ) {
    return "programming";
  }
  return "general";
}

interface AnimatedIconProps {
  variant: CourseIconVariant;
  active?: boolean;
  size?: number;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AnimatedIcon({
  variant,
  active = false,
  size = 26,
}: AnimatedIconProps) {
  const reduced = useReducedMotion();
  const play = active && !reduced;

  const svgProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    className: "animated-course-icon",
  };

  if (variant === "programming") {
    return (
      <svg {...svgProps}>
        <motion.path
          d="M8.5 7 3.5 12l5 5"
          animate={play ? { x: [0, -2.2, 0] } : { x: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        />
        <motion.path
          d="M15.5 7 20.5 12l-5 5"
          animate={play ? { x: [0, 2.2, 0] } : { x: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        />
        <motion.path
          d="M14 4.5 10 19.5"
          style={{ transformOrigin: "12px 12px" }}
          animate={play ? { rotate: [0, -9, 3, 0] } : { rotate: 0 }}
          transition={{ duration: 0.65, ease: EASE }}
        />
      </svg>
    );
  }

  if (variant === "cybersecurity") {
    return (
      <svg {...svgProps}>
        <motion.g
          style={{ transformOrigin: "12px 12px" }}
          animate={play ? { y: [0, -1.8, 0], scale: [1, 1.04, 1] } : { y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <path d="M12 3 5 6v5.5c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z" />
          <motion.path
            d="m9 12.2 2.1 2.1 4.1-4.3"
            initial={false}
            animate={
              play
                ? { pathLength: [0.15, 1], opacity: [0.4, 1] }
                : { pathLength: 1, opacity: 1 }
            }
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
          />
        </motion.g>
      </svg>
    );
  }

  if (variant === "databases") {
    return (
      <svg {...svgProps}>
        {/* Capa superior */}
        <motion.g
          animate={play ? { y: [0, -2.1, 0] } : { y: 0 }}
          transition={{ duration: 0.62, ease: EASE }}
        >
          <ellipse cx="12" cy="5.5" rx="7" ry="2.5" />
          <path d="M5 5.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4" />
        </motion.g>
        {/* Capa media */}
        <motion.path
          d="M5 9.5v4.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V9.5"
          animate={play ? { y: [0, 0.3, 0] } : { y: 0 }}
          transition={{ duration: 0.62, delay: 0.07, ease: EASE }}
        />
        {/* Capa inferior */}
        <motion.path
          d="M5 14v4.5C5 19.9 8.1 21 12 21s7-1.1 7-2.5V14"
          animate={play ? { y: [0, 2.0, 0] } : { y: 0 }}
          transition={{ duration: 0.62, delay: 0.14, ease: EASE }}
        />
      </svg>
    );
  }

  if (variant === "ai") {
    return (
      <svg {...svgProps}>
        <motion.path
          d="M7.5 8 12 12m4.5-4L12 12m0 0-4.5 4.5M12 12l4.5 4.5M7.5 8h9M7.5 16.5h9"
          animate={
            play
              ? { opacity: [0.35, 1, 0.75, 1], pathLength: [0.35, 1] }
              : { opacity: 0.85, pathLength: 1 }
          }
          transition={{ duration: 0.68, ease: EASE }}
        />
        {[
          [6.5, 7.5, 0],
          [17.5, 7.5, 0.08],
          [12, 12, 0.14],
          [6.5, 17, 0.2],
          [17.5, 17, 0.24],
        ].map(([cx, cy, delay], i) => (
          <motion.circle
            key={i}
            cx={cx}
            cy={cy}
            r={i === 2 ? 2.3 : 1.7}
            fill="currentColor"
            stroke="none"
            style={{ transformOrigin: `${cx}px ${cy}px` }}
            animate={
              play
                ? { scale: [1, 1.32, 1], opacity: [0.7, 1, 0.9] }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: 0.55, delay, ease: EASE }}
          />
        ))}
      </svg>
    );
  }

  if (variant === "networks") {
    return (
      <svg {...svgProps}>
        <motion.path
          d="M6.5 17 12 6.5 17.5 17M7.8 16.8h8.4"
          animate={
            play
              ? { pathLength: [0.25, 1], opacity: [0.45, 1] }
              : { pathLength: 1, opacity: 0.9 }
          }
          transition={{ duration: 0.62, ease: EASE }}
        />
        {/* Paquete discreto de datos viajando entre nodos */}
        <motion.circle
          r="1.35"
          fill="currentColor"
          stroke="none"
          initial={{ cx: 6.5, cy: 17, opacity: 0 }}
          animate={
            play
              ? {
                  cx: [6.5, 12, 17.5],
                  cy: [17, 6.5, 17],
                  opacity: [0, 1, 1, 0],
                }
              : { cx: 6.5, cy: 17, opacity: 0 }
          }
          transition={{ duration: 0.72, ease: EASE }}
        />
        <circle cx="12" cy="5.5" r="2.1" />
        <circle cx="5.5" cy="17.5" r="2.1" />
        <circle cx="18.5" cy="17.5" r="2.1" />
      </svg>
    );
  }

  // Fallback general: libro académico con ligero despliegue
  return (
    <svg {...svgProps}>
      <motion.path
        d="M12 6.5c-2-1.5-5-1.8-8-1.2v12.2c3-.6 6-.3 8 1.2"
        style={{ transformOrigin: "12px 12px" }}
        animate={play ? { rotate: [0, -4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
      />
      <motion.path
        d="M12 6.5c2-1.5 5-1.8 8-1.2v12.2c-3-.6-6-.3-8 1.2"
        style={{ transformOrigin: "12px 12px" }}
        animate={play ? { rotate: [0, 4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
      />
      <path d="M12 6.5v12.2" />
    </svg>
  );
}
