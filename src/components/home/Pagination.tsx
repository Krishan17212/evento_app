"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formUrlQuery } from "@/lib/utils";

const Pagination = ({ page, totalPages }: { page: number; totalPages: number }) => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const handleGo = (next: number) => {
    router.push(`${pathname}${formUrlQuery(params.toString(), { page: next > 1 ? String(next) : null })}#events`);
  };

  return (
    <nav aria-label="Pagination" className="mt-9 flex items-center justify-center gap-4">
      <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => handleGo(page - 1)}>
        Previous
      </button>
      <span aria-live="polite" className="text-sm font-semibold text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      <button type="button" className="btn btn-ghost" disabled={page >= totalPages} onClick={() => handleGo(page + 1)}>
        Next
      </button>
    </nav>
  );
};

export default Pagination;
