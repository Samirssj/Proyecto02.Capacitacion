import { useRef } from "react";
import { GraduationCap } from "lucide-react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

const LAYER_FLOAT = [
  { y: [0, -5, 0], duration: 6.4, delay: 0 },
  { y: [0, -8, 0], duration: 7.2, delay: 0.35 },
  { y: [0, -10, 0], duration: 8.0, delay: 0.7 },
  { y: [0, -13, 0], duration: 8.8, delay: 1.05 },
];

export function Artwork() {
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.6 });
  const springY = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.6 });

  const tiltX = useTransform(springY, [-1, 1], [7, -7]);
  const tiltY = useTransform(springX, [-1, 1], [-8, 8]);

  const layer1X = useTransform(springX, [-1, 1], [-4, 4]);
  const layer1Y = useTransform(springY, [-1, 1], [-3, 3]);
  const layer2X = useTransform(springX, [-1, 1], [-7, 7]);
  const layer2Y = useTransform(springY, [-1, 1], [-5, 5]);
  const layer3X = useTransform(springX, [-1, 1], [-11, 11]);
  const layer3Y = useTransform(springY, [-1, 1], [-8, 8]);
  const layer4X = useTransform(springX, [-1, 1], [-15, 15]);
  const layer4Y = useTransform(springY, [-1, 1], [-11, 11]);
  const capX = useTransform(springX, [-1, 1], [-19, 19]);
  const capY = useTransform(springY, [-1, 1], [-14, 14]);
  const shadowX = useTransform(springX, [-1, 1], [10, -10]);
  const shadowY = useTransform(springY, [-1, 1], [6, -6]);
  const particleAX = useTransform(springX, [-1, 1], [14, -14]);
  const particleAY = useTransform(springY, [-1, 1], [10, -10]);
  const particleBX = useTransform(springX, [-1, 1], [-12, 12]);
  const particleBY = useTransform(springY, [-1, 1], [12, -12]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduced || e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    rawX.set(Math.max(-1, Math.min(1, nx)));
    rawY.set(Math.max(-1, Math.min(1, ny)));
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  const plateOffsets = [
    { x: layer1X, y: layer1Y },
    { x: layer2X, y: layer2Y },
    { x: layer3X, y: layer3Y },
    { x: layer4X, y: layer4Y },
  ];

  return (
    <motion.div
      ref={stageRef}
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="art"
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div
        className="art-stage"
        style={
          reduced
            ? undefined
            : {
                rotateX: tiltX,
                rotateY: tiltY,
              }
        }
      >
        {/* Sombra base reactiva al flotado de las capas */}
        <motion.div
          className="art-shadow"
          style={reduced ? undefined : { x: shadowX, y: shadowY }}
          animate={
            reduced
              ? undefined
              : {
                  scale: [1, 0.91, 1],
                  opacity: [0.55, 0.34, 0.55],
                }
          }
          transition={{
            duration: 8.0,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Órbitas monocromáticas animadas */}
        <motion.div
          className="orbit"
          animate={reduced ? undefined : { rotate: [-22, -16, -22] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="orbit-dot" />
        </motion.div>
        <motion.div
          className="orbit second"
          animate={reduced ? undefined : { rotate: [22, 28, 22] }}
          transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="orbit-dot orbit-dot-alt" />
        </motion.div>

        {/* 4 capas de cristal isométricas con flotado independiente y parallax */}
        {LAYER_FLOAT.map((cfg, idx) => (
          <motion.div
            key={idx}
            className={`art-layer art-layer-${idx + 1}`}
            style={
              reduced
                ? undefined
                : { x: plateOffsets[idx].x, y: plateOffsets[idx].y }
            }
          >
            <motion.div
              className="art-layer-float"
              animate={reduced ? undefined : { y: cfg.y }}
              transition={{
                duration: cfg.duration,
                delay: cfg.delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <i>
                {idx === 3 && <span className="art-sheen" />}
                {idx === 3 && (
                  <motion.span
                    className="art-cap"
                    style={reduced ? undefined : { x: capX, y: capY }}
                    animate={
                      reduced
                        ? undefined
                        : {
                            y: [0, -4, 0],
                            rotate: [0, 1.8, -1.2, 0],
                          }
                    }
                    transition={{
                      duration: 6.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    <GraduationCap size="56%" strokeWidth={1.45} />
                  </motion.span>
                )}
              </i>
            </motion.div>
          </motion.div>
        ))}

        {/* Partículas monocromáticas sutiles */}
        <motion.b
          className="art-particle art-particle-1"
          style={reduced ? undefined : { x: particleAX, y: particleAY }}
          animate={
            reduced
              ? undefined
              : { y: [0, -9, 0], opacity: [0.7, 1, 0.7] }
          }
          transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.b
          className="art-particle art-particle-2"
          style={reduced ? undefined : { x: particleBX, y: particleBY }}
          animate={
            reduced
              ? undefined
              : { y: [0, 8, 0], opacity: [0.55, 0.9, 0.55] }
          }
          transition={{
            duration: 7.5,
            delay: 0.9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.b
          className="art-particle art-particle-3"
          animate={
            reduced
              ? undefined
              : { y: [0, -6, 0], opacity: [0.45, 0.85, 0.45] }
          }
          transition={{
            duration: 5.8,
            delay: 1.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.b
          className="art-particle art-particle-4"
          animate={
            reduced
              ? undefined
              : { y: [0, 7, 0], opacity: [0.4, 0.8, 0.4] }
          }
          transition={{
            duration: 8.4,
            delay: 0.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </motion.div>
    </motion.div>
  );
}
