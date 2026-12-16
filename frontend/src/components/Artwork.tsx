import { GraduationCap } from "lucide-react";
import { motion } from "motion/react";
export function Artwork() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="art"
      aria-hidden
    >
      <div className="orbit" />
      <div className="orbit second" />
      <i />
      <i />
      <i />
      <i>
        <GraduationCap size="56%" strokeWidth={1.4} />
      </i>
      <b />
      <b />
    </motion.div>
  );
}
