"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export const navLinks = [
  { name: "Explore", link: "/", match: (p: string) => p === "/" || (p.startsWith("/events/") && !p.endsWith("/edit") && p !== "/events/create") },
  { name: "My tickets", link: "/tickets", match: (p: string) => p.startsWith("/tickets") || p.startsWith("/checkout") },
  { name: "Dashboard", link: "/dashboard", match: (p: string) => p.startsWith("/dashboard") || p === "/events/create" || p.endsWith("/edit") },
];

// The pill is measured inside the nav (not a shared layoutId), so page scroll
// on navigation can't make it fly in from somewhere else on the screen
const NavLinks = () => {
  const pathname = usePathname();
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const activeIndex = navLinks.findIndex((item) => item.match(pathname));

  useLayoutEffect(() => {
    const el = linkRefs.current[activeIndex];
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [activeIndex]);

  return (
    <nav aria-label="Main" className="relative isolate hidden items-center gap-1 overflow-hidden rounded-full md:flex">
      {pill && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ x: pill.left, width: pill.width }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="glow absolute top-0 left-0 -z-10 h-full rounded-full bg-primary"
        />
      )}
      {navLinks.map((item, index) => {
        const active = index === activeIndex;
        return (
          <Link
            key={item.link}
            ref={(el) => {
              linkRefs.current[index] = el;
            }}
            href={item.link}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2.5 text-[14.5px] font-semibold transition-colors",
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
};

export default NavLinks;
