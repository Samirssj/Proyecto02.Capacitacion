import { useState } from "react";
import { AnimatedIcon, resolveCourseIcon } from "./AnimatedIcon";

export interface CoverAsset {
  src: string;
  fallback: string;
  alt: string;
}

const DEFAULT_COVER = "/covers/cover-default.webp";

const CODE_COVERS: Record<string, string> = {
  CUR001: "/covers/cur001-programacion.webp",
  CUR002: "/covers/cur002-ciberseguridad.webp",
  CUR003: "/covers/cur003-bases-de-datos.webp",
};

export function resolveCourseCover(
  code?: string,
  name?: string,
  category?: string,
): CoverAsset {
  const normalizedCode = (code ?? "").trim().toUpperCase();
  let src = CODE_COVERS[normalizedCode];
  if (!src) {
    const theme = resolveCourseIcon(name, category);
    if (theme === "programming") src = "/covers/cur001-programacion.webp";
    else if (theme === "cybersecurity") src = "/covers/cur002-ciberseguridad.webp";
    else if (theme === "databases") src = "/covers/cur003-bases-de-datos.webp";
    else src = DEFAULT_COVER;
  }
  const label = name?.trim()
    ? `Portada ilustrativa del curso ${name.trim()}`
    : "Portada ilustrativa de curso institucional";
  return { src, fallback: DEFAULT_COVER, alt: label };
}

interface CourseCoverProps {
  code?: string;
  name?: string;
  category?: string;
  modality?: string;
  active?: boolean;
  eager?: boolean;
}

export function CourseCover({
  code,
  name,
  category,
  modality,
  active = false,
  eager = false,
}: CourseCoverProps) {
  const asset = resolveCourseCover(code, name, category);
  const [src, setSrc] = useState(asset.src);
  const [loaded, setLoaded] = useState(false);
  const variant = resolveCourseIcon(name, category ?? code);

  return (
    <div className="course-cover">
      <img
        src={src}
        alt={asset.alt}
        width={960}
        height={540}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={loaded ? "course-cover-img is-loaded" : "course-cover-img"}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (src !== asset.fallback) {
            setSrc(asset.fallback);
          } else {
            setLoaded(true);
          }
        }}
      />
      <div className="course-cover-scrim" aria-hidden="true" />
      <div className="course-cover-overlay">
        <div className="tile tile-glass">
          <AnimatedIcon variant={variant} active={active} size={22} />
        </div>
        {(modality || code) && (
          <span className="cover-badge">
            {[modality, code].filter(Boolean).join(" · ")}
          </span>
        )}
      </div>
    </div>
  );
}
