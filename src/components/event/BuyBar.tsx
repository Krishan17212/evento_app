"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

// Phone only: a bottom bar that hides once the ticket box is on screen
const BuyBar = ({ label, price }: { label: string; price: string }) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const box = document.getElementById("ticket-box");
    if (!box) return;
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { rootMargin: "0px 0px -20% 0px" });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 90 }}
          animate={{ y: 0 }}
          exit={{ y: 90 }}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-[18px] py-3 backdrop-blur-md lg:hidden"
        >
          <div>
            <small className="block text-xs text-muted-foreground">{label}</small>
            <b className="text-lg">{price}</b>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => document.getElementById("ticket-box")?.scrollIntoView({ behavior: "smooth", block: "center" })}>
            Get tickets
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BuyBar;
