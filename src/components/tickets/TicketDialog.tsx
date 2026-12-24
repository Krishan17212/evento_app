"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ExternalLink, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import TicketQR from "@/components/shared/TicketQR";
import { requestRefund, transferTicket } from "@/lib/actions/order.actions";
import { REFUND_POLICIES } from "@/lib/constants";
import { formatMoney } from "@/lib/utils";
import type { TicketRow } from "@/components/tickets/TicketList";

type Props = { ticket: TicketRow | null; onClose: () => void };

const TicketDialog = ({ ticket, onClose }: Props) => {
  const [mode, setMode] = useState<"view" | "transfer" | "refund">("view");
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setMode("view");
      setEmail("");
    }, 200);
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    startTransition(async () => {
      const res = await transferTicket(ticket.id, email);
      if (!res.success) return void toast.error(res.message);
      toast.success(`Ticket sent to ${res.data.email}`);
      handleClose();
    });
  };

  const handleRefund = () => {
    if (!ticket) return;
    startTransition(async () => {
      const res = await requestRefund(ticket.id);
      if (!res.success) return void toast.error(res.message);
      toast.success(res.data.amount ? `Refund of ${formatMoney(res.data.amount)} is on its way` : "Your booking was cancelled");
      handleClose();
    });
  };

  return (
    <Dialog open={!!ticket} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto rounded-[22px] p-0 sm:max-w-[420px]">
        {ticket && (
          <>
            <div className="bg-grad px-6 pt-6 pb-5 text-white">
              <span className="text-xs font-bold tracking-wider uppercase opacity-85">{ticket.when}</span>
              <DialogTitle className="mt-1 text-xl leading-snug font-bold text-white">{ticket.event.title}</DialogTitle>
              <DialogDescription className="text-sm text-white/90">{ticket.place}</DialogDescription>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {mode === "view" && (
                <motion.div key="view" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center gap-5 p-6">
                  <div className={ticket.used ? "opacity-40 grayscale" : ""}>
                    <TicketQR code={ticket.ticketCode} size={190} />
                  </div>
                  <div className="text-center">
                    <b className="font-mono text-lg tracking-wider">{ticket.ticketCode}</b>
                    <p className="text-sm text-muted-foreground">
                      {ticket.tierName} × {ticket.quantity} · {ticket.totalAmount ? formatMoney(ticket.totalAmount) : "Free"}
                    </p>
                    {ticket.checkedInAt && <span className="pill pill-ok mt-2">Checked in</span>}
                  </div>

                  {ticket.event.isOnline && ticket.event.meetingUrl && !ticket.past && (
                    <a href={ticket.event.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-primary w-full">
                      <ExternalLink /> Join the event
                    </a>
                  )}

                  <div className="grid w-full grid-cols-3 gap-2">
                    <a href={`/api/events/${ticket.event.id}/ics`} className="btn btn-ghost btn-sm px-2">
                      <CalendarDays /> Calendar
                    </a>
                    <button type="button" className="btn btn-ghost btn-sm px-2" disabled={ticket.past || !!ticket.checkedInAt} onClick={() => setMode("transfer")}>
                      <Send /> Transfer
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm px-2" disabled={ticket.past || !!ticket.checkedInAt} onClick={() => setMode("refund")}>
                      <RotateCcw /> Refund
                    </button>
                  </div>
                </motion.div>
              )}

              {mode === "transfer" && (
                <motion.form key="transfer" onSubmit={handleTransfer} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4 p-6">
                  <div>
                    <h3 className="text-lg font-bold">Send this ticket to a friend</h3>
                    <p className="mt-1 text-sm text-muted-foreground">They need an Evento account. Your QR code stops working and they get a new one.</p>
                  </div>
                  <label className="flex flex-col gap-1.5">
                    <span className="field-label">Their email</span>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend@example.com" className="field-input" autoFocus />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className="btn btn-ghost" onClick={() => setMode("view")}>Back</button>
                    <button className="btn btn-primary" disabled={pending}>{pending ? "Sending…" : "Send ticket"}</button>
                  </div>
                </motion.form>
              )}

              {mode === "refund" && (
                <motion.div key="refund" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4 p-6">
                  <div>
                    <h3 className="text-lg font-bold">{ticket.totalAmount ? "Get a refund?" : "Cancel your booking?"}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {ticket.totalAmount
                        ? `${formatMoney(ticket.totalAmount)} goes back to your card in 5–10 days. Refund policy: ${REFUND_POLICIES[ticket.event.refundPolicy as keyof typeof REFUND_POLICIES].toLowerCase()}.`
                        : "Your spot goes back to the pool so someone else can take it."}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className="btn btn-ghost" onClick={() => setMode("view")}>Keep ticket</button>
                    <button type="button" className="btn btn-danger" disabled={pending} onClick={handleRefund}>
                      {pending ? "Working…" : ticket.totalAmount ? "Refund" : "Cancel booking"}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TicketDialog;
