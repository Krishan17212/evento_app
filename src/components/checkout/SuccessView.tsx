"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CalendarDays, Check, Ticket } from "lucide-react";
import TicketQR from "@/components/shared/TicketQR";
import { formatMoney } from "@/lib/utils";

type Props = {
  order: { code: string; tierName: string; quantity: number; total: number; discount: number; promoCode: string };
  event: { id: string; title: string; when: string; place: string };
};

const colors = ["#1d4ed8", "#7e22ce", "#5b9bff", "#c084fc", "#16a34a", "#f59e0b"];

// Small confetti burst, skipped when reduced motion is on
const Confetti = () => {
  const [pieces, setPieces] = useState<{ x: number; r: number; d: number; c: string; s: number }[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPieces(Array.from({ length: 60 }, (_, i) => ({ x: Math.random() * 100, r: Math.random() * 720 - 360, d: Math.random() * 0.6, c: colors[i % colors.length], s: 6 + Math.random() * 6 })));
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <motion.i
          key={i}
          initial={{ y: -40, x: `${p.x}vw`, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", rotate: p.r, opacity: [1, 1, 0] }}
          transition={{ duration: 2.4 + p.d, delay: p.d, ease: "easeIn" }}
          className="absolute top-0 left-0 block rounded-[2px]"
          style={{ width: p.s, height: p.s * 1.6, background: p.c }}
        />
      ))}
    </div>
  );
};

const SuccessView = ({ order, event }: Props) => {
  return (
    <div className="success_main mx-auto flex max-w-[560px] flex-col items-center text-center">
      <Confetti />
      <motion.span
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}
        className="glow grid size-20 place-items-center rounded-full bg-success text-white"
      >
        <Check className="size-10" strokeWidth={3} />
      </motion.span>
      <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-6 text-[34px] font-extrabold">
        You&apos;re going!
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }} className="mt-2 text-muted-foreground">
        Your ticket for <b className="text-foreground">{event.title}</b> is ready. Show this QR code at the door.
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 30, rotateX: 25 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.3, type: "spring", stiffness: 160, damping: 20 }} className="surface mt-8 w-full overflow-hidden text-left">
        <div className="bg-grad px-6 py-5 text-white">
          <span className="text-xs font-bold tracking-wider uppercase opacity-85">{event.when}</span>
          <h2 className="mt-1 text-xl leading-snug font-bold">{event.title}</h2>
          <p className="text-sm opacity-90">{event.place}</p>
        </div>
        <div className="flex flex-col items-center gap-5 border-t-2 border-dashed border-border p-6 sm:flex-row sm:items-center">
          <TicketQR code={order.code} size={140} />
          <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Ticket</dt>
              <dd className="font-bold">{order.tierName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Quantity</dt>
              <dd className="font-bold">{order.quantity}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Paid</dt>
              <dd className="font-bold">{order.total ? formatMoney(order.total) : "Free"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Code</dt>
              <dd className="font-mono font-bold">{order.code}</dd>
            </div>
            {order.promoCode && (
              <div className="col-span-2 text-success">
                {order.promoCode} saved you {formatMoney(order.discount)}
              </div>
            )}
          </dl>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/tickets" className="btn btn-primary">
          <Ticket /> My tickets
        </Link>
        <a href={`/api/events/${event.id}/ics`} className="btn btn-ghost">
          <CalendarDays /> Add to calendar
        </a>
      </motion.div>
    </div>
  );
};

export default SuccessView;
