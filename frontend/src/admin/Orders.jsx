import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HiMagnifyingGlass, HiXMark, HiOutlineTruck, HiOutlineShoppingBag, HiOutlineSparkles } from "react-icons/hi2";
import { EmptyState, Img } from "../components/ui";
import { prettyDate, rs, timeAgo, formatPhone, cls, PAYMENT_LABELS } from "../lib/format";
import { useDebounced } from "../hooks";
import { ErrorNote, PageHeader, Pagination, PaymentBadge, SkeletonRows, StatusBadge, useAdminData } from "./shared";

const TABS = [
  ["all", "All"],
  ["active", "Active"],
  ["Received", "New"],
  ["Confirmed", "Confirmed"],
  ["Baking", "Baking"],
  ["Ready", "Ready"],
  ["Out for delivery", "On the way"],
  ["Delivered", "Delivered"],
  ["Cancelled", "Cancelled"],
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "all";
  const payment = params.get("payment") || "";
  const date = params.get("date") || "";
  const sort = params.get("sort") || "";
  const page = Number(params.get("page")) || 1;
  const [q, setQ] = useState(params.get("q") || "");
  const debouncedQ = useDebounced(q, 350);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get("q") || "") !== debouncedQ) update({ q: debouncedQ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const query = { status: status === "all" ? undefined : status, payment: payment || undefined, date: date || undefined, q: params.get("q") || undefined, page, sort: sort || undefined };
  const { data, error, loading, reload } = useAdminData("/admin/orders", query);

  return (
    <>
      <PageHeader eyebrow="Orders" title={payment === "proof_submitted" ? "Payments to verify" : date ? `Due ${prettyDate(date)}` : "All orders"}>
        <button onClick={() => update({ payment: payment ? "" : "proof_submitted" })} className={cls("chip", payment && "chip-active")}>
          Payment proofs
        </button>
        <input type="date" value={date} onChange={(e) => update({ date: e.target.value, sort: e.target.value ? "date" : "" })} className="input w-auto py-2 text-xs" aria-label="Delivery date" />
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {TABS.map(([value, label]) => (
            <button key={value} onClick={() => update({ status: value === "all" ? "" : value })} className={cls("chip shrink-0", status === value && "chip-active")}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <HiMagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cocoa-300" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., name or phone" className="input py-2.5 pl-10 pr-9" aria-label="Search orders" />
          {q && (
            <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-cocoa-400 hover:text-cocoa-700" aria-label="Clear search">
              <HiXMark />
            </button>
          )}
        </div>
      </div>

      {(date || payment) && (
        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          {date && (
            <button onClick={() => update({ date: "", sort: "" })} className="chip">
              Delivery {prettyDate(date)} <HiXMark />
            </button>
          )}
          {payment && (
            <button onClick={() => update({ payment: "" })} className="chip">
              Proof submitted <HiXMark />
            </button>
          )}
        </div>
      )}

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <SkeletonRows rows={6} className="h-20" />}

      {data && data.orders.length === 0 && (
        <div className="card">
          <EmptyState title="No orders here">Try a different filter, or clear the search.</EmptyState>
        </div>
      )}

      {data && data.orders.length > 0 && (
        <div className={cls("transition-opacity", loading && "opacity-60")}>
          <div className="hidden overflow-hidden rounded-3xl border border-cocoa-800/[.06] bg-white/80 shadow-soft md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cocoa-800/[.06] text-[11px] uppercase tracking-[.14em] text-cocoa-400">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Order</th>
                  <th className="px-3 py-3.5 font-medium">Customer</th>
                  <th className="px-3 py-3.5 font-medium">Delivery</th>
                  <th className="px-3 py-3.5 font-medium">Status</th>
                  <th className="px-3 py-3.5 font-medium">Payment</th>
                  <th className="px-5 py-3.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cocoa-800/[.05]">
                {data.orders.map((o) => (
                  <tr key={o._id} className="group transition-colors hover:bg-blush-50/60">
                    <td className="px-5 py-3.5">
                      <Link to={`/admin/orders/${o._id}`} className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-blush-100">{o.items[0]?.image && <Img src={o.items[0].image} alt="" className="h-full w-full object-cover" />}</div>
                        <div className="min-w-0">
                          <p className="font-medium text-cocoa-800 group-hover:text-rose-600">{o.orderNumber}</p>
                          <p className="max-w-[220px] truncate text-xs text-cocoa-400">
                            {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="text-cocoa-800">{o.customer.name}</p>
                      <p className="text-xs text-cocoa-400">{formatPhone(o.customer.phone)}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="flex items-center gap-1.5 text-cocoa-800">
                        {o.fulfilment.method === "pickup" ? <HiOutlineShoppingBag className="text-cocoa-400" /> : <HiOutlineTruck className="text-cocoa-400" />}
                        {prettyDate(o.fulfilment.date)}
                      </p>
                      <p className="text-xs text-cocoa-400">{o.fulfilment.slot?.label}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusBadge status={o.status} />
                      {o.items.some((i) => i.kind === "custom") && (
                        <span className="ml-1.5 inline-flex items-center text-rose-500" title="Custom design">
                          <HiOutlineSparkles />
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <PaymentBadge status={o.payment.status} />
                      <p className="mt-1 text-[11px] text-cocoa-400">{PAYMENT_LABELS[o.payment.method]}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <p className="font-medium tabular-nums text-cocoa-800">{rs(o.pricing.total)}</p>
                      <p className="text-[11px] text-cocoa-400">{timeAgo(o.createdAt)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.orders.map((o) => (
              <li key={o._id}>
                <Link to={`/admin/orders/${o._id}`} className="card flex gap-3 p-4">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-blush-100">{o.items[0]?.image && <Img src={o.items[0].image} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-cocoa-800">{o.customer.name}</p>
                        <p className="text-[11px] text-cocoa-400">{o.orderNumber}</p>
                      </div>
                      <p className="text-sm font-medium tabular-nums">{rs(o.pricing.total)}</p>
                    </div>
                    <p className="mt-1 truncate text-xs text-cocoa-500">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={o.status} />
                      <PaymentBadge status={o.payment.status} />
                      <span className="text-[11px] text-cocoa-400">
                        {prettyDate(o.fulfilment.date)} · {o.fulfilment.slot?.label}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-center text-xs text-cocoa-400">
            {data.total} order{data.total === 1 ? "" : "s"}
          </p>
          <Pagination page={data.page} pages={data.pages} onPage={(p) => update({ page: String(p) })} />
        </div>
      )}
    </>
  );
}
