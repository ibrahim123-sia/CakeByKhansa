import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiChevronLeft, HiChevronRight, HiOutlineNoSymbol, HiOutlineTruck, HiOutlineShoppingBag } from "react-icons/hi2";
import api, { errorMessage } from "../lib/api";
import { Img, Modal, Spinner } from "../components/ui";
import { cls, longDate, prettyDate, rs } from "../lib/format";
import { addDaysStr, ErrorNote, PageHeader, PaymentBadge, StatusBadge, todayPk, useAdminData } from "./shared";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const start = addDaysStr(first.toISOString().slice(0, 10), -offset);
  return Array.from({ length: 42 }, (_, i) => addDaysStr(start, i));
}

export default function Schedule() {
  const today = todayPk();
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState(null);
  const [toggling, setToggling] = useState(false);

  const days = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor]);
  const { data, error, loading, reload, setData } = useAdminData("/admin/schedule", { from: days[0], to: days[41] });

  const byDate = useMemo(() => {
    const map = {};
    (data?.orders || []).forEach((o) => (map[o.fulfilment.date] ||= []).push(o));
    return map;
  }, [data]);

  const monthLabel = new Date(Date.UTC(cursor.y, cursor.m, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const shift = (n) => setCursor(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  const capacity = data?.capacity || 1;
  const blocked = new Set(data?.blockedDates || []);
  const upcoming = days.filter((d) => d >= today && byDate[d]?.length);

  const toggleBlocked = async (date) => {
    setToggling(true);
    try {
      const { data: settings } = await api.get("/admin/settings");
      const list = new Set(settings.ordering.blockedDates || []);
      list.has(date) ? list.delete(date) : list.add(date);
      const ordering = { ...settings.ordering, blockedDates: [...list].sort() };
      await api.put("/admin/settings/ordering", ordering);
      setData((d) => ({ ...d, blockedDates: ordering.blockedDates }));
      toast.success(list.has(date) ? `${prettyDate(date)} is now closed for new orders` : `${prettyDate(date)} is open for orders again`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setToggling(false);
    }
  };

  const dayOrders = selected ? byDate[selected] || [] : [];

  return (
    <>
      <PageHeader eyebrow="Kitchen calendar" title={monthLabel}>
        <button onClick={() => shift(-1)} className="btn-outline btn-sm px-3" aria-label="Previous month">
          <HiChevronLeft />
        </button>
        <button onClick={() => setCursor({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })} className="btn-outline btn-sm">
          Today
        </button>
        <button onClick={() => shift(1)} className="btn-outline btn-sm px-3" aria-label="Next month">
          <HiChevronRight />
        </button>
      </PageHeader>

      {error && <ErrorNote message={error} onRetry={reload} />}

      <div className={cls("hidden rounded-3xl border border-cocoa-800/[.06] bg-white/80 p-4 shadow-soft transition-opacity md:block", loading && "opacity-60")}>
        <div className="grid grid-cols-7 gap-2 pb-2 text-center text-[11px] uppercase tracking-[.16em] text-cocoa-400">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {days.map((date) => {
            const inMonth = Number(date.slice(5, 7)) - 1 === cursor.m;
            const orders = byDate[date] || [];
            const isBlocked = blocked.has(date);
            const pct = Math.min((orders.length / capacity) * 100, 100);
            return (
              <button
                key={date}
                onClick={() => setSelected(date)}
                className={cls(
                  "group flex min-h-[104px] flex-col rounded-2xl border p-2.5 text-left transition hover:shadow-soft",
                  isBlocked ? "border-dashed border-cocoa-800/15 bg-cocoa-800/[.03]" : "border-cocoa-800/[.06] bg-cream-50",
                  !inMonth && "opacity-40",
                  date === today && "ring-2 ring-rose-400/60"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cls("font-display text-xl leading-none", date === today ? "text-rose-600" : "text-cocoa-800")}>{Number(date.slice(8))}</span>
                  {isBlocked ? <HiOutlineNoSymbol className="text-cocoa-400" title="Closed" /> : orders.length > 0 && <span className="text-[11px] tabular-nums text-cocoa-500">{orders.length}/{capacity}</span>}
                </div>
                <div className="mt-2 flex-1 space-y-1 overflow-hidden">
                  {orders.slice(0, 3).map((o) => (
                    <p key={o._id} className={cls("truncate rounded-md px-1.5 py-0.5 text-[10.5px]", o.status === "Delivered" ? "bg-cocoa-800/[.05] text-cocoa-400" : "bg-blush-100 text-rose-700")}>
                      {o.items[0]?.name}
                    </p>
                  ))}
                  {orders.length > 3 && <p className="px-1.5 text-[10.5px] text-cocoa-400">+{orders.length - 3} more</p>}
                </div>
                {orders.length > 0 && !isBlocked && (
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-cocoa-800/[.07]">
                    <div className={cls("h-full rounded-full", orders.length >= capacity ? "bg-rose-600" : "bg-gold-400")} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-cocoa-400">
          Daily capacity: {capacity} orders. Click a day to see its orders or close it for new bookings.
        </p>
      </div>

      <div className="space-y-3 md:hidden">
        {upcoming.length === 0 && !loading && <p className="card p-6 text-center text-sm text-cocoa-400">No upcoming orders this month.</p>}
        {upcoming.map((date) => (
          <button key={date} onClick={() => setSelected(date)} className="card flex w-full items-center gap-4 p-4 text-left">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-blush-100">
              <span className="text-[10px] uppercase text-rose-600">{prettyDate(date, { weekday: "short" })}</span>
              <span className="font-display text-2xl leading-none text-cocoa-800">{Number(date.slice(8))}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-cocoa-800">
                {byDate[date].length} order{byDate[date].length === 1 ? "" : "s"} <span className="font-normal text-cocoa-400">of {capacity}</span>
              </p>
              <p className="truncate text-xs text-cocoa-500">{byDate[date].map((o) => o.items[0]?.name).join(", ")}</p>
            </div>
          </button>
        ))}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? longDate(selected) : ""} size="max-w-xl">
        {selected && (
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-blush-50 px-4 py-3 text-sm">
              <span className="text-cocoa-600">
                {dayOrders.length} of {capacity} slots booked{blocked.has(selected) && " · closed for new orders"}
              </span>
              {selected >= today && (
                <button disabled={toggling} onClick={() => toggleBlocked(selected)} className="btn-outline btn-sm">
                  {toggling ? <Spinner /> : blocked.has(selected) ? "Reopen day" : "Close day"}
                </button>
              )}
            </div>
            {dayOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-cocoa-400">No orders for this day.</p>
            ) : (
              <ul className="divide-y divide-cocoa-800/[.06]">
                {dayOrders.map((o) => (
                  <li key={o._id}>
                    <Link to={`/admin/orders/${o._id}`} className="flex gap-3 py-3 transition hover:opacity-80">
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-blush-100">{o.items[0]?.image && <Img src={o.items[0].image} alt="" className="h-full w-full object-cover" />}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-cocoa-800">{o.customer.name}</p>
                          <span className="text-sm tabular-nums">{rs(o.pricing.total)}</span>
                        </div>
                        <p className="truncate text-xs text-cocoa-500">{o.items.map((i) => `${i.quantity}× ${i.name}${i.weightLb ? ` (${i.weightLb} lb)` : ""}`).join(", ")}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-cocoa-400">
                          {o.fulfilment.method === "pickup" ? <HiOutlineShoppingBag /> : <HiOutlineTruck />}
                          {o.fulfilment.slot?.label}
                          <StatusBadge status={o.status} />
                          <PaymentBadge status={o.payment.status} />
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
