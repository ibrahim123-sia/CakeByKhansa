import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  HiArrowLeft,
  HiOutlinePrinter,
  HiOutlinePhoto,
  HiOutlineTrash,
  HiOutlineTruck,
  HiOutlineShoppingBag,
  HiOutlineGift,
  HiCheck,
  HiOutlineCalendarDays,
  HiOutlineSparkles,
} from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import api, { assetUrl, errorMessage, uploadImage } from "../lib/api";
import { waLink } from "../lib/whatsapp";
import { Img, Modal, Spinner } from "../components/ui";
import { cls, formatPhone, longDate, prettyDate, rs, timeAgo, ORDER_STEPS, PAYMENT_LABELS } from "../lib/format";
import { ConfirmDialog, ErrorNote, Panel, PaymentBadge, SkeletonRows, StatusBadge, useAdminData } from "./shared";

const NEXT_LABEL = {
  Received: "Confirm order",
  Confirmed: "Start baking",
  Baking: "Mark ready",
  Ready: "Out for delivery",
  "Out for delivery": "Mark delivered",
};

function templates(order, siteUrl) {
  const first = order.customer.name.split(" ")[0];
  const track = `${siteUrl}/track?order=${order.orderNumber}`;
  const date = `${prettyDate(order.fulfilment.date)} (${order.fulfilment.slot?.label})`;
  const list = [
    { label: "Order received", text: `Assalam o Alaikum ${first}! Thank you for your order ${order.orderNumber} with Cake By Khansa 🎂 It's booked for ${date}. Total: ${rs(order.pricing.total)}.${order.pricing.advanceDue && !["advance_paid", "paid"].includes(order.payment.status) ? ` Please send the advance of ${rs(order.pricing.advanceDue)} to confirm your date.` : ""}\n${track}` },
    { label: "Confirmed", text: `Hi ${first}, your order ${order.orderNumber} is confirmed for ${date}. JazakAllah! We'll share a photo before it leaves.` },
    { label: "Payment reminder", text: `Hi ${first}, a gentle reminder to send the advance of ${rs(order.pricing.advanceDue || order.pricing.total)} for order ${order.orderNumber} so we can lock your date. Please share the screenshot here or upload it on your order page: ${track}` },
    { label: "Ready / photo", text: `Hi ${first}! Your cake is ready 💕 Here's a photo before it goes out. ${order.fulfilment.method === "pickup" ? "You can pick it up in your slot." : "It'll be on its way in your slot."}` },
    { label: "Out for delivery", text: `Hi ${first}, your order ${order.orderNumber} is on its way! Please keep the cake flat and refrigerate it if you're not serving soon.` },
    { label: "Thank you / review", text: `Hi ${first}, we hope everyone loved the cake! 🥰 We'd be so grateful for a quick review: ${track}` },
  ];
  return list;
}

function Lightbox({ src, onClose }) {
  return (
    <Modal open={Boolean(src)} onClose={onClose} title="Photo" size="max-w-3xl">
      {src && (
        <a href={src} target="_blank" rel="noreferrer" className="block bg-cocoa-900/5 p-3">
          <img src={src} alt="" className="mx-auto max-h-[75dvh] rounded-2xl object-contain" />
        </a>
      )}
    </Modal>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-cocoa-500">{label}</span>
      <span className="text-right text-cocoa-800">{children}</span>
    </div>
  );
}

function Stepper({ status }) {
  const index = ORDER_STEPS.indexOf(status);
  return (
    <ol className="flex items-center gap-1 overflow-x-auto pb-1">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} className="flex flex-1 items-center gap-1">
          <div className="flex min-w-[64px] flex-col items-center gap-1.5 text-center">
            <span className={cls("flex h-7 w-7 items-center justify-center rounded-full text-[11px] transition-colors", i < index ? "bg-rose-500 text-white" : i === index ? "bg-cocoa-800 text-cream ring-4 ring-rose-500/15" : "bg-cocoa-800/[.06] text-cocoa-400")}>
              {i < index ? <HiCheck /> : i + 1}
            </span>
            <span className={cls("text-[10.5px] leading-tight", i <= index ? "text-cocoa-700" : "text-cocoa-400")}>{step}</span>
          </div>
          {i < ORDER_STEPS.length - 1 && <span className={cls("mb-5 h-px flex-1", i < index ? "bg-rose-400" : "bg-cocoa-800/10")} />}
        </li>
      ))}
    </ol>
  );
}

