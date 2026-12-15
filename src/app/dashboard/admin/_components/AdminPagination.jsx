import Link from "next/link";

function Arrow({ direction }) {
  const isLeft = direction === "left";
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0">
      {isLeft ? (
        <path d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="m7.5 4.5 5.5 5.5-5.5 5.5M12.5 10H3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function AdminPagination({ currentPage, totalPages, basePath, query = "" }) {
  if (totalPages <= 1) return null;
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  const previousParams = new URLSearchParams(params);
  previousParams.set("page", String(currentPage - 1));
  const nextParams = new URLSearchParams(params);
  nextParams.set("page", String(currentPage + 1));

  return (
    <nav aria-label="Profile pages" className="flex items-center justify-center gap-2">
      {currentPage > 1 ? (
        <Link href={`${basePath}?${previousParams}`} aria-label="Previous page" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
          <Arrow direction="left" /><span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm text-slate-300">
          <Arrow direction="left" /><span className="hidden sm:inline">Previous</span>
        </span>
      )}
      <span className="inline-flex h-10 min-w-24 items-center justify-center rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-600">Page {currentPage} of {totalPages}</span>
      {currentPage < totalPages ? (
        <Link href={`${basePath}?${nextParams}`} aria-label="Next page" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
          <span className="hidden sm:inline">Next</span><Arrow direction="right" />
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm text-slate-300">
          <span className="hidden sm:inline">Next</span><Arrow direction="right" />
        </span>
      )}
    </nav>
  );
}
