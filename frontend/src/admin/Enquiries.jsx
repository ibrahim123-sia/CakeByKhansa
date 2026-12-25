import { useState } from "react";
import { toast } from "sonner";
import { HiOutlineTrash, HiOutlineEnvelope, HiOutlineCalendarDays } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import api, { errorMessage } from "../lib/api";
import { waLink } from "../lib/whatsapp";
import { EmptyState } from "../components/ui";
import { cls, prettyDate, timeAgo } from "../lib/format";
import { ConfirmDialog, ErrorNote, PageHeader, SkeletonRows, useAdminData } from "./shared";

const TYPES = [
  ["", "All"],
  ["contact", "Messages"],
  ["class", "Classes"],
  ["corporate", "Corporate"],
];
const TYPE_STYLES = { contact: "bg-blush-100 text-rose-600", class: "bg-gold-200/70 text-gold-600", corporate: "bg-sky-50 text-sky-700" };
const TYPE_NAMES = { contact: "Message", class: "Class", corporate: "Corporate" };
const STATUSES = [
  ["new", "New"],
  ["replied", "Replied"],
  ["closed", "Closed"],
];

const phoneDigits = (p) => {
  const d = String(p || "").replace(/\D/g, "");
  if (/^03\d{9}$/.test(d)) return `92${d.slice(1)}`;
  return d;
};

export default function Enquiries() {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const { data, setData, error, loading, reload } = useAdminData("/admin/enquiries", { type: type || undefined, status: status || undefined });
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const setEnquiryStatus = async (enquiry, next) => {
    setData((list) => list.map((e) => (e._id === enquiry._id ? { ...e, status: next } : e)));
    try {
      await api.patch(`/admin/enquiries/${enquiry._id}`, { status: next });
    } catch (e) {
      toast.error(errorMessage(e));
      reload();
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/admin/enquiries/${toDelete._id}`);
      setData((list) => list.filter((e) => e._id !== toDelete._id));
      toast.success("Enquiry deleted");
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
      <PageHeader eyebrow="Inbox" title="Enquiries" />
      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {TYPES.map(([value, label]) => (
          <button key={label} onClick={() => setType(value)} className={cls("chip", type === value && "chip-active")}>
            {label}
          </button>
        ))}
        <span className="mx-2 h-5 w-px bg-cocoa-800/10" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto py-1.5 text-xs" aria-label="Filter by status">
          <option value="">Any status</option>
          {STATUSES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <SkeletonRows rows={4} className="h-32" />}
      {data && list.length === 0 && (
        <div className="card">
          <EmptyState title="Inbox zero">Contact messages, class registrations and corporate requests land here.</EmptyState>
        </div>
      )}

      {list.length > 0 && (
        <ul className={cls("space-y-3", loading && "opacity-60")}>
          {list.map((e) => {
            const first = e.name.split(" ")[0];
            const reply = e.type === "class" ? `Assalam o Alaikum ${first}! Thank you for your interest in our baking classes. ` : e.type === "corporate" ? `Assalam o Alaikum ${first}! Thank you for your corporate order enquiry. ` : `Assalam o Alaikum ${first}! Thank you for reaching out to Cake By Khansa. `;
            return (
              <li key={e._id} className={cls("card p-5", e.status === "new" && "border-l-4 border-l-rose-400")}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cls("badge", TYPE_STYLES[e.type])}>{TYPE_NAMES[e.type]}</span>
                      <p className="text-sm font-medium text-cocoa-800">{e.name}</p>
                      <span className="text-[11px] text-cocoa-400">{timeAgo(e.createdAt)}</span>
                    </div>
                    {e.subject && <p className="mt-2 font-display text-lg text-cocoa-800">{e.subject}</p>}
                    {e.message && <p className="mt-1 whitespace-pre-line text-sm text-cocoa-600">{e.message}</p>}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-cocoa-500">
                      {e.phone && <span>{e.phone}</span>}
                      {e.email && <span>{e.email}</span>}
                      {e.eventDate && (
                        <span className="inline-flex items-center gap-1">
                          <HiOutlineCalendarDays /> {prettyDate(e.eventDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {e.phone && (
                      <a href={waLink(phoneDigits(e.phone), reply)} target="_blank" rel="noreferrer" onClick={() => e.status === "new" && setEnquiryStatus(e, "replied")} className="btn btn-sm bg-[#25D366] text-white hover:bg-[#1eb457]">
                        <FaWhatsapp /> Reply
                      </a>
                    )}
                    {e.email && (
                      <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject || "Your enquiry"} · Cake By Khansa`)}&body=${encodeURIComponent(reply)}`} onClick={() => e.status === "new" && setEnquiryStatus(e, "replied")} className="btn-outline btn-sm">
                        <HiOutlineEnvelope /> Email
                      </a>
                    )}
                    <select value={e.status} onChange={(ev) => setEnquiryStatus(e, ev.target.value)} className="input w-auto py-1.5 text-xs" aria-label="Status">
                      {STATUSES.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => setToDelete(e)} className="rounded-full p-2 text-cocoa-400 hover:bg-blush-100 hover:text-rose-600" aria-label="Delete enquiry">
                      <HiOutlineTrash />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog open={Boolean(toDelete)} title="Delete this enquiry?" confirmLabel="Delete" busy={busy} onClose={() => setToDelete(null)} onConfirm={remove}>
        <p>This can't be undone.</p>
      </ConfirmDialog>
    </>
  );
}
