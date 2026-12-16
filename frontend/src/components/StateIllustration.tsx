import type { ReactNode } from "react";

export type StateKind =
  | "empty-courses"
  | "empty-search"
  | "enrollment-confirmed"
  | "profile-empty"
  | "loading"
  | "connection-error"
  | "empty-report";

interface StateIllustrationProps {
  kind: StateKind;
  title?: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

function IllustrationSvg({ kind }: { kind: StateKind }) {
  const common = {
    width: 68,
    height: 68,
    viewBox: "0 0 72 72",
    fill: "none",
    "aria-hidden": true as const,
    className: "state-svg",
  };

  if (kind === "empty-courses") {
    return (
      <svg {...common}>
        <rect x="10" y="18" width="52" height="36" rx="10" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.6" />
        <rect x="17" y="25" width="38" height="22" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" />
        <path d="M26 36h20M36 29v14" stroke="var(--electric)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "empty-search") {
    return (
      <svg {...common}>
        <circle cx="33" cy="33" r="15" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.8" />
        <circle cx="33" cy="33" r="9" stroke="var(--electric)" strokeOpacity="0.65" strokeWidth="1.4" strokeDasharray="3 3" />
        <path d="m44.5 44.5 11 11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "enrollment-confirmed") {
    return (
      <svg {...common}>
        <circle cx="36" cy="36" r="22" fill="var(--sem-success-bg)" stroke="var(--sem-success)" strokeOpacity="0.45" strokeWidth="1.6" />
        <path d="m26 36.5 6.8 6.8L46.5 29" stroke="var(--sem-success)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === "profile-empty") {
    return (
      <svg {...common}>
        <rect x="11" y="16" width="50" height="40" rx="11" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
        <circle cx="27" cy="33" r="6" stroke="var(--electric)" strokeWidth="1.8" />
        <path d="M19 47c1.6-4.4 4.8-6.4 8-6.4s6.4 2 8 6.4" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M41 30h12M41 37h9M41 44h11" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "loading") {
    return (
      <svg {...common}>
        <rect x="12" y="18" width="48" height="10" rx="5" fill="currentColor" fillOpacity="0.12" />
        <rect x="12" y="33" width="38" height="8" rx="4" fill="var(--electric)" fillOpacity="0.24" />
        <rect x="12" y="46" width="30" height="8" rx="4" fill="currentColor" fillOpacity="0.1" />
      </svg>
    );
  }

  if (kind === "connection-error") {
    return (
      <svg {...common}>
        <circle cx="36" cy="36" r="22" fill="var(--sem-error-bg)" stroke="var(--sem-error)" strokeOpacity="0.45" strokeWidth="1.6" />
        <path d="M36 25v14" stroke="var(--sem-error)" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="36" cy="46" r="1.8" fill="var(--sem-error)" />
      </svg>
    );
  }

  // empty-report
  return (
    <svg {...common}>
      <rect x="14" y="14" width="44" height="44" rx="10" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.6" />
      <path d="M24 44V35M36 44V27M48 44V31" stroke="var(--electric)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20 48h32" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function StateIllustration({
  kind,
  title,
  description,
  action,
  compact = false,
}: StateIllustrationProps) {
  return (
    <div
      className={compact ? "state-box state-box-compact" : "state-box"}
      role={kind === "connection-error" ? "alert" : "status"}
    >
      <IllustrationSvg kind={kind} />
      <div className="state-copy">
        {title && <strong>{title}</strong>}
        {description && <p>{description}</p>}
      </div>
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}
