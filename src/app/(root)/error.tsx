"use client";

import Link from "next/link";

const Error = ({ reset }: { error: Error & { digest?: string }; reset: () => void }) => {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="max-w-sm text-muted-foreground">We could not load this page. Try again, or head back to the events.</p>
      <div className="flex gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          Explore events
        </Link>
      </div>
    </div>
  );
};

export default Error;
