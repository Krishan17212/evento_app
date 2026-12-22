import Image from "next/image";
import { Briefcase, Code, Leaf, Music, Palette, Ticket, Trophy, Utensils } from "lucide-react";
import { categoryColors, cn } from "@/lib/utils";

const glyphs: Record<string, typeof Ticket> = {
  Tech: Code,
  Music,
  Art: Palette,
  Business: Briefcase,
  Food: Utensils,
  Sports: Trophy,
  Wellness: Leaf,
};

const shapes = [
  <g key="a"><circle cx="340" cy="40" r="130" fill="rgba(255,255,255,.14)" /><circle cx="30" cy="290" r="110" fill="rgba(0,0,0,.14)" /></g>,
  <g key="b"><circle cx="70" cy="60" r="120" fill="rgba(255,255,255,.12)" /><circle cx="360" cy="260" r="140" fill="rgba(0,0,0,.16)" /></g>,
  <g key="c"><rect x="230" y="-40" width="220" height="220" rx="40" transform="rotate(20 340 70)" fill="rgba(255,255,255,.12)" /><circle cx="60" cy="250" r="90" fill="rgba(0,0,0,.14)" /></g>,
];

type Props = {
  title: string;
  imageUrl?: string;
  category?: string;
  seed?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  glyph?: "top" | "bottom" | "none";
};

// Event cover: the uploaded image, or a gradient poster by category
const EventArt = ({ title, imageUrl, category, seed = title, className, sizes = "(max-width: 768px) 100vw, 33vw", priority, glyph = "top" }: Props) => {
  if (imageUrl) {
    return (
      <div className={cn("relative overflow-hidden bg-muted", className)}>
        <Image src={imageUrl} alt={title} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }

  const [a, b] = categoryColors(category);
  const Glyph = glyphs[category || ""] || Ticket;
  const k = [...seed].reduce((s, c) => s + c.charCodeAt(0), 0) % 3;

  return (
    <div
      role="img"
      aria-label={title}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <svg className="absolute inset-0 size-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {shapes[k]}
        <path d="M0 230 Q100 180 200 230 T400 225 V300 H0Z" fill="rgba(255,255,255,.1)" />
      </svg>
      {glyph !== "none" && (
        <span
          className={cn(
            "absolute right-4 grid size-11 place-items-center rounded-[14px] bg-white/20 text-white backdrop-blur-sm",
            glyph === "top" ? "top-4" : "bottom-4"
          )}
        >
          <Glyph className="size-5" strokeWidth={2.2} />
        </span>
      )}
    </div>
  );
};

export default EventArt;
