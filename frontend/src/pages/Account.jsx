import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { HiOutlineShoppingBag, HiOutlineHeart, HiOutlineUser, HiArrowRightOnRectangle, HiPlus, HiOutlineTrash } from "react-icons/hi2";
import ProductCard, { ProductSkeleton } from "../components/product/ProductCard";
import { EmptyState, Field, Img, Spinner } from "../components/ui";
import api from "../lib/api";
import { logout, clearCartLocal, fetchCart, updateProfile } from "../store/slices";
import { clearAgentLocal } from "../store/agentSlice";
import { cls, longDate, rs } from "../lib/format";
import { useConfig, useSeo } from "../hooks";

function Orders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    api.get("/orders/mine").then(({ data }) => setOrders(data)).catch(() => setOrders([]));
  }, []);
  if (!orders) return <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}</div>;
  if (!orders.length) return <EmptyState title="No orders yet" action={<Link to="/menu" className="btn-primary">Find your first cake</Link>}>When you order, you'll find every cake and its status here.</EmptyState>;
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o._id}>
          <Link to={`/orders/${o.orderNumber}`} className="card flex flex-col gap-4 p-5 transition hover:shadow-lift sm:flex-row sm:items-center">
            <div className="flex -space-x-3">
              {o.items.slice(0, 3).map((i, n) => (
                <Img key={n} src={i.image} alt="" className="h-14 w-14 rounded-full border-2 border-cream object-cover" />
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium tabular-nums text-cocoa-800">{o.orderNumber}</p>
              <p className="truncate text-xs text-cocoa-500">{o.items.map((i) => i.name).join(", ")}</p>
              <p className="mt-1 text-xs text-cocoa-400">For {longDate(o.fulfilment.date)}</p>
            </div>
            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
              <span className={cls("badge", o.status === "Cancelled" ? "bg-cocoa-800/10 text-cocoa-500" : o.status === "Delivered" ? "bg-[#2f855a]/10 text-[#2f855a]" : "bg-blush-100 text-rose-600")}>{o.status}</span>
              <span className="font-display text-xl tabular-nums">{rs(o.pricing.total)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Favourites() {
  const [items, setItems] = useState(null);
  const wishlist = useSelector((s) => s.auth.user?.wishlist);
  useEffect(() => {
    api.get("/users/wishlist").then(({ data }) => setItems(data)).catch(() => setItems([]));
  }, [wishlist?.length]);
  if (!items) return <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">{[1, 2, 3].map((i) => <ProductSkeleton key={i} />)}</div>;
  if (!items.length) return <EmptyState icon={<HiOutlineHeart className="h-8 w-8" />} title="No favourites yet" action={<Link to="/menu" className="btn-primary">Browse the menu</Link>}>Tap the heart on any cake to save it here.</EmptyState>;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
      {items.map((p, i) => (
        <ProductCard key={p._id} product={p} index={i} />
      ))}
    </div>
  );
}

function Profile() {
  const dispatch = useDispatch();
  const config = useConfig();
  const user = useSelector((s) => s.auth.user);
  const [form, setForm] = useState({ name: user.name, phone: user.phone ? `0${String(user.phone).slice(2)}` : "", birthday: user.birthday || "", addresses: user.addresses || [] });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);

  const save = async (body) => {
    setBusy(true);
    const res = await dispatch(updateProfile(body));
    setBusy(false);
    if (res.error) toast.error(res.payload?.message);
    else toast.success("Saved");
    return !res.error;
  };

  const setAddr = (i, patch) => setForm((f) => ({ ...f, addresses: f.addresses.map((a, n) => (n === i ? { ...a, ...patch } : a)) }));

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(form);
        }}
        className="card space-y-5 p-6 sm:p-8"
      >
        <h2 className="text-2xl">Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Mobile number">
            <input type="tel" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className="input opacity-60" value={user.email} disabled />
          </Field>
          <Field label="Birthday (MM-DD)" hint="We'll remind you before your big day 🎂">
            <input className="input" placeholder="04-23" pattern="\d{2}-\d{2}" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
          </Field>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="field-label mb-0">Saved addresses</span>
            {form.addresses.length < 5 && (
              <button type="button" onClick={() => setForm((f) => ({ ...f, addresses: [...f.addresses, { label: "Home", zone: "", address: "", landmark: "" }] }))} className="inline-flex items-center gap-1 text-xs text-rose-600">
                <HiPlus /> Add address
              </button>
            )}
          </div>
          <div className="mt-3 space-y-3">
            {form.addresses.map((a, i) => (
              <div key={i} className="grid gap-3 rounded-2xl border border-cocoa-800/10 p-4 sm:grid-cols-[120px_1fr_auto]">
                <input className="input py-2" value={a.label} onChange={(e) => setAddr(i, { label: e.target.value })} placeholder="Label" aria-label="Address label" />
                <div className="grid gap-2">
                  <select className="input py-2" value={a.zone || ""} onChange={(e) => setAddr(i, { zone: e.target.value })} aria-label="Area">
                    <option value="">Area…</option>
                    {config?.delivery.zones.map((z) => (
                      <option key={z.name}>{z.name}</option>
                    ))}
                  </select>
                  <input className="input py-2" value={a.address} onChange={(e) => setAddr(i, { address: e.target.value })} placeholder="Full address" aria-label="Address" />
                  <input className="input py-2" value={a.landmark || ""} onChange={(e) => setAddr(i, { landmark: e.target.value })} placeholder="Landmark" aria-label="Landmark" />
                </div>
                <button type="button" onClick={() => setForm((f) => ({ ...f, addresses: f.addresses.filter((_, n) => n !== i) }))} className="self-start p-2 text-cocoa-400 hover:text-rose-600" aria-label="Remove address">
                  <HiOutlineTrash />
                </button>
              </div>
            ))}
            {!form.addresses.length && <p className="text-sm text-cocoa-400">Addresses you use at checkout are saved here automatically.</p>}
          </div>
        </div>
        <button disabled={busy} className="btn-primary">
          {busy ? <Spinner /> : "Save changes"}
        </button>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(pw)) setPw({ currentPassword: "", newPassword: "" });
        }}
        className="card space-y-4 p-6 sm:p-8"
      >
        <h2 className="text-2xl">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password">
            <input type="password" required autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password">
            <input type="password" required minLength={6} autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
        </div>
        <button disabled={busy} className="btn-outline">
          Update password
        </button>
      </form>
    </div>
  );
}

