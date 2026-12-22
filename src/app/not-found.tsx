import Link from "next/link";
import Logo from "@/components/shared/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-5 text-center">
      <Logo />
      <b className="text-grad text-[96px] leading-none font-extrabold">404</b>
      <h1 className="text-2xl font-bold">This page left the party</h1>
      <p className="max-w-sm text-muted-foreground">The event may have been removed, or the link is wrong.</p>
      <Link href="/" className="btn btn-primary">Explore events</Link>
    </div>
  );
}
