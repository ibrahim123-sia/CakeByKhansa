import { useState } from "react";
import { toast } from "sonner";
import { HiOutlineTrash, HiCheckBadge } from "react-icons/hi2";
import api, { errorMessage } from "../lib/api";
import { EmptyState, Img, Stars } from "../components/ui";
import { cls, timeAgo } from "../lib/format";
import { ConfirmDialog, ErrorNote, PageHeader, SkeletonRows, Toggle, useAdminData } from "./shared";

const FILTERS = [
  ["pending", "Awaiting approval"],
  ["approved", "Published"],
  ["", "All"],
];

export default function Reviews() {
  const [status, setStatus] = useState("pending");
  const { data, setData, error, loading, reload } = useAdminData("/admin/reviews", { status: status || undefined });
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const patch = async (review, changes) => {
    const optimistic = { ...review, ...changes, ...(changes.featured ? { approved: true } : {}) };
    setData((list) => list.map((r) => (r._id === review._id ? optimistic : r)));
    try {
      await api.patch(`/admin/reviews/${review._id}`, changes);
      if (changes.approved === true && status === "pending") {
        toast.success("Review published");
        setData((list) => list.filter((r) => r._id !== review._id));
      }
    } catch (e) {
      toast.error(errorMessage(e));
      reload();
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/admin/reviews/${toDelete._id}`);
      setData((list) => list.filter((r) => r._id !== toDelete._id));
      toast.success("Review deleted");
      setToDelete(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const list = data || [];

  return (
    <>
      <PageHeader eyebrow="Kind words" title="Reviews" />
      <div className="mb-6 flex flex-wrap gap-1.5">
        {FILTERS.map(([value, label]) => (
          <button key={label} onClick={() => setStatus(value)} className={cls("chip", status === value && "chip-active")}>
            {label}
          </button>
        ))}
      </div>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <SkeletonRows rows={4} className="h-32" />}
      {data && list.length === 0 && (
        <div className="card">
          <EmptyState title={status === "pending" ? "All caught up" : "No reviews yet"}>{status === "pending" ? "New reviews from customers will wait here for your approval." : "Reviews appear here once customers leave them."}</EmptyState>
        </div>
      )}

      {list.length > 0 && (
        <ul className={cls("grid gap-4 lg:grid-cols-2", loading && "opacity-60")}>
          {list.map((r) => (
            <li key={r._id} className="card flex flex-col p-5">
              <div className="flex items-start gap-3">
                {r.product?.images?.[0] && <Img src={r.product.images[0].url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-cocoa-800">{r.name}</p>
                    {r.verified && <HiCheckBadge className="text-rose-500" title="Verified order" />}
                    {r.sample && <span className="badge bg-cocoa-800/[.06] text-cocoa-500">Sample</span>}
                    {!r.approved && <span className="badge bg-gold-200/70 text-gold-600">Pending</span>}
                  </div>
                  <p className="text-[11px] text-cocoa-400">
                    {r.product?.name || "General"}
                    {r.occasion && ` · ${r.occasion}`} · {timeAgo(r.createdAt)}
                  </p>
                </div>
                <Stars value={r.rating} />
              </div>
              <p className="mt-3 flex-1 font-display text-lg leading-snug text-cocoa-700">“{r.comment}”</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cocoa-800/[.06] pt-4">
                <div className="flex flex-wrap gap-4">
                  <Toggle checked={r.approved} onChange={(v) => patch(r, { approved: v, ...(v ? {} : { featured: false }) })} label="Published" />
                  <Toggle checked={r.featured} onChange={(v) => patch(r, { featured: v })} label="On home page" />
                </div>
                <button onClick={() => setToDelete(r)} className="rounded-full p-2 text-cocoa-400 hover:bg-blush-100 hover:text-rose-600" aria-label="Delete review">
                  <HiOutlineTrash />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={Boolean(toDelete)} title="Delete this review?" confirmLabel="Delete" busy={busy} onClose={() => setToDelete(null)} onConfirm={remove}>
        <p>It will be removed for good and the item's rating will be recalculated.</p>
      </ConfirmDialog>
    </>
  );
}
