import { BarChart3, QrCode, Ticket } from "lucide-react";
import Logo from "@/components/shared/Logo";
import ThemeToggle from "@/components/shared/ThemeToggle";
import { FadeUp } from "@/components/shared/Motion";

const points = [
  { icon: Ticket, text: "Book in seconds, pay with Stripe" },
  { icon: QrCode, text: "QR tickets that live on your phone" },
  { icon: BarChart3, text: "Host events and watch sales come in live" },
];

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="auth_main grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Poster side */}
      <aside className="bg-grad relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div aria-hidden="true" className="absolute -top-40 -right-40 size-[520px] rounded-full bg-white/10" />
        <div aria-hidden="true" className="absolute -bottom-52 -left-32 size-[460px] rounded-full bg-black/15" />
        <Logo light className="relative text-white" />
        <div className="relative max-w-md">
          <h1 className="text-[44px] leading-[1.08] font-extrabold">Your next night out starts here.</h1>
          <ul className="mt-8 flex flex-col gap-4">
            {points.map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-[15px] font-semibold">
                <span className="grid size-10 place-items-center rounded-xl bg-white/18"><item.icon className="size-[18px]" /></span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>
        <span className="relative text-sm opacity-80">© 2026 Evento</span>
      </aside>

      {/* Form side */}
      <div className="relative flex flex-col items-center justify-center gap-6 px-5 py-12">
        <div className="absolute top-5 right-5 left-5 flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <ThemeToggle />
        </div>
        <FadeUp className="flex w-full justify-center">{children}</FadeUp>
      </div>
    </div>
  );
};

export default AuthLayout;
