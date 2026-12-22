"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, Plus, X } from "lucide-react";
import { navLinks } from "@/components/layout/NavLinks";
import { cn } from "@/lib/utils";

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);

  // close the menu after navigating
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <button type="button" className="icon-btn md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-0 top-full overflow-hidden border-b border-border bg-background md:hidden"
          >
            <div className="wrap flex flex-col gap-1 py-3">
              {[...navLinks, { name: "Create event", link: "/events/create", match: (p: string) => p === "/events/create" }].map((item, index) => (
                <motion.div key={item.link} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04 }}>
                  <Link
                    href={item.link}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-4 py-3 font-semibold",
                      item.match(pathname) ? "bg-primary/12 text-primary" : "text-muted-foreground"
                    )}
                  >
                    {item.link === "/events/create" && <Plus className="size-4" />}
                    {item.name}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
};

export default MobileNav;
