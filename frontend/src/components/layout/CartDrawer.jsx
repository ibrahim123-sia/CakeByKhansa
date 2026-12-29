import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { HiMinus, HiPlus, HiOutlineTrash, HiOutlineCalendarDays, HiOutlineSparkles } from "react-icons/hi2";
import { Modal, EmptyState, Img, Price, Spinner } from "../ui";
import { closeCart, removeCartLine, updateCartLine } from "../../store/slices";
import { useConfig } from "../../hooks";
import { prettyDate, rs } from "../../lib/format";

const QUICK_ADDONS = ["candles", "card", "sparkler", "gajra"];

function earliest(leadHours) {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Math.ceil(leadHours / 24)));
  return d.toISOString().slice(0, 10);
}

export default function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const config = useConfig();
  const { data: cart, open, busy } = useSelector((s) => s.cart);
  const close = () => dispatch(closeCart());

  const run = async (action) => {
    const res = await dispatch(action);
    if (res.error) toast.error(res.payload?.message || "Couldn't update your box");
  };

  const firstCake = cart.lines.find((l) => l.weightLb > 0);
  const addonSuggestions = (config?.addons || []).filter((a) => QUICK_ADDONS.includes(a.id) && firstCake && !firstCake.addons.some((x) => x.id === a.id));

  return (
    <Modal open={open} onClose={close} title="Your box" side>
      <div className="flex h-full flex-col">
        {cart.lines.length === 0 ? (
          <EmptyState title="Your box is empty" action={<Link to="/menu" onClick={close} className="btn-primary">Browse the menu</Link>}>
            Pick something from the menu or design your own cake. We'll keep it here for you.
          </EmptyState>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-cocoa-800/[.07] px-6">
              <AnimatePresence initial={false}>
                {cart.lines.map((line) => (
                  <motion.li key={line.lineId} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className="flex gap-4 py-5">
                    <Link to={line.slug ? `/cakes/${line.slug}` : "/custom-cake"} onClick={close} className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-blush-100">
                      <Img src={line.image} alt={line.name} className="h-full w-full object-cover" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg leading-tight">{line.name}</h3>
                        <Price value={line.lineTotal} className="shrink-0 text-sm font-medium text-cocoa-800" />
                      </div>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-cocoa-500">{line.details.join(" · ")}</p>
                      {line.addons.length > 0 && <p className="mt-1 text-xs text-rose-600">+ {line.addons.map((a) => `${a.qty > 1 ? `${a.qty}× ` : ""}${a.name}`).join(", ")}</p>}
                      <div className="mt-3 flex items-center justify-between">
                        {line.kind === "product" ? (
                          <div className="flex items-center rounded-full border border-cocoa-800/10">
                            <button disabled={busy} onClick={() => run(updateCartLine({ lineId: line.lineId, quantity: line.quantity - 1 }))} className="p-2 text-cocoa-500 hover:text-cocoa-900" aria-label="Decrease quantity">
                              <HiMinus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm tabular-nums">{line.quantity}</span>
                            <button disabled={busy} onClick={() => run(updateCartLine({ lineId: line.lineId, quantity: line.quantity + 1 }))} className="p-2 text-cocoa-500 hover:text-cocoa-900" aria-label="Increase quantity">
                              <HiPlus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="badge bg-blush-100 text-rose-600">Custom design</span>
                        )}
                        <button onClick={() => run(removeCartLine(line.lineId))} className="inline-flex items-center gap-1 text-xs text-cocoa-400 hover:text-rose-600">
                          <HiOutlineTrash /> Remove
                        </button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
              {cart.problems.map((p) => (
                <li key={p.lineId} className="flex items-center justify-between gap-3 py-4 text-sm text-rose-600">
                  <span>{p.message}</span>
                  <button onClick={() => run(removeCartLine(p.lineId))} className="text-xs underline">
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            {addonSuggestions.length > 0 && (
              <div className="mx-6 mb-4 rounded-2xl bg-blush-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-cocoa-700">
                  <HiOutlineSparkles className="text-rose-500" /> Make it extra special
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {addonSuggestions.map((a) => (
                    <button key={a.id} disabled={busy} onClick={() => run(updateCartLine({ lineId: firstCake.lineId, addons: [...firstCake.addons.map(({ id, qty }) => ({ id, qty })), { id: a.id, qty: 1 }] }))} className="chip bg-white">
                      <HiPlus className="h-3 w-3" /> {a.name} · {rs(a.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="sticky bottom-0 border-t border-cocoa-800/10 bg-cream px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-cocoa-500">Subtotal</span>
                <Price value={cart.itemsTotal} className="font-display text-2xl text-cocoa-900" />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-cocoa-500">
                <HiOutlineCalendarDays className="text-rose-500" /> Earliest delivery: <strong className="font-medium text-cocoa-700">{prettyDate(earliest(cart.leadHours))}</strong>
                {cart.requiresAdvance && config && <> · {config.ordering.advancePercent}% advance</>}
              </p>
              <button
                disabled={busy || cart.problems.length > 0}
                onClick={() => {
                  close();
                  navigate("/checkout");
                }}
                className="btn-primary mt-4 w-full py-4"
              >
                {busy ? <Spinner /> : "Checkout"}
              </button>
              <button onClick={close} className="mt-2 w-full py-2 text-xs text-cocoa-500 hover:text-cocoa-800">
                Continue browsing
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