export default function Account() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useSeo({ title: "My account", noindex: true });
  if (!user) return <Navigate to="/login?next=/account" replace />;

  const signOut = () => {
    dispatch(logout());
    dispatch(clearAgentLocal());
    dispatch(clearCartLocal());
    dispatch(fetchCart());
    navigate("/");
    toast("Signed out. See you soon!");
  };

  const tabs = [
    ["", "Orders", HiOutlineShoppingBag],
    ["favourites", "Favourites", HiOutlineHeart],
    ["profile", "Profile", HiOutlineUser],
  ];

  return (
    <div className="container-page pb-20 pt-12">
      <p className="eyebrow">My account</p>
      <h1 className="mt-2 text-display-md">
        Hello, <span className="script">{user.name.split(" ")[0]}</span>
      </h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav className="scrollbar-none flex gap-1 overflow-x-auto lg:flex-col" aria-label="Account">
          {tabs.map(([to, label, Icon]) => (
            <NavLink key={label} to={`/account${to ? `/${to}` : ""}`} end className={({ isActive }) => cls("flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm transition", isActive ? "bg-cocoa-800 text-cream" : "text-cocoa-600 hover:bg-blush-100")}>
              <Icon /> {label}
            </NavLink>
          ))}
          {user.role === "admin" && (
            <Link to="/admin" className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm text-rose-600 hover:bg-blush-100">
              Admin panel
            </Link>
          )}
          <button onClick={signOut} className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm text-cocoa-500 hover:bg-blush-100">
            <HiArrowRightOnRectangle /> Sign out
          </button>
        </nav>
        <div>
          <Routes>
            <Route index element={<Orders />} />
            <Route path="favourites" element={<Favourites />} />
            <Route path="profile" element={<Profile />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
