"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { loadStripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { Clock, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import EventArt from "@/components/shared/EventArt";
import { checkPromo } from "@/lib/actions/event.actions";
import { startCheckout } from "@/lib/actions/order.actions";
import { formatMoney } from "@/lib/utils";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "");

type Props = {
  event: { id: string; title: string; imageUrl: string; category?: string; when: string; place: string };
  tier: { id: string; name: string; price: number };
  qty: number;
};

const HOLD = 30 * 60;

const CheckoutView = ({ event, tier, qty }: Props) => {
  const router = useRouter();
  const [promo, setPromo] = useState<{ code: string; percentOff: number } | null>(null);
  const [code, setCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [secondsLeft, setSecondsLeft] = useState(HOLD);

  const subtotal = tier.price * qty;
  const off = promo ? Math.round(subtotal * promo.percentOff) / 100 : 0;
  const total = subtotal - off;

  const createSession = useCallback(
    async (promoCode?: string) => {
      setSecret(null);
      setError("");
      const res = await startCheckout({ eventId: event.id, tierId: tier.id, quantity: qty, promoCode });
      if (!res.success) return setError(res.message);
      // 100% off codes don't need a payment
      if (res.data.orderId) return router.replace(`/checkout/return?order=${res.data.orderId}`);
      setSecret(res.data.clientSecret || null);
      setSecondsLeft(HOLD);
    },
    [event.id, tier.id, qty, router]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    createSession();
  }, [createSession]);

  // tickets are held while the Stripe session is open
  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  const handlePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    startTransition(async () => {
      const res = await checkPromo(event.id, code);
      if (!res.success) return setPromoError(res.message);
      setPromoError("");
      setPromo(res.data);
      toast.success(`${res.data.code} applied`);
      await createSession(res.data.code);
    });
  };

  const handleRemovePromo = () => {
    setPromo(null);
    setCode("");
    startTransition(() => createSession());
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <>
      <div className="mb-6 flex gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm leading-relaxed">
        <Info className="mt-0.5 size-[18px] shrink-0 text-warning" />
        <div>
          <b>Test mode.</b> No real money moves. Pay with <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[13px]">4242 4242 4242 4242</code>, any future date and any CVC. Use <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[13px]">4000 0000 0000 0002</code> to see a declined card.
        </div>
      </div>

      <div className="checkout_main grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Summary */}
        <motion.section initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="surface flex flex-col gap-5 p-6 lg:sticky lg:top-24">
          <div className="flex gap-4">
            <EventArt title={event.title} imageUrl={event.imageUrl} category={event.category} seed={event.id} glyph="none" className="size-20 shrink-0 rounded-xl" sizes="80px" />
            <div className="min-w-0">
              <span className="text-xs font-bold tracking-wide text-primary uppercase">{event.when}</span>
              <h2 className="mt-1 text-lg leading-snug font-bold">{event.title}</h2>
              <p className="truncate text-sm text-muted-foreground">{event.place}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-border pt-4 text-[15px]">
            <div className="flex justify-between">
              <span>
                {tier.name} × {qty}
              </span>
              <b>{formatMoney(subtotal)}</b>
            </div>
            <AnimatePresence>
              {promo && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex justify-between text-success">
                  <span>
                    Promo {promo.code} (−{promo.percentOff}%)
                  </span>
                  <b>−{formatMoney(off)}</b>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex justify-between text-muted-foreground">
              <span>Booking fee</span>
              <b>$0.00</b>
            </div>
            <div className="flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-semibold">Total</span>
              <motion.b key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="text-2xl tabular-nums">
                {formatMoney(total)}
              </motion.b>
            </div>
          </div>

          {promo ? (
            <div className="flex items-center justify-between rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">
              {promo.code} applied. You save {formatMoney(off)}.
              <button type="button" onClick={handleRemovePromo} disabled={pending} className="text-foreground underline">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handlePromo} className="flex flex-col gap-1.5">
              <div className="flex gap-2">
                <label htmlFor="promo" className="sr-only">Promo code</label>
                <input id="promo" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Promo code" autoComplete="off" aria-invalid={!!promoError} className="field-input h-11 uppercase" />
                <button className="btn btn-ghost h-11" disabled={pending || !code.trim()}>
                  {pending ? <Loader2 className="animate-spin" /> : "Apply"}
                </button>
              </div>
              {promoError && <p className="field-error">{promoError}</p>}
            </form>
          )}

          <div className="flex items-center gap-2.5 rounded-xl bg-secondary px-4 py-3 text-sm">
            <Clock className="size-4 shrink-0 text-primary" />
            {secondsLeft > 0 ? (
              <span>
                We&apos;re holding your tickets for <b className="tabular-nums">{mm}:{ss}</b>
              </span>
            ) : (
              <span>
                Time&apos;s up.{" "}
                <button type="button" className="font-semibold text-primary underline" onClick={() => createSession(promo?.code)}>
                  Start again
                </button>
              </span>
            )}
          </div>
        </motion.section>

        {/* Stripe */}
        <motion.section initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }} className="surface min-h-[520px] overflow-hidden p-2 sm:p-4">
          {error ? (
            <div className="flex h-full min-h-[480px] flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="font-semibold text-destructive">{error}</p>
              <button type="button" className="btn btn-ghost" onClick={() => router.push(`/events/${event.id}`)}>
                Back to the event
              </button>
            </div>
          ) : secret ? (
            <div className="rounded-xl bg-white">
              <EmbeddedCheckoutProvider key={secret} stripe={stripePromise} options={{ clientSecret: secret }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </div>
          ) : (
            <div className="flex min-h-[480px] items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" /> Loading secure checkout…
            </div>
          )}
        </motion.section>
      </div>
    </>
  );
};

export default CheckoutView;
