import { useState } from "react";
import { toast } from "sonner";
import { HiCheck } from "react-icons/hi2";
import { Field, Spinner } from ".";
import api, { errorMessage } from "../../lib/api";

// Contact, baking-class and corporate enquiries all go to Khansa's inbox in
// the admin panel.
export default function EnquiryForm({ type = "contact", subjects = [], defaultSubject = "", withDate = false, cta = "Send message" }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: defaultSubject || subjects[0] || "", message: "", eventDate: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/store/enquiries", { ...form, type });
      setSent(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="card flex flex-col items-center p-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500 text-white">
          <HiCheck className="h-6 w-6" />
        </span>
        <h3 className="mt-5 text-3xl">Message sent</h3>
        <p className="mt-2 max-w-sm text-sm text-cocoa-500">{sent}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
      <Field label="Name">
        <input required autoComplete="name" className="input" value={form.name} onChange={set("name")} />
      </Field>
      <Field label="Phone / WhatsApp">
        <input type="tel" autoComplete="tel" className="input" value={form.phone} onChange={set("phone")} placeholder="0300 1234567" />
      </Field>
      <Field label="Email (optional)" className={withDate ? "" : "sm:col-span-2"}>
        <input type="email" autoComplete="email" className="input" value={form.email} onChange={set("email")} />
      </Field>
      {withDate && (
        <Field label="Event date (optional)">
          <input type="date" className="input" value={form.eventDate} onChange={set("eventDate")} />
        </Field>
      )}
      {subjects.length > 0 && (
        <Field label="About" className="sm:col-span-2">
          <select className="input" value={form.subject} onChange={set("subject")}>
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Message" className="sm:col-span-2">
        <textarea required rows={4} className="input" value={form.message} onChange={set("message")} />
      </Field>
      <div className="sm:col-span-2">
        <button disabled={busy} className="btn-primary w-full sm:w-auto">
          {busy ? <Spinner /> : cta}
        </button>
      </div>
    </form>
  );
}
