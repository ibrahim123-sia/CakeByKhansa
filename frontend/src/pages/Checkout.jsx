import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { HiOutlineGift, HiOutlineLockClosed, HiOutlineTruck, HiOutlineHomeModern, HiCheck, HiOutlineInformationCircle } from "react-icons/hi2";
import DatePicker from "../components/checkout/DatePicker";
import { EmptyState, Field, Img, PageLoader, Spinner } from "../components/ui";
import api, { errorMessage, getGuestId } from "../lib/api";
import { clearCartLocal } from "../store/slices";
import { cls, longDate, rs, PAYMENT_LABELS } from "../lib/format";
import { useConfig, useDebounced, useSeo } from "../hooks";

function Section({ n, title, children, aside }) {
  return (
    <section className="card p-5 sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 text-2xl sm:text-3xl">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush-100 font-sans text-xs font-medium text-rose-600">{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default function Checkout() {
  const config = useConfig();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const cart = useSelector((s) => s.cart.data);
  const cartStatus = useSelector((s) => s.cart.status);
  useSeo({ title: "Checkout", noindex: true });

  const saved = user?.addresses?.[0];
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone ? `0${String(user.phone).slice(2)}` : "",
    email: user?.email || "",
    method: "delivery",
    zone: saved?.zone || "",
    address: saved?.address || "",
    landmark: saved?.landmark || "",
    gift: false,
    recipientName: "",
    recipientPhone: "",
    giftNote: "",
    date: "",
    slotId: "",
    paymentMethod: "",
    couponCode: "",
    note: "",
  });
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const body = useMemo(
    () => ({
      guestId: getGuestId(),
      customer: { name: form.name, phone: form.phone, email: form.email || undefined },
      fulfilment: {
        method: form.method,
        date: form.date,
        slotId: form.slotId,
        zone: form.zone,
        address: form.address,
        landmark: form.landmark,
        recipientName: form.gift ? form.recipientName : undefined,
        recipientPhone: form.gift ? form.recipientPhone : undefined,
        giftNote: form.gift ? form.giftNote : undefined,
      },
      paymentMethod: form.paymentMethod,
      couponCode: form.couponCode || undefined,
      note: form.note || undefined,
    }),
    [form]
  );
  const debounced = useDebounced(body, 300);

  useEffect(() => {
    if (!cart.lines.length) return;
    api.post("/checkout/quote", debounced).then(({ data }) => setQuote(data.totals)).catch(() => {});
  }, [debounced, cart.lines.length, cart.itemsTotal]);

  // COD isn't allowed for custom cakes / large orders: switch away from it.
  useEffect(() => {
    if (quote && !quote.codAllowed && form.paymentMethod === "cod") set({ paymentMethod: "" });
  }, [quote, form.paymentMethod]);

  if (!config || cartStatus === "idle") return <PageLoader />;
  if (!cart.lines.length) {
    return (
      <EmptyState title="Your box is empty" action={<Link to="/menu" className="btn-primary">Browse the menu</Link>}>
        Add a cake or design your own, then come back to check out.
      </EmptyState>
    );
  }

  const zones = config.delivery.zones;
  const slots = config.delivery.slots;
  const methods = config.payment.methods;
  const accounts = config.payment.accounts;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Please add your name";
    if (!/^(\+?92|0)?3\d{2}[\s-]?\d{7}$/.test(form.phone.replace(/\s/g, ""))) e.phone = "Enter a mobile number like 0300 1234567";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Check your email";
    if (form.method === "delivery") {
      if (!form.zone) e.zone = "Choose your area";
      if (!form.address.trim()) e.address = "Add your full address";
    }
    if (!form.date) e.date = "Pick a date";
    if (!form.slotId) e.slotId = "Pick a time slot";
    if (!form.paymentMethod) e.paymentMethod = "Choose how you'd like to pay";
    setErrors(e);
    if (Object.keys(e).length) {
      const first = document.querySelector(`[data-field="${Object.keys(e)[0]}"]`);
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error(Object.values(e)[0]);
    }
    return !Object.keys(e).length;
  };

  const place = async () => {
    if (!validate()) return;
    setPlacing(true);
    try {
      const { data } = await api.post("/checkout", body);
      dispatch(clearCartLocal());
      navigate(`/orders/${data.orderNumber}?placed=1`, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  const err = (k) => errors[k] && form && <span className="mt-1 block text-xs text-rose-600">{errors[k]}</span>;
  const dueNow = quote?.advanceDue || 0;

  return (
    <div className="container-page pb-16 pt-8 sm:pb-24 sm:pt-10">
      <h1 className="text-display-md">Checkout</h1>
      <p className="mt-2 text-sm text-cocoa-500">
        {user ? `Signed in as ${user.email}.` : (
          <>
            Checking out as a guest. <Link to="/login?next=/checkout" className="text-rose-600 underline">Sign in</Link> to save your details.
          </>
        )}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Section n="1" title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <div data-field="name">
                <Field label="Full name">
                  <input autoComplete="name" className={cls("input", errors.name && "input-error")} value={form.name} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                {err("name")}
              </div>
              <div data-field="phone">
                <Field label="Mobile number (WhatsApp)">
                  <input type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" className={cls("input", errors.phone && "input-error")} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
                </Field>
                {err("phone")}
              </div>
              <div className="sm:col-span-2" data-field="email">
                <Field label="Email (optional, for your confirmation)">
                  <input type="email" autoComplete="email" className={cls("input", errors.email && "input-error")} value={form.email} onChange={(e) => set({ email: e.target.value })} />
                </Field>
                {err("email")}
              </div>
            </div>
          </Section>

          <Section n="2" title="Delivery or pickup">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["delivery", "Delivery", HiOutlineTruck, `Across ${config.brand.city}`],
                ...(config.delivery.pickup?.enabled ? [["pickup", "Pickup", HiOutlineHomeModern, `Free · ${config.brand.area}`]] : []),
              ].map(([id, label, Icon, note]) => (
                <button key={id} type="button" onClick={() => set({ method: id })} className={cls("flex min-w-0 flex-col items-start gap-2 rounded-2xl border p-4 text-left transition min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-3", form.method === id ? "border-cocoa-800 bg-white ring-1 ring-cocoa-800" : "border-cocoa-800/10 bg-white/60 hover:border-cocoa-800/40")} aria-pressed={form.method === id}>
                  <Icon className="h-6 w-6 shrink-0 text-rose-500" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-cocoa-800">{label}</span>
                    <span className="text-xs text-cocoa-400">{note}</span>
                  </span>
                </button>
              ))}
            </div>

            <AnimatePresence initial={false} mode="wait">
              {form.method === "delivery" ? (
                <motion.div key="d" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="grid gap-4 pt-6 sm:grid-cols-2">
                    {user?.addresses?.length > 1 && (
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        {user.addresses.map((a) => (
                          <button key={a._id} type="button" onClick={() => set({ zone: a.zone, address: a.address, landmark: a.landmark || "" })} className={cls("chip", form.address === a.address && "chip-active")}>
                            {a.label}: {a.address.slice(0, 28)}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="sm:col-span-2" data-field="zone">
                      <Field label="Area">
                        <select className={cls("input", errors.zone && "input-error")} value={form.zone} onChange={(e) => set({ zone: e.target.value })}>
                          <option value="">Select your area…</option>
                          {zones.map((z) => (
                            <option key={z.name} value={z.name}>
                              {z.name} — {rs(z.fee)}
                            </option>
                          ))}
                        </select>
                      </Field>
                      {err("zone")}
                      <p className="mt-1.5 text-xs text-cocoa-400">{config.delivery.otherAreasNote}</p>
                    </div>
                    <div className="sm:col-span-2" data-field="address">
                      <Field label="Full address">
                        <textarea rows={2} autoComplete="street-address" className={cls("input", errors.address && "input-error")} value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="House / flat, street, block" />
                      </Field>
                      {err("address")}
                    </div>
                    <Field label="Nearest landmark (optional)" className="sm:col-span-2">
                      <input className="input" value={form.landmark} onChange={(e) => set({ landmark: e.target.value })} placeholder="Near … mosque / school / gate pass details" />
                    </Field>
                  </div>
                </motion.div>
              ) : (
                <motion.p key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5 rounded-2xl bg-blush-50 p-4 text-sm text-cocoa-600">
                  {config.delivery.pickup.note}
                </motion.p>
              )}
            </AnimatePresence>

            <label className="mt-6 flex cursor-pointer items-center gap-3 text-sm text-cocoa-700">
              <input type="checkbox" checked={form.gift} onChange={(e) => set({ gift: e.target.checked })} className="h-4 w-4 rounded accent-rose-500" />
              <HiOutlineGift className="text-rose-500" /> It's a surprise for someone else
            </label>
            {form.gift && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Recipient's name">
                  <input className="input" value={form.recipientName} onChange={(e) => set({ recipientName: e.target.value })} />
                </Field>
                <Field label="Recipient's phone">
                  <input type="tel" className="input" value={form.recipientPhone} onChange={(e) => set({ recipientPhone: e.target.value })} />
                </Field>
                <Field label="Gift note (we'll handwrite it)" className="sm:col-span-2">
                  <textarea rows={2} maxLength={300} className="input" value={form.giftNote} onChange={(e) => set({ giftNote: e.target.value })} />
                </Field>
              </div>
            )}
          </Section>

          <Section n="3" title="Date & time">
            <div data-field="date">
              <DatePicker leadHours={cart.leadHours} value={form.date} onChange={(date) => set({ date })} />
              {err("date")}
              {form.date && <p className="mt-3 text-sm text-cocoa-700">Selected: <strong className="font-medium">{longDate(form.date)}</strong></p>}
            </div>
            <div className="mt-6" data-field="slotId">
              <p className="field-label">{form.method === "pickup" ? "Pickup time" : "Delivery slot"}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {slots
                  .filter((s) => form.method === "delivery" || !s.fee)
                  .map((s) => (
                    <button key={s.id} type="button" onClick={() => set({ slotId: s.id })} className={cls("flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition", form.slotId === s.id ? "border-cocoa-800 bg-white ring-1 ring-cocoa-800" : "border-cocoa-800/10 bg-white/60 hover:border-cocoa-800/40")} aria-pressed={form.slotId === s.id}>
                      <span>{s.label}</span>
                      {s.fee ? <span className="text-xs text-rose-600">+{rs(s.fee)}</span> : form.slotId === s.id && <HiCheck />}
                    </button>
                  ))}
              </div>
              {err("slotId")}
            </div>
          </Section>

          <Section n="4" title="Payment" aside={<HiOutlineLockClosed className="text-cocoa-300" />}>
            {quote?.requiresAdvance && (
              <p className="mb-5 flex gap-2 rounded-2xl bg-gold-200/40 p-4 text-sm text-cocoa-700">
                <HiOutlineInformationCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                Custom and theme cakes (and orders above {rs(config.ordering.codLimit)}) need a {config.ordering.advancePercent}% advance to lock your date. The rest is paid on delivery or pickup.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2" data-field="paymentMethod">
              {methods.map((m) => {
                const disabled = m.id === "cod" && quote && !quote.codAllowed;
                return (
                  <button key={m.id} type="button" disabled={disabled} onClick={() => set({ paymentMethod: m.id })} className={cls("rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40", form.paymentMethod === m.id ? "border-cocoa-800 bg-white ring-1 ring-cocoa-800" : "border-cocoa-800/10 bg-white/60 hover:border-cocoa-800/40")} aria-pressed={form.paymentMethod === m.id}>
                    <span className="block text-sm font-medium text-cocoa-800">{m.label}</span>
                    <span className="text-xs text-cocoa-400">{m.id === "cod" ? (disabled ? "Not available for this order" : "Pay the rider or at pickup") : quote?.requiresAdvance ? `Send ${config.ordering.advancePercent}% now, rest on delivery` : "Pay in full now"}</span>
                  </button>
                );
              })}
            </div>
            {err("paymentMethod")}
            {form.paymentMethod && form.paymentMethod !== "cod" && (
              <div className="mt-5 rounded-2xl border border-dashed border-gold-400/60 bg-cream p-5 text-sm">
                <p className="text-cocoa-600">After you place the order, send {dueNow ? <strong className="font-medium text-cocoa-900">{rs(dueNow)}</strong> : "the amount"} to:</p>
                {form.paymentMethod === "bank" ? (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-cocoa-700">
                    <dt className="text-cocoa-400">Bank</dt>
                    <dd>{accounts.bank.bankName}</dd>
                    <dt className="text-cocoa-400">Title</dt>
                    <dd>{accounts.bank.title}</dd>
                    <dt className="text-cocoa-400">Account</dt>
                    <dd className="tabular-nums">{accounts.bank.account}</dd>
                    <dt className="text-cocoa-400">IBAN</dt>
                    <dd className="break-all tabular-nums">{accounts.bank.iban}</dd>
                  </dl>
                ) : (
                  <p className="mt-2 text-cocoa-800">
                    {PAYMENT_LABELS[form.paymentMethod]}: <strong className="font-medium tabular-nums">{accounts[form.paymentMethod]?.number}</strong> ({accounts[form.paymentMethod]?.title})
                  </p>
                )}
                <p className="mt-3 text-xs text-cocoa-400">You'll upload the screenshot on the next page. We confirm your date as soon as we verify it.</p>
              </div>
            )}
          </Section>

          <section className="card p-5 sm:p-8">
            <Field label="Note for Khansa (optional)">
              <textarea rows={2} maxLength={500} className="input" value={form.note} onChange={(e) => set({ note: e.target.value })} placeholder="Anything we should know?" />
            </Field>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:self-start">
          <div className="card overflow-hidden">
            <div className="p-6">
              <h2 className="text-2xl">Your order</h2>
              <ul className="mt-5 space-y-4">
                {cart.lines.map((l) => (
                  <li key={l.lineId} className="flex gap-3">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-blush-100">
                      <Img src={l.image} alt="" className="h-full w-full object-cover" />
                      {l.quantity > 1 && <span className="absolute right-0.5 top-0.5 rounded-full bg-cocoa-800 px-1.5 text-[10px] text-cream">{l.quantity}</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex justify-between gap-2 text-sm font-medium text-cocoa-800">
                        <span className="truncate">{l.name}</span>
                        <span className="shrink-0 tabular-nums">{rs(l.lineTotal)}</span>
                      </p>
                      <p className="line-clamp-2 text-xs text-cocoa-400">{l.details.join(" · ")}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  set({ couponCode: coupon.trim().toUpperCase() });
                }}
                className="mt-6 flex gap-2"
              >
                <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Promo code" className="input py-2.5 uppercase" aria-label="Promo code" />
                <button className="btn-outline btn-sm shrink-0">Apply</button>
              </form>
              {form.couponCode && quote?.couponError && <p className="mt-2 text-xs text-rose-600">{quote.couponError}</p>}
              {quote?.couponCode && <p className="mt-2 text-xs text-[#2f855a]">✓ {quote.couponCode} applied</p>}
            </div>
            <dl className="space-y-2 border-t border-cocoa-800/10 bg-blush-50/60 p-6 text-sm">
              <div className="flex justify-between">
                <dt className="text-cocoa-500">Subtotal</dt>
                <dd className="tabular-nums">{rs(quote?.itemsTotal ?? cart.itemsTotal)}</dd>
              </div>
              {form.method === "delivery" && (
                <div className="flex justify-between">
                  <dt className="text-cocoa-500">Delivery{form.zone ? ` · ${form.zone}` : ""}</dt>
                  <dd className="tabular-nums">{form.zone ? (quote?.deliveryFee ? rs(quote.deliveryFee) : "Free") : "—"}</dd>
                </div>
              )}
              {quote?.slotFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-cocoa-500">Midnight slot</dt>
                  <dd className="tabular-nums">{rs(quote.slotFee)}</dd>
                </div>
              )}
              {quote?.discount > 0 && (
                <div className="flex justify-between text-[#2f855a]">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{rs(quote.discount)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-cocoa-800/10 pt-3">
                <dt className="font-medium text-cocoa-800">Total</dt>
                <dd className="font-display text-3xl tabular-nums text-cocoa-900">{rs(quote?.total ?? cart.itemsTotal)}</dd>
              </div>
              {dueNow > 0 && (
                <div className="flex justify-between text-rose-600">
                  <dt>Pay now ({form.paymentMethod && PAYMENT_LABELS[form.paymentMethod]})</dt>
                  <dd className="tabular-nums">{rs(dueNow)}</dd>
                </div>
              )}
              {quote?.freeDeliveryRemaining > 0 && form.method === "delivery" && <p className="pt-1 text-xs text-cocoa-400">Add {rs(quote.freeDeliveryRemaining)} more for free delivery.</p>}
            </dl>
            <div className="p-6 pt-4">
              <button onClick={place} disabled={placing} className="btn-primary w-full py-4">
                {placing ? <Spinner /> : `Place order · ${rs(quote?.total ?? cart.itemsTotal)}`}
              </button>
              <p className="mt-3 text-center text-[11px] text-cocoa-400">By ordering you agree to our <Link to="/policies" className="underline">delivery & cancellation policy</Link>.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
