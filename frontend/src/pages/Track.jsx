import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { HiArrowRight } from "react-icons/hi2";
import { Field, Spinner, Sprinkles, Reveal } from "../components/ui";
import api, { errorMessage, getGuestId } from "../lib/api";
import { longDate, rs } from "../lib/format";
import { useSeo } from "../hooks";

export default function Track() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState(params.get("order") || "");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState([]);
  useSeo({ title: "Track your order", description: "Track your Cake By Khansa order with your order number and phone number." });

  useEffect(() => {
    api.get("/orders/mine", { params: { guestId: getGuestId() } }).then(({ data }) => setRecent(data.slice(0, 5))).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/orders/track", { orderNumber, phone });
      navigate(`/orders/${data.orderNumber}?phone=${encodeURIComponent(phone)}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream py-16">
      <Sprinkles />
      <div className="container-page relative grid gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Track your order</p>
          <h1 className="mt-3 text-display-lg">
            Where's my <span className="script">cake?</span>
          </h1>
          <p className="mt-4 max-w-md text-cocoa-500">Enter the order number from your confirmation (it looks like CBK-7KQ2MX) and the phone number you ordered with.</p>
          <form onSubmit={submit} className="card mt-8 max-w-md space-y-4 p-6">
            <Field label="Order number">
              <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="CBK-XXXXXX" className="input uppercase tracking-wider" />
            </Field>
            <Field label="Phone number">
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0300 1234567" className="input" />
            </Field>
            <button disabled={busy} className="btn-primary w-full">
              {busy ? <Spinner /> : <>Track order <HiArrowRight /></>}
            </button>
          </form>
        </Reveal>
        {recent.length > 0 && (
          <Reveal delay={0.1}>
            <h2 className="text-2xl">Orders on this device</h2>
            <ul className="mt-5 space-y-3">
              {recent.map((o) => (
                <li key={o._id}>
                  <Link to={`/orders/${o.orderNumber}`} className="card flex items-center justify-between gap-4 p-5 transition hover:shadow-lift">
                    <span>
                      <span className="block font-medium tabular-nums text-cocoa-800">{o.orderNumber}</span>
                      <span className="text-xs text-cocoa-500">
                        {longDate(o.fulfilment.date)} · {rs(o.pricing.total)}
                      </span>
                    </span>
                    <span className="badge bg-blush-100 text-rose-600">{o.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </div>
    </section>
  );
}
