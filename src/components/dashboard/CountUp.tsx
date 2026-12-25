"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";

type Props = { value: number; format?: "money" | "number" | "percent" };

const show = (n: number, format: Props["format"]) => {
  if (format === "money") return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (format === "percent") return `${n.toFixed(1)}%`;
  return Math.round(n).toLocaleString("en-US");
};

const CountUp = ({ value, format = "number" }: Props) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(0, value, {
      duration: 1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = show(n, format);
      },
    });
    return () => controls.stop();
  }, [inView, value, format]);

  return <span ref={ref}>{show(value, format)}</span>;
};

export default CountUp;
