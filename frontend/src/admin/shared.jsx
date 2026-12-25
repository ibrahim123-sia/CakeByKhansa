import { useCallback, useEffect, useRef, useState } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import api, { errorMessage } from "../lib/api";
import { Modal, Spinner } from "../components/ui";
import { cls, PAYMENT_STATUS_LABELS } from "../lib/format";

// Loads an admin endpoint and keeps it fresh when params change.
export function useAdminData(url, params) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params || {});
  const latest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      if (id === latest.current) setData(res.data);
    } catch (e) {
      if (id === latest.current) setError(errorMessage(e));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [url, key]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, error, loading, reload: load };
}

export const STATUS_STYLES = {
  Received: "bg-gold-200/60 text-gold-600",
  Confirmed: "bg-blush-100 text-rose-600",
  Baking: "bg-rose-500/10 text-rose-700",
  Ready: "bg-emerald-50 text-emerald-700",
  "Out for delivery": "bg-sky-50 text-sky-700",
  Delivered: "bg-cocoa-800/[.06] text-cocoa-600",
  Cancelled: "bg-cocoa-800/[.04] text-cocoa-400 line-through",
};

export const PAYMENT_STYLES = {
  unpaid: "bg-cocoa-800/[.05] text-cocoa-500",
  proof_submitted: "bg-gold-200/70 text-gold-600",
  advance_paid: "bg-blush-100 text-rose-600",
  paid: "bg-emerald-50 text-emerald-700",
  refunded: "bg-cocoa-800/[.05] text-cocoa-400",
};

export function StatusBadge({ status, className = "" }) {
  return <span className={cls("badge whitespace-nowrap", STATUS_STYLES[status] || "bg-blush-100 text-rose-600", className)}>{status}</span>;
}

export function PaymentBadge({ status, className = "" }) {
  return <span className={cls("badge whitespace-nowrap", PAYMENT_STYLES[status], className)}>{PAYMENT_STATUS_LABELS[status] || status}</span>;
}

export function PageHeader({ eyebrow, title, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-4xl leading-none sm:text-[2.75rem]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "", bodyClass = "p-5 sm:p-6" }) {
  return (
    <section className={cls("rounded-3xl border border-cocoa-800/[.06] bg-white/80 shadow-soft", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-cocoa-800/[.06] px-5 py-4 sm:px-6">
          {title && <h2 className="font-display text-xl">{title}</h2>}
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={cls("inline-flex cursor-pointer select-none items-center gap-2.5 text-sm", disabled && "cursor-not-allowed opacity-50")}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cls("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-rose-500" : "bg-cocoa-800/15")}
      >
        <span className={cls("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
      {label && <span className="text-cocoa-700">{label}</span>}
    </label>
  );
}

export function ConfirmDialog({ open, title = "Are you sure?", children, confirmLabel = "Confirm", danger = true, busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="max-w-md">
      <div className="space-y-5 p-6">
        <div className="flex gap-3 text-sm text-cocoa-600">
          {danger && <HiOutlineExclamationTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />}
          <div>{children}</div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost btn-sm">
            Keep it
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={cls(danger ? "btn-rose" : "btn-primary", "btn-sm")}>
            {busy ? <Spinner /> : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function SkeletonRows({ rows = 5, className = "h-16" }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cls("skeleton", className)} />
      ))}
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 text-sm text-rose-700">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-3 underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2 text-sm">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn-ghost btn-sm">
        ← Previous
      </button>
      <span className="tabular-nums text-cocoa-500">
        Page {page} of {pages}
      </span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="btn-ghost btn-sm">
        Next →
      </button>
    </div>
  );
}

export const todayPk = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

export const addDaysStr = (s, n) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
