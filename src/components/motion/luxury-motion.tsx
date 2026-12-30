"use client";

import * as React from "react";
import {
  domAnimation,
  LazyMotion,
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useSpring,
  type HTMLMotionProps,
  type Transition,
} from "framer-motion";

export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

export const LUXURY_SPRINGS = {
  snappy: { type: "spring", stiffness: 480, damping: 34, mass: 0.8 } as Transition,
  fluid: { type: "spring", stiffness: 320, damping: 32, mass: 1 } as Transition,
  gentle: { type: "spring", stiffness: 220, damping: 28, mass: 1 } as Transition,
  slider: { type: "spring", stiffness: 400, damping: 34, mass: 0.9 } as Transition,
} as const;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export function ScrollProgressBar() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-[100] h-[2px] origin-left bg-[var(--cyan)]/90"
    />
  );
}

interface RevealProps extends Omit<HTMLMotionProps<"div">, "initial" | "whileInView" | "viewport"> {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
}

export function Reveal({
  children,
  delay = 0,
  y = 18,
  duration = 0.65,
  className,
  ...rest
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration, delay, ease: LUXURY_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps extends Omit<HTMLMotionProps<"div">, "initial" | "whileInView" | "viewport" | "variants"> {
  children: React.ReactNode;
  stagger?: number;
  delayChildren?: number;
}

export function StaggerGroup({
  children,
  stagger = 0.08,
  delayChildren = 0.04,
  className,
  ...rest
}: StaggerGroupProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  ...rest
}: Omit<HTMLMotionProps<"div">, "variants">) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: LUXURY_EASE },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function PageFade({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
