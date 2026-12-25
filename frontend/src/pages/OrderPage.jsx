import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { HiCheck, HiOutlineClipboard, HiOutlinePhoto, HiOutlineCalendarDays, HiOutlineMapPin, HiOutlineCreditCard, HiOutlineClock } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import { EmptyState, Field, Img, Modal, PageLoader, Spinner, Sprinkles, CakeMark } from "../components/ui";
import api, { assetUrl, errorMessage, getGuestId, uploadImage } from "../lib/api";
import { cls, longDate, rs, ORDER_STEPS, PAYMENT_LABELS, PAYMENT_STATUS_LABELS, formatPhone } from "../lib/format";
import { orderMessage, waLink } from "../lib/whatsapp";
import { useConfig, useSeo } from "../hooks";

function Timeline({ order }) {
  if (order.status === "Cancelled") {
    return <p className="rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-700">This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : "."}</p>;
  }
  const current = ORDER_STEPS.indexOf(order.status);
  return (
    <ol className="relative grid grid-cols-6 gap-1">
      <div className="absolute left-[8%] right-[8%] top-4 h-0.5 bg-cocoa-800/10" aria-hidden="true" />
      <motion.div className="absolute left-[8%] top-4 h-0.5 bg-rose-500" initial={{ width: 0 }} animate={{ width: `${(Math.max(current, 0) / (ORDER_STEPS.length - 1)) * 84}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} aria-hidden="true" />
      {ORDER_STEPS.map((s, i) => {
        const done = i <= current;
        const at = order.statusHistory.find((h) => h.status === s)?.at;
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            <span className={cls("relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs transition", done ? "border-rose-500 bg-rose-500 text-white" : "border-cocoa-800/15 bg-cream text-cocoa-300", i === current && "ring-4 ring-rose-500/20")}>{done ? <HiCheck /> : i + 1}</span>
            <span className={cls("mt-2 text-[10px] leading-tight sm:text-xs", done ? "font-medium text-cocoa-800" : "text-cocoa-400")}>{s}</span>
            {at && <span className="hidden text-[10px] text-cocoa-400 sm:block">{new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function PaymentPanel({ order, config, query, onUpdated }) {
  const [reference, setReference] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const online = order.payment.method !== "cod";
  const accounts = config.payment.accounts;
  const due = order.pricing.advanceDue || 0;

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      setProofUrl(await uploadImage(file, { folder: "payment" }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order.orderNumber}/payment`, { proofUrl: proofUrl || undefined, reference: reference || undefined, ...query });
      onUpdated(data);
      toast.success("Thank you! We'll verify your payment shortly.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!online) {
    return (
      <p className="text-sm text-cocoa-600">
        Cash on delivery. Please keep <strong className="font-medium text-cocoa-900">{rs(order.balanceDue)}</strong> ready {order.fulfilment.method === "pickup" ? "at pickup" : "for the rider"}.
      </p>
    );
  }
  if (order.payment.status === "proof_submitted") return <p className="text-sm text-cocoa-600">We've received your payment proof and are verifying it. You'll see the status change to <strong className="font-medium">Confirmed</strong> soon.</p>;
  if (["advance_paid", "paid"].includes(order.payment.status)) {
    return (
      <p className="text-sm text-cocoa-600">
        <span className="text-[#2f855a]">✓ {PAYMENT_STATUS_LABELS[order.payment.status]}</span> ({rs(order.payment.amountPaid)}).{" "}
        {order.balanceDue > 0 && <>Balance of {rs(order.balanceDue)} on {order.fulfilment.method === "pickup" ? "pickup" : "delivery"}.</>}
      </p>
    );
  }
  if (order.status === "Cancelled") return null;
  return (
    <form onSubmit={submit}>
      <p className="text-sm text-cocoa-600">
        Send <strong className="font-medium text-cocoa-900">{rs(due)}</strong> to lock your date:
      </p>
      <div className="mt-3 rounded-2xl border border-dashed border-gold-400/60 bg-cream p-4 text-sm text-cocoa-700">
        {order.payment.method === "bank" ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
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
          <p>
            {PAYMENT_LABELS[order.payment.method]}: <strong className="font-medium tabular-nums">{accounts[order.payment.method]?.number}</strong> ({accounts[order.payment.method]?.title})
          </p>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-cocoa-800/20 bg-white/60 px-4 py-3 text-sm text-cocoa-500 hover:border-rose-400">
          {busy && !proofUrl ? <Spinner /> : proofUrl ? <img src={assetUrl(proofUrl)} alt="" className="h-8 w-8 rounded object-cover" /> : <HiOutlinePhoto className="h-5 w-5 text-rose-500" />}
          {proofUrl ? "Screenshot attached" : "Upload screenshot"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
        </label>
        <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="or transaction ID (TID)" className="input" />
      </div>
      <button disabled={busy || (!proofUrl && !reference)} className="btn-rose mt-4 w-full sm:w-auto">
        {busy ? <Spinner /> : "I've sent the payment"}
      </button>
    </form>
  );
}

function ReviewForm({ order, query, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order.orderNumber}/review`, { rating, comment, ...query });
      toast.success(data.message);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="card p-6">
      <h3 className="text-2xl">How was your cake?</h3>
      <div className="mt-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} className={cls("text-3xl", n <= rating ? "text-gold-500" : "text-cocoa-200")} aria-label={`${n} stars`}>
            ★
          </button>
        ))}
      </div>
      <textarea required minLength={5} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} className="input mt-3" placeholder="Taste, look, delivery… we read every word." />
      <button disabled={busy} className="btn-primary mt-4">
        {busy ? <Spinner /> : "Share review"}
      </button>
    </form>
  );
}

export default function OrderPage() {
  const { ref } = useParams();
  const [params] = useSearchParams();
  const config = useConfig();
  const placed = params.get("placed") === "1";
  const phone = params.get("phone");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const query = { guestId: getGuestId(), ...(phone ? { phone } : {}) };
  useSeo({ title: order ? `Order ${order.orderNumber}` : "Your order", noindex: true });

  const load = useCallback(() => {
    api
      .get(`/orders/${ref}`, { params: { guestId: getGuestId(), ...(phone ? { phone } : {}) } })
      .then(({ data }) => setOrder(data))
      .catch((e) => setError(errorMessage(e)));
  }, [ref, phone]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  if (error) {
    return (
      <EmptyState title="We couldn't open that order" action={<Link to="/track" className="btn-primary">Track with your phone number</Link>}>
        {error}. If you ordered on another device, look it up with your order number and phone.
      </EmptyState>
    );
  }
  if (!order || !config) return <PageLoader />;

  const cancel = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/orders/${order.orderNumber}/cancel`, { reason, ...query });
      setOrder(data);
      setCancelOpen(false);
      toast.success("Your order has been cancelled");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const copy = () => {
    navigator.clipboard?.writeText(order.orderNumber);
    toast.success("Order number copied");
  };

  const f = order.fulfilment;
  const p = order.pricing;

  return (
    <div className="pb-20">
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-12 pt-12">
        <Sprinkles />
        <div className="container-page relative text-center">
          {placed && (
            <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-cream shadow-lift">
              <CakeMark className="h-12 w-12" />
            </motion.div>
          )}
          <p className="eyebrow">{placed ? "Order placed" : "Your order"}</p>
          <h1 className="mt-3 text-display-md">{placed ? <>Thank you, {order.customer.name.split(" ")[0]}! <span className="script mt-3 block">We're on it.</span></> : `Order ${order.orderNumber}`}</h1>
          <button onClick={copy} className="mt-4 inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm font-medium tabular-nums text-cocoa-800 shadow-soft">
            {order.orderNumber} <HiOutlineClipboard className="text-cocoa-400" />
          </button>
          {placed && <p className="mx-auto mt-4 max-w-md text-sm text-cocoa-500">Save your order number. You can track it any time from this page or with your phone number on the Track page.</p>}
        </div>
      </section>

      <div className="container-page mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="card p-6 sm:p-8">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-2xl">Status</h2>
              <span className="badge bg-blush-100 text-rose-600">{order.status}</span>
            </div>
            <Timeline order={order} />
          </section>

          {order.requiresAdvance || order.payment.method !== "cod" ? (
            <section className="card p-6 sm:p-8">
              <h2 className="mb-4 flex items-center gap-2 text-2xl">
                <HiOutlineCreditCard className="text-rose-500" /> Payment
              </h2>
              <PaymentPanel order={order} config={config} query={query} onUpdated={setOrder} />
            </section>
          ) : null}

          {order.finishedPhotos?.length > 0 && (
            <section className="card p-6 sm:p-8">
              <h2 className="text-2xl">Your cake is ready ✨</h2>
              <p className="mt-1 text-sm text-cocoa-500">A sneak peek, straight from Khansa's kitchen.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {order.finishedPhotos.map((url) => (
                  <button key={url} onClick={() => setLightbox(url)} className="overflow-hidden rounded-2xl">
                    <Img src={url} alt="Your finished cake" className="aspect-square w-full object-cover transition hover:scale-105" />
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="card p-6 sm:p-8">
            <h2 className="text-2xl">Items</h2>
            <ul className="mt-5 divide-y divide-cocoa-800/[.07]">
              {order.items.map((i, n) => (
                <li key={n} className="flex gap-4 py-4">
                  <Img src={i.image} alt="" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-3 font-medium text-cocoa-800">
                      <span>
                        {i.quantity > 1 && `${i.quantity} × `}
                        {i.name}
                      </span>
                      <span className="tabular-nums">{rs(i.lineTotal)}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-cocoa-500">{i.details?.join(" · ")}</p>
                    {i.addons?.length > 0 && <p className="mt-1 text-xs text-rose-600">+ {i.addons.map((a) => a.name).join(", ")}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {order.status === "Delivered" && !order.reviewed && <ReviewForm order={order} query={query} onDone={load} />}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:self-start">
          <section className="card space-y-4 p-6 text-sm">
            <p className="flex gap-3">
              <HiOutlineCalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>
                <span className="block font-medium text-cocoa-800">{longDate(f.date)}</span>
                <span className="text-cocoa-500">{f.slot?.label}</span>
              </span>
            </p>
            <p className="flex gap-3">
              <HiOutlineMapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>
                {f.method === "pickup" ? (
                  <>
                    <span className="block font-medium text-cocoa-800">Pickup</span>
                    <span className="text-cocoa-500">{config.delivery.pickup.note}</span>
                  </>
                ) : (
                  <>
                    <span className="block font-medium text-cocoa-800">{f.zone}</span>
                    <span className="text-cocoa-500">
                      {f.address}
                      {f.landmark && ` · ${f.landmark}`}
                    </span>
                  </>
                )}
                {f.recipientName && <span className="mt-1 block text-cocoa-500">For {f.recipientName}{f.recipientPhone && ` · ${formatPhone(f.recipientPhone)}`}</span>}
              </span>
            </p>
            <p className="flex gap-3">
              <HiOutlineClock className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span className="text-cocoa-500">Placed {new Date(order.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
            </p>
          </section>

          <section className="card p-6 text-sm">
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-cocoa-500">Items</dt>
                <dd className="tabular-nums">{rs(p.itemsTotal)}</dd>
              </div>
              {p.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-cocoa-500">Delivery</dt>
                  <dd className="tabular-nums">{rs(p.deliveryFee)}</dd>
                </div>
              )}
              {p.slotFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-cocoa-500">Slot</dt>
                  <dd className="tabular-nums">{rs(p.slotFee)}</dd>
                </div>
              )}
              {p.discount > 0 && (
                <div className="flex justify-between text-[#2f855a]">
                  <dt>Discount {p.couponCode && `(${p.couponCode})`}</dt>
                  <dd className="tabular-nums">−{rs(p.discount)}</dd>
                </div>
              )}
              {p.adjustment?.amount ? (
                <div className="flex justify-between">
                  <dt className="text-cocoa-500">Adjustment{p.adjustment.note && ` · ${p.adjustment.note}`}</dt>
                  <dd className="tabular-nums">{rs(p.adjustment.amount)}</dd>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between border-t border-cocoa-800/10 pt-3">
                <dt className="font-medium text-cocoa-800">Total</dt>
                <dd className="font-display text-2xl tabular-nums">{rs(p.total)}</dd>
              </div>
              <div className="flex justify-between text-xs text-cocoa-500">
                <dt>{PAYMENT_LABELS[order.payment.method]} · {PAYMENT_STATUS_LABELS[order.payment.status]}</dt>
                <dd className="tabular-nums">Balance {rs(order.balanceDue)}</dd>
              </div>
            </dl>
          </section>

          <div className="flex flex-col gap-2">
            <a href={waLink(config.brand.whatsapp, orderMessage(order))} target="_blank" rel="noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1fb257]">
              <FaWhatsapp /> Message Khansa about this order
            </a>
            {order.canCancel && (
              <button onClick={() => setCancelOpen(true)} className="py-2 text-xs text-cocoa-400 hover:text-rose-600">
                Cancel this order
              </button>
            )}
          </div>
        </aside>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel order?">
        <div className="p-6">
          <p className="text-sm text-cocoa-600">{config.policies.cancellation}</p>
          <Field label="Reason (optional)" className="mt-4">
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => setCancelOpen(false)} className="btn-ghost">
              Keep my order
            </button>
            <button onClick={cancel} disabled={busy} className="btn-rose">
              {busy ? <Spinner /> : "Yes, cancel it"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title="Your cake" size="max-w-2xl">
        {lightbox && <img src={assetUrl(lightbox)} alt="Your finished cake" className="w-full" />}
      </Modal>
    </div>
  );
}
