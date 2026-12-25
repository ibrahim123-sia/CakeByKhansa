import { useEffect, useState } from "react";
import api from "../../lib/api";
import { cls } from "../../lib/format";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// A two-week-at-a-time calendar of delivery dates with live capacity.
export default function DatePicker({ leadHours = 24, value, onChange }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let live = true;
    api.get("/store/availability", { params: { lead: leadHours, days: 42 } }).then(({ data }) => {
      if (!live) return;
      setData(data);
      if (value && !data.dates.some((d) => d.date === value && ["available", "limited"].includes(d.status))) onChange("");
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadHours]);

  if (!data) return <div className="skeleton h-56" />;

  // Start the grid on the Monday of the week containing the earliest date.
  const first = new Date(`${data.dates[0].date}T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7;
  const cells = [...Array(offset).fill(null), ...data.dates];
  const perPage = 14;
  const pages = Math.ceil(cells.length / perPage);
  const visible = cells.slice(page * perPage, page * perPage + perPage);
  const monthLabel = (() => {
    const d = visible.find(Boolean);
    return d ? new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "";
  })();

  return (
    <div className="rounded-3xl border border-cocoa-800/10 bg-white/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-display text-xl text-cocoa-800">{monthLabel}</p>
        <div className="flex gap-1">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="btn-ghost btn-sm px-3" aria-label="Earlier dates">
            ‹
          </button>
          <button type="button" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} className="btn-ghost btn-sm px-3" aria-label="Later dates">
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pb-1 text-[10px] uppercase tracking-wider text-cocoa-400">
            {w}
          </span>
        ))}
        {visible.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const open = d.status === "available" || d.status === "limited";
          const selected = value === d.date;
          const day = Number(d.date.slice(8));
          return (
            <button
              type="button"
              key={d.date}
              disabled={!open}
              onClick={() => onChange(d.date)}
              aria-pressed={selected}
              aria-label={`${d.date}${!open ? ` (${d.status.replace("_", " ")})` : d.status === "limited" ? " (almost full)" : ""}`}
              className={cls(
                "relative flex aspect-square flex-col items-center justify-center rounded-2xl text-sm transition",
                selected ? "bg-cocoa-800 text-cream shadow-soft" : open ? "bg-cream hover:bg-blush-100" : "cursor-not-allowed text-cocoa-300 line-through decoration-cocoa-200"
              )}
            >
              {day}
              {open && d.status === "limited" && <span className={cls("absolute bottom-1.5 h-1 w-1 rounded-full", selected ? "bg-gold-300" : "bg-gold-500")} />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-cocoa-400">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-gold-500" /> Almost full
        </span>
        <span>Crossed-out dates are too soon or fully booked</span>
      </div>
    </div>
  );
}
