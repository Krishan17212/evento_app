"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Scanner, type IDetectedBarcode } from "@yudiel/react-qr-scanner";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Search, XCircle } from "lucide-react";
import { checkInTicket, type ScanResult } from "@/lib/actions/order.actions";
import { cn, fullName } from "@/lib/utils";

type Attendee = { id: string; ticketCode: string; tierName: string; quantity: number; checkedInAt: Date | null; buyer: { firstName: string; lastName: string; email: string } };

const styles = {
  ok: { icon: CheckCircle2, cls: "bg-success text-white" },
  dup: { icon: AlertTriangle, cls: "bg-warning text-white" },
  bad: { icon: XCircle, cls: "bg-destructive text-white" },
};

const CheckIn = ({ eventId, attendees }: { eventId: string; attendees: Attendee[] }) => {
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [filter, setFilter] = useState("");
  const [pending, startTransition] = useTransition();

  const handleCheck = (value: string) => {
    if (!value.trim() || pending) return;
    startTransition(async () => {
      const res = await checkInTicket(eventId, value);
      setResult(res.success ? res.data : { kind: "bad", message: res.message });
      setCode("");
    });
  };

  const handleScan = (codes: IDetectedBarcode[]) => {
    if (codes[0]?.rawValue) handleCheck(codes[0].rawValue);
  };

  const checked = attendees.filter((a) => a.checkedInAt).reduce((s, a) => s + a.quantity, 0);
  const total = attendees.reduce((s, a) => s + a.quantity, 0);
  const shown = attendees.filter((a) => `${fullName(a.buyer)} ${a.buyer.email} ${a.ticketCode}`.toLowerCase().includes(filter.toLowerCase()));
  const Icon = result ? styles[result.kind].icon : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        {/* Scanner */}
        <div className="surface overflow-hidden p-4">
          <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-2xl bg-[#060b1e]">
            {camera ? (
              <Scanner onScan={handleScan} onError={() => setCamera(false)} paused={pending} sound={false} allowMultiple scanDelay={1500} styles={{ container: { width: "100%", height: "100%" } }} />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-white/85">
                <Camera className="size-10" />
                <p className="text-sm">Point your camera at a ticket QR code</p>
              </div>
            )}
            <i aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-3xl border-[3px] border-white/70" />
          </div>
          <button type="button" className={cn("btn mt-4 w-full", camera ? "btn-ghost" : "btn-primary")} onClick={() => setCamera(!camera)}>
            {camera ? <><CameraOff /> Stop camera</> : <><Camera /> Start camera</>}
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleCheck(code); }} className="surface flex gap-2 p-4">
          <label htmlFor="code" className="sr-only">Ticket code</label>
          <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Or type a code, like EVT-7KQ2M9" className="field-input font-mono uppercase" autoComplete="off" />
          <button className="btn btn-primary h-12 shrink-0" disabled={pending || !code.trim()}>Check in</button>
        </form>

        <AnimatePresence mode="wait">
          {result && Icon && (
            <motion.div key={`${result.kind}-${result.ticket}-${result.message}`} initial={{ opacity: 0, scale: 0.92, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 26 }} role="status" className={cn("flex items-center gap-4 rounded-[18px] p-5", styles[result.kind].cls)}>
              <Icon className="size-10 shrink-0" />
              <div>
                <b className="block text-lg">{result.message}</b>
                {result.name && <span className="text-sm opacity-95">{result.name} · {result.ticket}</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Guest list */}
      <div className="surface flex flex-col p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Guest list</h2>
          <span className="text-sm font-semibold text-muted-foreground">{checked} / {total} in</span>
        </div>
        <div role="progressbar" aria-label="Guests checked in" aria-valuemin={0} aria-valuemax={total} aria-valuenow={checked} className="mb-4 h-2 overflow-hidden rounded-full bg-secondary">
          <motion.i animate={{ width: `${total ? (checked / total) * 100 : 0}%` }} className="block h-full rounded-full bg-success" />
        </div>
        <label className="relative mb-2">
          <span className="sr-only">Search guests</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search guests" aria-label="Search guests" className="field-input h-11 pl-10" />
        </label>
        {shown.length ? (
          <ul className="flex max-h-[520px] flex-col divide-y divide-border overflow-y-auto">
            {shown.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <b className="block truncate text-sm">{fullName(a.buyer)}</b>
                  <span className="font-mono text-xs text-muted-foreground">{a.ticketCode} · {a.tierName} × {a.quantity}</span>
                </div>
                {a.checkedInAt ? (
                  <span className="pill pill-ok">In</span>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => handleCheck(a.ticketCode)}>Check in</button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">{attendees.length ? "No guests match." : "No tickets sold yet."}</p>
        )}
      </div>
    </div>
  );
};

export default CheckIn;
