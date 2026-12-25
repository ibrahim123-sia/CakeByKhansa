import { useState } from "react";
import { toast } from "sonner";
import { HiMagnifyingGlass, HiOutlineArrowDownTray, HiOutlineEnvelope } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import api, { errorMessage } from "../lib/api";
import { waLink } from "../lib/whatsapp";
import { EmptyState, Modal } from "../components/ui";
import { cls, formatPhone, rs, timeAgo } from "../lib/format";
import { useDebounced } from "../hooks";
import { ConfirmDialog, downloadCsv, ErrorNote, PageHeader, SkeletonRows, useAdminData } from "./shared";

export default function Customers() {
  const [q, setQ] = useState("");
  const query = useDebounced(q, 300);
  const { data: users, setData, error, loading, reload } = useAdminData("/admin/users", { q: query || undefined });
  const subscribers = useAdminData("/admin/subscribers");
  const [showSubs, setShowSubs] = useState(false);
  const [roleChange, setRoleChange] = useState(null);
  const [busy, setBusy] = useState(false);

  const changeRole = async () => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/admin/users/${roleChange._id}`, { role: roleChange.role === "admin" ? "customer" : "admin" });
      setData((list) => list.map((u) => (u._id === data._id ? { ...u, role: data.role } : u)));
      toast.success(`${data.name} is now ${data.role === "admin" ? "an admin" : "a customer"}`);
      setRoleChange(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const list = users || [];
  const totalSpent = list.reduce((s, u) => s + (u.spent || 0), 0);
  const subs = subscribers.data || [];

  return (
    <>
      <PageHeader eyebrow="People" title="Customers">
        <button onClick={() => setShowSubs(true)} className="btn-outline btn-sm">
          <HiOutlineEnvelope /> {subs.length} subscriber{subs.length === 1 ? "" : "s"}
        </button>
        <button
          disabled={!list.length}
          onClick={() => downloadCsv("customers.csv", [["Name", "Email", "Phone", "Orders", "Spent", "Joined"], ...list.map((u) => [u.name, u.email, u.phone ? formatPhone(u.phone) : "", u.orders, u.spent, new Date(u.createdAt).toISOString().slice(0, 10)])])}
          className="btn-outline btn-sm"
        >
          <HiOutlineArrowDownTray /> Export
        </button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-80">
          <HiMagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cocoa-300" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" className="input py-2.5 pl-10" aria-label="Search customers" />
        </div>
        {users && (
          <p className="text-xs text-cocoa-500">
            {list.length} account{list.length === 1 ? "" : "s"} · {rs(totalSpent)} spent
          </p>
        )}
      </div>
      <p className="mb-4 text-xs text-cocoa-400">Guests who order without an account appear on their orders, not here.</p>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !users && <SkeletonRows rows={6} />}
      {users && list.length === 0 && (
        <div className="card">
          <EmptyState title="No customers found">Accounts appear here when people sign up.</EmptyState>
        </div>
      )}

      {list.length > 0 && (
        <ul className={cls("grid gap-3 md:grid-cols-2", loading && "opacity-60")}>
          {list.map((u) => (
            <li key={u._id} className="card flex items-center gap-4 p-4">
              <span className={cls("flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-xl", u.role === "admin" ? "bg-cocoa-800 text-cream" : "bg-blush-100 text-rose-600")}>{u.name?.[0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-cocoa-800">{u.name}</p>
                  {u.role === "admin" && <span className="badge bg-cocoa-800 text-cream">Admin</span>}
                </div>
                <p className="truncate text-xs text-cocoa-500">{u.email}</p>
                <p className="mt-0.5 text-[11px] text-cocoa-400">
                  {u.orders} order{u.orders === 1 ? "" : "s"} · {rs(u.spent)} {u.lastOrder ? `· last ${timeAgo(u.lastOrder)}` : `· joined ${timeAgo(u.createdAt)}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {u.phone && (
                  <a href={waLink(u.phone, `Assalam o Alaikum ${u.name.split(" ")[0]}! `)} target="_blank" rel="noreferrer" className="rounded-full p-2 text-[#25D366] hover:bg-blush-100" aria-label={`WhatsApp ${u.name}`}>
                    <FaWhatsapp />
                  </a>
                )}
                <button onClick={() => setRoleChange(u)} className="rounded-full px-2.5 py-1.5 text-[11px] text-cocoa-400 hover:bg-blush-100 hover:text-cocoa-700">
                  {u.role === "admin" ? "Remove admin" : "Make admin"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={Boolean(roleChange)} title={roleChange?.role === "admin" ? "Remove admin access?" : "Give admin access?"} confirmLabel="Yes, change it" danger={roleChange?.role !== "admin"} busy={busy} onClose={() => setRoleChange(null)} onConfirm={changeRole}>
        {roleChange?.role === "admin" ? (
          <p>{roleChange?.name} won't be able to open the studio any more.</p>
        ) : (
          <p>{roleChange?.name} will be able to see every order and change prices and settings. Only do this for people you trust.</p>
        )}
      </ConfirmDialog>

      <Modal open={showSubs} onClose={() => setShowSubs(false)} title="Newsletter subscribers" size="max-w-md">
        <div className="p-6">
          {subs.length === 0 ? (
            <p className="py-6 text-center text-sm text-cocoa-400">No subscribers yet.</p>
          ) : (
            <>
              <ul className="max-h-[50vh] divide-y divide-cocoa-800/[.06] overflow-y-auto">
                {subs.map((s) => (
                  <li key={s._id} className="flex justify-between py-2.5 text-sm">
                    <span className="truncate text-cocoa-700">{s.email}</span>
                    <span className="shrink-0 text-xs text-cocoa-400">{timeAgo(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
              <button onClick={() => downloadCsv("subscribers.csv", [["Email", "Subscribed"], ...subs.map((s) => [s.email, new Date(s.createdAt).toISOString().slice(0, 10)])])} className="btn-primary btn-sm mt-5 w-full">
                <HiOutlineArrowDownTray /> Download CSV
              </button>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
