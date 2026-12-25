import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { HiArrowRight, HiOutlineCalendarDays, HiOutlineShoppingBag, HiCheck } from "react-icons/hi2";
import { Img, Spinner } from "../ui";
import { openCart } from "../../store/slices";
import { respondToAction, sendAgentMessage } from "../../store/agentSlice";
import { rs, PAYMENT_LABELS } from "../../lib/format";

export function ProductsCard({ cards }) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
      {cards.map((p) => (
        <Link key={p.slug} to={`/cakes/${p.slug}`} className="group w-40 shrink-0 overflow-hidden rounded-2xl border border-cocoa-800/[.07] bg-white">
          <div className="aspect-[4/3] overflow-hidden bg-blush-100">
            <Img src={p.image} alt={p.name} className="h-full w-full object-cover transition group-hover:scale-105" />
          </div>
          <div className="p-2.5">
            <p className="line-clamp-2 font-display text-[15px] leading-tight text-cocoa-800">{p.name}</p>
            <p className="mt-1 text-[11px] text-cocoa-500">from {rs(p.fromPrice)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function QuoteCard({ title, price, breakdown, serves, advance, noticeDays }) {
  return (
    <div className="rounded-2xl border border-gold-300/60 bg-cream p-4">
      <p className="text-[10px] uppercase tracking-[.18em] text-cocoa-400">Custom cake quote</p>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <p className="font-display text-lg text-cocoa-800">{title}</p>
        <p className="font-display text-2xl tabular-nums text-cocoa-900">{rs(price)}</p>
      </div>
      <ul className="mt-2 space-y-0.5 text-[11px] text-cocoa-500">
        {breakdown.map((b) => (
          <li key={b.label} className="flex justify-between gap-2">
            <span>{b.label}</span>
            <span className="tabular-nums">{rs(b.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-cocoa-500">
        Serves {serves} · {noticeDays} days notice · advance {rs(advance)}
      </p>
      <Link to="/custom-cake" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-rose-600">
        Fine-tune it in the cake builder <HiArrowRight />
      </Link>
    </div>
  );
}

export function DatesCard({ dates }) {
  const dispatch = useDispatch();
  const streaming = useSelector((s) => s.agent.streaming);
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-[11px] text-cocoa-500">
        <HiOutlineCalendarDays className="text-rose-500" /> Open dates
      </p>
      <div className="flex flex-wrap gap-1.5">
        {dates.map((d) => (
          <button key={d.date} disabled={streaming} onClick={() => dispatch(sendAgentMessage(`${d.label} works for me`))} className="chip bg-white px-3 py-1 text-[11px]">
            {d.label}
            {d.limited && <span className="h-1 w-1 rounded-full bg-gold-500" />}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BoxCard() {
  const dispatch = useDispatch();
  const cart = useSelector((s) => s.cart.data);
  if (!cart.lines.length) return <p className="text-xs text-cocoa-400">Your box is empty.</p>;
  return (
    <div className="rounded-2xl border border-cocoa-800/[.07] bg-white p-3">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-medium text-cocoa-700">
          <HiOutlineShoppingBag className="text-rose-500" /> Your box · {cart.itemCount}
        </p>
        <p className="text-sm font-medium tabular-nums">{rs(cart.itemsTotal)}</p>
      </div>
      <ul className="mt-2 space-y-1.5">
        {cart.lines.slice(0, 4).map((l) => (
          <li key={l.lineId} className="flex items-center gap-2 text-[11px] text-cocoa-600">
            <Img src={l.image} alt="" className="h-8 w-8 rounded-lg object-cover" />
            <span className="min-w-0 flex-1 truncate">
              {l.quantity > 1 && `${l.quantity} × `}
              {l.name}
            </span>
            <span className="tabular-nums">{rs(l.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <button onClick={() => dispatch(openCart())} className="btn-outline btn-sm flex-1 py-1.5">
          View box
        </button>
        <Link to="/checkout" className="btn-primary btn-sm flex-1 py-1.5">
          Checkout
        </Link>
      </div>
    </div>
  );
}

export function ConfirmCard({ kind, summary, live }) {
  const dispatch = useDispatch();
  const loading = useSelector((s) => s.agent.actionLoading);
  if (kind === "cancel") {
    return (
      <div className="rounded-2xl border border-rose-300 bg-white p-4 text-xs">
        <p className="font-medium text-cocoa-800">Cancel order {summary.orderNumber}?</p>
        <p className="mt-1 text-cocoa-500">
          {summary.date} · {rs(summary.total)}
        </p>
        {live && (
          <div className="mt-3 flex gap-2">
            <button disabled={loading} onClick={() => dispatch(respondToAction("confirm"))} className="btn-rose btn-sm flex-1 py-1.5">
              {loading ? <Spinner className="h-3 w-3" /> : "Yes, cancel"}
            </button>
            <button disabled={loading} onClick={() => dispatch(respondToAction("cancel"))} className="btn-outline btn-sm flex-1 py-1.5">
              Keep order
            </button>
          </div>
        )}
      </div>
    );
  }
  const f = summary.fulfilment;
  return (
    <div className="overflow-hidden rounded-2xl border border-cocoa-800/10 bg-white text-xs">
      <div className="bg-cocoa-800 px-4 py-2.5 text-cream">
        <p className="text-[10px] uppercase tracking-[.18em] text-gold-300">Order summary</p>
        <p className="font-display text-base">
          {f.dateLabel} · {f.slot?.label}
        </p>
      </div>
      <div className="space-y-2 p-4">
        {summary.items.map((i, n) => (
          <div key={n} className="flex justify-between gap-2">
            <span className="text-cocoa-700">
              {i.quantity > 1 && `${i.quantity} × `}
              {i.name}
            </span>
            <span className="tabular-nums">{rs(i.lineTotal)}</span>
          </div>
        ))}
        <div className="border-t border-cocoa-800/10 pt-2 text-cocoa-500">
          {f.method === "pickup" ? "Pickup" : `${f.zone} · ${rs(summary.deliveryFee)}`}
          {summary.slotFee > 0 && ` · slot ${rs(summary.slotFee)}`}
          {summary.discount > 0 && ` · −${rs(summary.discount)}`}
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-medium text-cocoa-800">Total</span>
          <span className="font-display text-xl tabular-nums">{rs(summary.total)}</span>
        </div>
        <p className="text-cocoa-500">
          {PAYMENT_LABELS[summary.paymentMethod]}
          {summary.advanceDue > 0 && ` · pay ${rs(summary.advanceDue)} now`} · {summary.customer.name}
        </p>
        {live && (
          <div className="flex gap-2 pt-1">
            <button disabled={loading} onClick={() => dispatch(respondToAction("confirm"))} className="btn-rose btn-sm flex-1 py-2">
              {loading ? <Spinner className="h-3 w-3" /> : <><HiCheck /> Confirm order</>}
            </button>
            <button disabled={loading} onClick={() => dispatch(respondToAction("cancel"))} className="btn-outline btn-sm py-2">
              Change
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function OrderPlacedCard({ orderNumber, total, advanceDue, paymentMethod, date, slot }) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-blush-100 to-cream p-4 text-xs">
      <p className="flex items-center gap-1.5 font-medium text-[#2f855a]">
        <HiCheck /> Order placed
      </p>
      <p className="mt-1 font-display text-xl tabular-nums text-cocoa-900">{orderNumber}</p>
      <p className="text-cocoa-500">
        {date} · {slot} · {rs(total)}
      </p>
      {paymentMethod !== "cod" && advanceDue > 0 && <p className="mt-1 text-rose-600">Send {rs(advanceDue)} and upload the screenshot on your order page.</p>}
      <Link to={`/orders/${orderNumber}`} className="btn-primary btn-sm mt-3 w-full py-2">
        Open my order <HiArrowRight />
      </Link>
    </div>
  );
}