function CustomSpec({ custom, onPhoto }) {
  return (
    <div className="mt-3 rounded-2xl bg-blush-50 p-4 text-sm">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[.14em] text-rose-600">
        <HiOutlineSparkles /> Custom design
      </p>
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {[
          ["Occasion", custom.occasionName],
          ["Style", `${custom.styleName}${custom.tiers > 1 ? ` · ${custom.tiers} tiers` : ""}`],
          ["Weight / shape", `${custom.weightLb} lb · ${custom.shape}`],
          ["Flavour", `${custom.flavourName}${custom.eggless ? " · eggless" : ""}`],
          ["Finish", custom.finish !== "smooth" ? custom.finish : null],
          ["Topper", custom.topper !== "none" ? custom.topper : null],
          ["Figures", custom.figurines || null],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-28 shrink-0 text-cocoa-400">{k}</dt>
              <dd className="capitalize text-cocoa-800">{v}</dd>
            </div>
          ))}
      </dl>
      {custom.colours?.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <span className="w-28 shrink-0 text-cocoa-400">Colours</span>
          {custom.colours.map((c) => (
            <span key={c} title={c} className="h-6 w-6 rounded-full border border-white shadow-soft" style={{ background: c }} />
          ))}
        </div>
      )}
      {custom.theme && (
        <p className="mt-3 rounded-xl bg-white/70 p-3 text-cocoa-700">
          <span className="text-cocoa-400">Theme: </span>
          {custom.theme}
        </p>
      )}
      {(custom.messageOnCake || custom.messageOnBoard) && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {custom.messageOnCake && (
            <p className="rounded-xl border border-dashed border-rose-300 bg-white/70 p-3 font-display text-lg text-cocoa-800">
              <span className="block font-sans text-[10px] uppercase tracking-[.14em] text-cocoa-400">On the cake</span>“{custom.messageOnCake}”
            </p>
          )}
          {custom.messageOnBoard && (
            <p className="rounded-xl border border-dashed border-rose-300 bg-white/70 p-3 font-display text-lg text-cocoa-800">
              <span className="block font-sans text-[10px] uppercase tracking-[.14em] text-cocoa-400">On the board</span>“{custom.messageOnBoard}”
            </p>
          )}
        </div>
      )}
      {custom.notes && <p className="mt-3 text-cocoa-600">Notes: {custom.notes}</p>}
      {custom.referenceImages?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {custom.referenceImages.map((url) => (
            <button key={url} onClick={() => onPhoto(assetUrl(url))} className="h-20 w-20 overflow-hidden rounded-xl border border-white shadow-soft">
              <Img src={url} alt="Reference" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { data: order, setData: setOrder, error, loading, reload } = useAdminData(`/admin/orders/${id}`);
  const { data: settings } = useAdminData("/admin/settings");
  const [busy, setBusy] = useState("");
  const [photo, setPhoto] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [notes, setNotes] = useState("");
  const [adjust, setAdjust] = useState({ amount: "", note: "" });
  const [advance, setAdvance] = useState("");
  const [reschedule, setReschedule] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (order) {
      setNotes(order.adminNotes || "");
      setAdvance(String(order.pricing.advanceDue || Math.round(order.pricing.total / 2)));
    }
  }, [order?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (key, request, success) => {
    setBusy(key);
    try {
      const { data } = await request();
      setOrder(data);
      if (success) toast.success(success);
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setBusy("");
    }
  };

  if (error) return <ErrorNote message={error} onRetry={reload} />;
  if (loading && !order) return <SkeletonRows rows={4} className="h-40" />;
  if (!order) return null;

  const base = `/admin/orders/${order._id}`;
  const setStatus = (status, note) => act("status", () => api.patch(`${base}/status`, { status, note }), `Marked as ${status.toLowerCase()}`);
  const next = ORDER_STEPS[ORDER_STEPS.indexOf(order.status) + 1];
  const f = order.fulfilment;
  const p = order.pricing;
  const paid = order.payment.amountPaid || 0;
  const balance = Math.max(p.total - paid, 0);
  const cancelled = order.status === "Cancelled";
  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";

  const uploadFinished = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("photo");
    try {
      const url = await uploadImage(file, { folder: "finished", admin: true });
      const { data } = await api.post(`${base}/photos`, { url });
      setOrder(data);
      toast.success("Photo added. The customer can see it on their order page.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <div className="print:hidden">
        <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-xs text-cocoa-500 hover:text-cocoa-800">
          <HiArrowLeft /> All orders
        </Link>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-4xl leading-none sm:text-5xl">{order.orderNumber}</h1>
              <StatusBadge status={order.status} />
              {order.sample && <span className="badge bg-cocoa-800/[.06] text-cocoa-500">Sample</span>}
            </div>
            <p className="mt-2 text-xs text-cocoa-400">
              Placed {timeAgo(order.createdAt)} via {order.source} · {new Date(order.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => window.print()} className="btn-outline btn-sm">
              <HiOutlinePrinter /> Kitchen ticket
            </button>
            <a href={waLink(order.customer.phone, templates(order, siteUrl)[0].text)} target="_blank" rel="noreferrer" className="btn btn-sm bg-[#25D366] text-white hover:bg-[#1eb457]">
              <FaWhatsapp /> WhatsApp
            </a>
          </div>
        </div>

        {!cancelled && (
          <Panel className="mt-6" bodyClass="p-5 sm:p-6">
            <Stepper status={order.status} />
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-cocoa-800/[.06] pt-5">
              {next && (
                <button disabled={busy === "status"} onClick={() => setStatus(next)} className="btn-primary btn-sm">
                  {busy === "status" ? <Spinner /> : NEXT_LABEL[order.status] || `Mark ${next}`}
                </button>
              )}
              <select value="" onChange={(e) => e.target.value && setStatus(e.target.value)} className="input w-auto py-2 text-xs" aria-label="Set status">
                <option value="">Set status…</option>
                {ORDER_STEPS.filter((s) => s !== order.status).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button onClick={() => setCancelOpen(true)} className="btn-ghost btn-sm ml-auto text-rose-600">
                Cancel order
              </button>
            </div>
          </Panel>
        )}
        {cancelled && (
          <div className="mt-6 rounded-3xl border border-cocoa-800/10 bg-cocoa-800/[.03] p-5 text-sm text-cocoa-600">
            This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : "."}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Panel title={`Items (${order.items.length})`}>
              <ul className="divide-y divide-cocoa-800/[.06]">
                {order.items.map((item, i) => (
                  <li key={i} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex gap-4">
                      <button onClick={() => item.image && setPhoto(assetUrl(item.image))} className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-blush-100">
                        {item.image && <Img src={item.image} alt="" className="h-full w-full object-cover" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-xl leading-tight text-cocoa-800">
                              {item.quantity > 1 && <span className="text-rose-500">{item.quantity}× </span>}
                              {item.name}
                            </p>
                            {item.slug && (
                              <Link to={`/cakes/${item.slug}`} target="_blank" className="text-[11px] text-cocoa-400 hover:text-rose-600">
                                View on menu ↗
                              </Link>
                            )}
                          </div>
                          <span className="shrink-0 text-sm tabular-nums text-cocoa-800">{rs(item.lineTotal)}</span>
                        </div>
                        {item.kind === "product" && (
                          <ul className="mt-2 space-y-0.5 text-sm text-cocoa-600">
                            {item.details.map((d) => (
                              <li key={d} className={cls(d.startsWith("Message") && "font-medium text-rose-700")}>
                                · {d}
                              </li>
                            ))}
                          </ul>
                        )}
                        {item.photoUrl && (
                          <button onClick={() => setPhoto(assetUrl(item.photoUrl))} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-cocoa-800/10 p-1.5 pr-3 text-xs text-cocoa-600 hover:border-rose-300">
                            <Img src={item.photoUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /> Photo for print
                          </button>
                        )}
                        {item.addons?.length > 0 && (
                          <p className="mt-2 text-xs text-rose-600">
                            Add-ons: {item.addons.map((a) => `${a.qty > 1 ? `${a.qty}× ` : ""}${a.name} (${rs(a.price * a.qty)})`).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                    {item.kind === "custom" && item.custom && <CustomSpec custom={item.custom} onPhoto={setPhoto} />}
                  </li>
                ))}
              </ul>
              {order.customerNote && (
                <p className="mt-4 rounded-2xl bg-gold-200/40 p-4 text-sm text-cocoa-700">
                  <span className="font-medium">Customer note: </span>
                  {order.customerNote}
                </p>
              )}
            </Panel>

            <Panel
              title="Finished cake photos"
              action={
                <>
                  <input ref={fileRef} type="file" accept="image/*" onChange={uploadFinished} className="hidden" />
                  <button disabled={busy === "photo"} onClick={() => fileRef.current?.click()} className="btn-outline btn-sm">
                    {busy === "photo" ? <Spinner /> : <HiOutlinePhoto />} Add photo
                  </button>
                </>
              }
            >
              {order.finishedPhotos.length === 0 ? (
                <p className="text-sm text-cocoa-400">Share a photo before dispatch. It appears on the customer's order page, which builds a lot of trust.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {order.finishedPhotos.map((url) => (
                    <div key={url} className="group relative h-28 w-28 overflow-hidden rounded-2xl">
                      <button onClick={() => setPhoto(assetUrl(url))} className="h-full w-full">
                        <Img src={url} alt="Finished cake" className="h-full w-full object-cover" />
                      </button>
                      <button
                        onClick={() => act("photo", () => api.delete(`${base}/photos`, { data: { url } }), "Photo removed")}
                        className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-rose-600 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100"
                        aria-label="Remove photo"
                      >
                        <HiOutlineTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="Kitchen notes" action={<span className="text-[11px] text-cocoa-400">Only you can see these</span>}>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="input resize-y" placeholder="e.g. Use the gold board, name spelt 'Zimal' with one m" />
              <div className="mt-3 flex justify-end">
                <button disabled={busy === "notes" || notes === (order.adminNotes || "")} onClick={() => act("notes", () => api.patch(base, { adminNotes: notes }), "Notes saved")} className="btn-primary btn-sm">
                  {busy === "notes" ? <Spinner /> : "Save notes"}
                </button>
              </div>
            </Panel>

            <Panel title="History">
              <ol className="relative space-y-4 border-l border-cocoa-800/10 pl-5">
                {[...order.statusHistory].reverse().map((h, i) => (
                  <li key={i} className="relative">
                    <span className={cls("absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-cream", i === 0 ? "bg-rose-500" : "bg-cocoa-300")} />
                    <p className="text-sm text-cocoa-800">
                      {h.status}
                      {h.note && <span className="text-cocoa-500"> · {h.note}</span>}
                    </p>
                    <p className="text-[11px] text-cocoa-400">{new Date(h.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title={f.method === "pickup" ? "Pickup" : "Delivery"} action={!cancelled && <button onClick={() => setReschedule({ date: f.date, slotId: f.slot?.id })} className="text-xs text-rose-600 hover:underline">Reschedule</button>}>
              <div className="flex items-center gap-3 rounded-2xl bg-blush-50 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-rose-500 shadow-soft">{f.method === "pickup" ? <HiOutlineShoppingBag className="h-5 w-5" /> : <HiOutlineTruck className="h-5 w-5" />}</span>
                <div>
                  <p className="font-display text-xl leading-tight text-cocoa-900">{longDate(f.date)}</p>
                  <p className="text-xs text-cocoa-500">{f.slot?.label}</p>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-sm">
                <p className="font-medium text-cocoa-800">{order.customer.name}</p>
                <a href={`tel:+${order.customer.phone}`} className="block text-cocoa-600 hover:text-rose-600">
                  {formatPhone(order.customer.phone)}
                </a>
                {order.customer.email && <p className="text-cocoa-500">{order.customer.email}</p>}
                {f.method === "delivery" && (
                  <div className="pt-3 text-cocoa-700">
                    <p className="text-xs uppercase tracking-[.14em] text-cocoa-400">{f.zone}</p>
                    <p className="mt-1">{f.address}</p>
                    {f.landmark && <p className="text-cocoa-500">Near {f.landmark}</p>}
                    {f.address && (
                      <a href={`https://www.google.com/maps/search/${encodeURIComponent(`${f.address}, ${f.zone}, Karachi`)}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-rose-600 hover:underline">
                        Open in Maps ↗
                      </a>
                    )}
                  </div>
                )}
                {(f.recipientName || f.giftNote) && (
                  <div className="mt-3 rounded-2xl border border-dashed border-gold-400/50 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gold-600">
                      <HiOutlineGift /> Gift
                    </p>
                    {f.recipientName && (
                      <p className="mt-1">
                        For {f.recipientName}
                        {f.recipientPhone && ` · ${formatPhone(f.recipientPhone)}`}
                      </p>
                    )}
                    {f.giftNote && <p className="mt-1 italic text-cocoa-600">“{f.giftNote}”</p>}
                  </div>
                )}
              </div>
            </Panel>

            <Panel title="Payment" action={<PaymentBadge status={order.payment.status} />}>
              <Row label="Method">{PAYMENT_LABELS[order.payment.method]}</Row>
              {order.requiresAdvance && <Row label="Advance due">{rs(p.advanceDue)}</Row>}
              <Row label="Received">{rs(paid)}</Row>
              <Row label="Balance">
                <strong className="font-medium">{rs(balance)}</strong>
              </Row>
              {order.payment.reference && <Row label="Transaction ID">{order.payment.reference}</Row>}
              {order.payment.proofUrl && (
                <button onClick={() => setPhoto(assetUrl(order.payment.proofUrl))} className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-gold-400/40 bg-gold-200/30 p-2 pr-4 text-left text-sm transition hover:bg-gold-200/60">
                  <Img src={order.payment.proofUrl} alt="Payment screenshot" className="h-14 w-14 rounded-xl object-cover" />
                  <span>
                    <span className="block font-medium text-cocoa-800">Payment screenshot</span>
                    <span className="text-xs text-cocoa-500">Tap to view full size</span>
                  </span>
                </button>
              )}
              {!cancelled && order.payment.method !== "cod" && order.payment.status !== "paid" && (
                <div className="mt-4 space-y-2 border-t border-cocoa-800/[.06] pt-4">
                  <label className="field-label" htmlFor="advance">
                    Amount received
                  </label>
                  <div className="flex gap-2">
                    <input id="advance" type="number" min="0" value={advance} onChange={(e) => setAdvance(e.target.value)} className="input py-2" />
                    <button disabled={busy === "pay"} onClick={() => act("pay", () => api.patch(`${base}/payment`, { status: "advance_paid", amount: Number(advance) }), "Advance recorded")} className="btn-primary btn-sm shrink-0">
                      Advance in
                    </button>
                  </div>
                </div>
              )}
              {!cancelled && order.payment.status !== "paid" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={busy === "pay"} onClick={() => act("pay", () => api.patch(`${base}/payment`, { status: "paid" }), "Marked fully paid")} className="btn-outline btn-sm">
                    Fully paid
                  </button>
                  {order.payment.status === "proof_submitted" && (
                    <button disabled={busy === "pay"} onClick={() => act("pay", () => api.patch(`${base}/payment`, { status: "unpaid" }), "Proof rejected")} className="btn-ghost btn-sm text-rose-600">
                      Reject proof
                    </button>
                  )}
                </div>
              )}
            </Panel>

            <Panel title="Price">
              <Row label="Items">{rs(p.itemsTotal)}</Row>
              {p.deliveryFee > 0 && <Row label={`Delivery · ${f.zone}`}>{rs(p.deliveryFee)}</Row>}
              {p.slotFee > 0 && <Row label="Slot">{rs(p.slotFee)}</Row>}
              {p.discount > 0 && <Row label={`Discount${p.couponCode ? ` · ${p.couponCode}` : ""}`}>−{rs(p.discount)}</Row>}
              {p.adjustment?.amount ? <Row label={`Adjustment${p.adjustment.note ? ` · ${p.adjustment.note}` : ""}`}>{p.adjustment.amount > 0 ? "+" : "−"}{rs(Math.abs(p.adjustment.amount))}</Row> : null}
              <div className="mt-2 flex justify-between border-t border-cocoa-800/[.08] pt-3">
                <span className="text-sm text-cocoa-600">Total</span>
                <span className="font-display text-2xl tabular-nums text-cocoa-900">{rs(p.total)}</span>
              </div>
              {!cancelled && (
                <details className="group mt-4 rounded-2xl bg-cream-100/70 p-3 text-sm">
                  <summary className="cursor-pointer list-none text-xs font-medium text-cocoa-600">Adjust price (extra detail, discount)…</summary>
                  <div className="mt-3 space-y-2">
                    <input type="number" value={adjust.amount} onChange={(e) => setAdjust({ ...adjust, amount: e.target.value })} placeholder="e.g. 800 or -500" className="input py-2" aria-label="Adjustment amount" />
                    <input value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} placeholder="Reason (customer can see it)" className="input py-2" aria-label="Adjustment reason" />
                    <button
                      disabled={busy === "adjust" || adjust.amount === ""}
                      onClick={async () => {
                        if (await act("adjust", () => api.patch(`${base}/adjust`, { amount: Number(adjust.amount), note: adjust.note }), "Price updated")) setAdjust({ amount: "", note: "" });
                      }}
                      className="btn-primary btn-sm w-full"
                    >
                      Apply adjustment
                    </button>
                    <p className="text-[11px] text-cocoa-400">Replaces any earlier adjustment. Let the customer know on WhatsApp.</p>
                  </div>
                </details>
              )}
            </Panel>

            <Panel title="Message the customer" bodyClass="p-3">
              <ul>
                {templates(order, siteUrl).map((t) => (
                  <li key={t.label}>
                    <a href={waLink(order.customer.phone, t.text)} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-cocoa-700 transition hover:bg-blush-50">
                      {t.label}
                      <FaWhatsapp className="text-[#25D366]" />
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>

      {/* Print-only kitchen ticket */}
      <div className="hidden font-sans text-black print:block">
        <h1 className="font-display text-3xl">Cake By Khansa · {order.orderNumber}</h1>
        <p className="mt-1 text-lg">
          {f.method === "pickup" ? "PICKUP" : "DELIVERY"} — {longDate(f.date)}, {f.slot?.label}
        </p>
        <p className="mt-1">
          {order.customer.name} · {formatPhone(order.customer.phone)}
          {f.method === "delivery" && ` · ${f.zone}: ${f.address}${f.landmark ? ` (near ${f.landmark})` : ""}`}
        </p>
        <hr className="my-3 border-black" />
        {order.items.map((item, i) => (
          <div key={i} className="mb-3">
            <p className="text-lg font-semibold">
              {item.quantity} × {item.name}
            </p>
            <ul className="ml-4 list-disc">
              {item.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
              {item.addons?.map((a) => (
                <li key={a.id}>
                  Add-on: {a.qty} × {a.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {order.customerNote && <p>Customer note: {order.customerNote}</p>}
        {order.adminNotes && <p>Kitchen notes: {order.adminNotes}</p>}
        {(f.recipientName || f.giftNote) && <p>Gift: {[f.recipientName, f.giftNote].filter(Boolean).join(" — ")}</p>}
        <hr className="my-3 border-black" />
        <p>
          Total {rs(p.total)} · Paid {rs(paid)} · <strong>Collect {rs(balance)}</strong> ({PAYMENT_LABELS[order.payment.method]})
        </p>
      </div>

      <Lightbox src={photo} onClose={() => setPhoto(null)} />

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        confirmLabel="Cancel order"
        busy={busy === "status"}
        onClose={() => setCancelOpen(false)}
        onConfirm={async () => {
          if (await setStatus("Cancelled", cancelReason || "Cancelled by Cake By Khansa")) {
            setCancelOpen(false);
            setCancelReason("");
          }
        }}
      >
        <p>The date is freed up for other orders. Refund any advance yourself and let the customer know.</p>
        <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason (optional)" className="input mt-3" aria-label="Cancellation reason" />
      </ConfirmDialog>

      <Modal open={Boolean(reschedule)} onClose={() => setReschedule(null)} title="Reschedule" size="max-w-md">
        {reschedule && (
          <div className="space-y-4 p-6">
            <label className="block">
              <span className="field-label">Delivery date</span>
              <input type="date" value={reschedule.date} onChange={(e) => setReschedule({ ...reschedule, date: e.target.value })} className="input" />
            </label>
            <label className="block">
              <span className="field-label">Time slot</span>
              <select value={reschedule.slotId || ""} onChange={(e) => setReschedule({ ...reschedule, slotId: e.target.value })} className="input">
                {(settings?.delivery?.slots || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="flex items-start gap-2 text-xs text-cocoa-500">
              <HiOutlineCalendarDays className="mt-0.5 shrink-0" /> Capacity isn't checked when you move an order yourself. Check the kitchen calendar first.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setReschedule(null)} className="btn-ghost btn-sm">
                Close
              </button>
              <button
                disabled={busy === "move"}
                onClick={async () => {
                  if (await act("move", () => api.patch(base, { date: reschedule.date, slotId: reschedule.slotId }), "Order rescheduled")) setReschedule(null);
                }}
                className="btn-primary btn-sm"
              >
                {busy === "move" ? <Spinner /> : "Save"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
