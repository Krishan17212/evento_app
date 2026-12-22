import Link from "next/link";
import { BarChart3, DollarSign, Plus, QrCode, Ticket } from "lucide-react";
import { InView } from "@/components/shared/Motion";

const features = [
  { icon: DollarSign, title: "Stripe payments", text: "Secure card checkout, money straight to your Stripe account" },
  { icon: QrCode, title: "QR check-in", text: "Scan tickets at the door from any phone" },
  { icon: BarChart3, title: "Live dashboard", text: "Sales, views and revenue as they happen" },
  { icon: Ticket, title: "Tiers and promo codes", text: "Early bird, VIP and discount codes" },
];

const HostBand = () => {
  return (
    <section className="host_band py-14">
      <div className="wrap">
        <InView className="surface relative grid items-center gap-10 overflow-hidden p-7 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-[300px] -left-[200px] size-[500px] bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_65%)]" />
          <div className="relative">
            <span className="pill pill-info">For organizers</span>
            <h2 className="mt-3 mb-3 text-[32px] leading-tight font-extrabold">Host your next event on Evento</h2>
            <p className="mb-6 leading-relaxed text-muted-foreground">
              Sell tickets with Stripe, check people in with QR codes and watch your sales come in live. Free to start.
            </p>
            <Link href="/events/create" className="btn btn-primary">
              <Plus /> Create an event
            </Link>
          </div>
          <div className="relative grid gap-3.5 sm:grid-cols-2">
            {features.map((item, index) => (
              <InView key={item.title} delay={index * 0.07} className="rounded-[14px] bg-secondary p-[18px]">
                <span className="mb-3 grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <item.icon className="size-[18px]" />
                </span>
                <b className="mb-1 block text-[15px]">{item.title}</b>
                <span className="text-[13px] leading-normal text-muted-foreground">{item.text}</span>
              </InView>
            ))}
          </div>
        </InView>
      </div>
    </section>
  );
};

export default HostBand;
