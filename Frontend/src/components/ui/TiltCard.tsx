import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "../../lib/utils";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  glare?: boolean;
}

/**
 * A perspective-tilting card that tracks the cursor.
 * Uses only motion values (no React state) so it never triggers
 * parent re-renders while the pointer moves.
 */
export function TiltCard({ children, className, glare = true }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const springConfig = { stiffness: 150, damping: 18, mass: 0.6 };
  const sx = useSpring(x, springConfig);
  const sy = useSpring(y, springConfig);

  const rotateX = useTransform(sy, [0, 1], [5, -5]);
  const rotateY = useTransform(sx, [0, 1], [-5, 5]);
  const glareX = useTransform(sx, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(sy, [0, 1], ["0%", "100%"]);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  }

  function handleLeave() {
    x.set(0.5);
    y.set(0.5);
  }

  return (
    <div className="perspective-container">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX, rotateY }}
        className={cn(
          "group preserve-3d relative rounded-3xl border border-zinc-200 bg-white",
          "shadow-[0_1px_2px_rgba(24,24,27,0.04),0_12px_30px_-12px_rgba(24,24,27,0.10)]",
          "transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(24,24,27,0.04),0_24px_48px_-16px_rgba(24,24,27,0.16)]",
          className
        )}
      >
        {glare && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: useTransform(
                [glareX, glareY],
                ([gx, gy]) =>
                  `radial-gradient(500px circle at ${gx} ${gy}, rgba(99,102,241,0.07), transparent 60%)`
              ),
            }}
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}