"use client";

import { motion, type HTMLMotionProps } from "motion/react";

export const FadeUp = ({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    {...props}
  />
);

export const InView = ({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    {...props}
  />
);

export const Stagger = ({ gap = 0.06, ...props }: HTMLMotionProps<"div"> & { gap?: number }) => (
  <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: gap } } }} {...props} />
);

export const StaggerItem = (props: HTMLMotionProps<"div">) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 20, scale: 0.98 },
      show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
    }}
    {...props}
  />
);
