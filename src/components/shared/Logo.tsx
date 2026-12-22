import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const Logo = ({ className, light }: { className?: string; light?: boolean }) => {
  return (
    <Link href="/" aria-label="Evento home" className={cn("flex items-center gap-2.5 text-xl font-extrabold", className)}>
      <span
        className={cn(
          "grid size-9 place-items-center rounded-[11px]",
          light ? "bg-white text-[#0b1530]" : "glow bg-primary text-primary-foreground"
        )}
      >
        <CalendarCheck className="size-[18px]" strokeWidth={2.4} />
      </span>
      Evento
    </Link>
  );
};

export default Logo;
