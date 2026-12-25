import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiMagnifyingGlass, HiPlus, HiOutlineStar, HiStar, HiOutlinePencilSquare, HiOutlineTrash, HiOutlineEye } from "react-icons/hi2";
import api, { errorMessage } from "../lib/api";
import { EmptyState, Img } from "../components/ui";
import { CATEGORY_LABELS, cls, rs } from "../lib/format";
import { useDebounced } from "../hooks";
import { ConfirmDialog, ErrorNote, PageHeader, SkeletonRows, Toggle, useAdminData } from "./shared";

export default function MenuList() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const query = useDebounced(q, 300);
  const { data, setData, error, loading, reload } = useAdminData("/admin/products", { category: category || undefined, q: query || undefined });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const patch = async (product, changes) => {
    setData((d) => ({ ...d, products: d.products.map((p) => (p._id === product._id ? { ...p, ...changes } : p)) }));
    try {
      await api.patch(`/admin/products/${product._id}`, changes);
    } catch (e) {
      toast.error(errorMessage(e));
      reload();
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/products/${toDelete._id}`);
      setData((d) => ({ ...d, products: d.products.filter((p) => p._id !== toDelete._id) }));
      toast.success(`${toDelete.name} deleted`);
      setToDelete(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  const products = data?.products || [];

  return (
    <>
      <PageHeader eyebrow="Menu" title="Cakes & treats">
        <Link to="/admin/menu/new" className="btn-primary btn-sm">
          <HiPlus /> Add item
        </Link>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <button onClick={() => setCategory("")} className={cls("chip shrink-0", !category && "chip-active")}>
            All
          </button>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setCategory(key)} className={cls("chip shrink-0", category === key && "chip-active")}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <HiMagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cocoa-300" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the menu" className="input py-2.5 pl-10" aria-label="Search menu" />
        </div>
      </div>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <SkeletonRows rows={6} className="h-20" />}
      {data && products.length === 0 && (
        <div className="card">
          <EmptyState title="Nothing here yet" action={<Link to="/admin/menu/new" className="btn-primary btn-sm">Add an item</Link>}>
            Add your first cake to this category.
          </EmptyState>
        </div>
      )}

      {products.length > 0 && (
        <ul className={cls("grid gap-3 sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60")}>
          {products.map((p) => (
            <li key={p._id} className={cls("card flex gap-4 p-3 pr-4 transition", !p.isActive && "opacity-60")}>
              <Link to={`/admin/menu/${p._id}`} className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-blush-100">
                {p.images?.[0] && <Img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/admin/menu/${p._id}`} className="min-w-0">
                    <p className="truncate font-display text-lg leading-tight text-cocoa-800 hover:text-rose-600">{p.name}</p>
                    <p className="text-[11px] text-cocoa-400">
                      {CATEGORY_LABELS[p.category]} · from {rs(p.fromPrice)} · {p.soldCount || 0} sold
                    </p>
                  </Link>
                  <button onClick={() => patch(p, { featured: !p.featured })} className="shrink-0 p-1 text-gold-500" aria-label={p.featured ? "Remove from featured" : "Feature on home page"} title="Featured on home page">
                    {p.featured ? <HiStar className="h-5 w-5" /> : <HiOutlineStar className="h-5 w-5 text-cocoa-300" />}
                  </button>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <Toggle checked={p.isActive} onChange={(v) => patch(p, { isActive: v })} label={p.isActive ? "On menu" : "Hidden"} />
                  <div className="flex items-center gap-0.5">
                    <a href={`/cakes/${p.slug}`} target="_blank" rel="noreferrer" className="rounded-full p-2 text-cocoa-400 hover:bg-blush-100 hover:text-cocoa-700" aria-label="View in store">
                      <HiOutlineEye />
                    </a>
                    <Link to={`/admin/menu/${p._id}`} className="rounded-full p-2 text-cocoa-400 hover:bg-blush-100 hover:text-cocoa-700" aria-label="Edit">
                      <HiOutlinePencilSquare />
                    </Link>
                    <button onClick={() => setToDelete(p)} className="rounded-full p-2 text-cocoa-400 hover:bg-blush-100 hover:text-rose-600" aria-label="Delete">
                      <HiOutlineTrash />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={Boolean(toDelete)} title="Delete this item?" confirmLabel="Delete" busy={deleting} onClose={() => setToDelete(null)} onConfirm={remove}>
        <p>
          <strong>{toDelete?.name}</strong> will be removed from the menu for good. Past orders keep their details. To hide it for a while instead, switch it off.
        </p>
      </ConfirmDialog>
    </>
  );
}
