import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HiPlus, HiOutlineTrash } from "react-icons/hi2";
import api, { errorMessage } from "../lib/api";
import { Field, Spinner } from "../components/ui";
import { cls } from "../lib/format";
import { ErrorNote, PageHeader, Panel, SkeletonRows, Toggle, useAdminData } from "./shared";

const TABS = [
  { id: "store", label: "Store & contact", sections: ["brand", "announcement"] },
  { id: "ordering", label: "Ordering & capacity", sections: ["ordering", "servingGuide"] },
  { id: "delivery", label: "Delivery", sections: ["delivery"] },
  { id: "payment", label: "Payments", sections: ["payment"] },
  { id: "flavours", label: "Flavours", sections: ["flavours"] },
  { id: "styles", label: "Cake styles", sections: ["styles"] },
  { id: "addons", label: "Add-ons & occasions", sections: ["addons", "occasions"] },
  { id: "coupons", label: "Coupons", sections: ["coupons"] },
  { id: "classes", label: "Classes", sections: ["classes"] },
  { id: "policies", label: "Policies", sections: ["policies"] },
];

// An editable table of rows: each column is a text, number, select or switch field.
function RowList({ rows, columns, onChange, newRow, addLabel = "Add row" }) {
  const update = (i, key, value) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <div>
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2 rounded-2xl border border-cocoa-800/[.06] bg-cream-50 p-3">
            {columns.map((c) => (
              <label key={c.key} className={cls("block min-w-0", c.className || "flex-1 basis-40")}>
                <span className="mb-1 block text-[10.5px] uppercase tracking-[.12em] text-cocoa-400">{c.label}</span>
                {c.type === "switch" ? (
                  <div className="flex h-[42px] items-center">
                    <Toggle checked={row[c.key] !== false && Boolean(row[c.key] ?? c.default ?? true)} onChange={(v) => update(i, c.key, v)} />
                  </div>
                ) : c.type === "select" ? (
                  <select value={row[c.key] ?? ""} onChange={(e) => update(i, c.key, e.target.value)} className="input py-2.5">
                    {c.options.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                ) : c.type === "textarea" ? (
                  <textarea value={row[c.key] ?? ""} onChange={(e) => update(i, c.key, e.target.value)} rows={2} className="input resize-y py-2.5" />
                ) : (
                  <input
                    type={c.type || "text"}
                    value={row[c.key] ?? ""}
                    onChange={(e) => update(i, c.key, c.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
                    placeholder={c.placeholder}
                    className="input py-2.5"
                    disabled={c.readOnlyExisting && row.__saved}
                  />
                )}
              </label>
            ))}
            <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="flex h-[42px] w-10 items-center justify-center rounded-full text-cocoa-400 hover:bg-blush-100 hover:text-rose-600" aria-label="Remove row">
              <HiOutlineTrash />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...rows, { ...newRow }])} className="btn-ghost btn-sm mt-3">
        <HiPlus /> {addLabel}
      </button>
    </div>
  );
}

const num = (v) => (v === "" || v == null ? "" : Number(v));

function StoreTab({ v, set }) {
  const b = v.brand;
  const setB = (k, val) => set("brand", { ...b, [k]: val });
  return (
    <div className="space-y-6">
      <Panel title="Brand & contact">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["name", "Store name"],
            ["tagline", "Tagline"],
            ["city", "City"],
            ["area", "Area (shown publicly)"],
            ["phone", "Phone"],
            ["whatsapp", "WhatsApp number", "923001234567 — digits only, with 92"],
            ["email", "Email"],
            ["instagram", "Instagram handle"],
            ["tiktok", "TikTok handle"],
            ["hours", "Ordering hours"],
          ].map(([k, label, hint]) => (
            <Field key={k} label={label} hint={hint}>
              <input value={b[k] || ""} onChange={(e) => setB(k, e.target.value)} className="input" />
            </Field>
          ))}
        </div>
      </Panel>
      <Panel title="Announcement bar">
        <div className="space-y-4">
          <Toggle checked={Boolean(v.announcement.enabled)} onChange={(x) => set("announcement", { ...v.announcement, enabled: x })} label="Show at the top of every page" />
          <Field label="Text">
            <input value={v.announcement.text || ""} onChange={(e) => set("announcement", { ...v.announcement, text: e.target.value })} maxLength={240} className="input" />
          </Field>
        </div>
      </Panel>
    </div>
  );
}

function OrderingTab({ v, set }) {
  const o = v.ordering;
  const setO = (k, val) => set("ordering", { ...o, [k]: val });
  return (
    <div className="space-y-6">
      <Panel title="Capacity & rules">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Orders per delivery day" hint="Dates fill up after this many orders">
            <input type="number" min="1" value={o.dailyCapacity} onChange={(e) => setO("dailyCapacity", num(e.target.value))} className="input" />
          </Field>
          <Field label="Booking window (days)" hint="How far ahead people can order">
            <input type="number" min="7" value={o.bookingWindowDays} onChange={(e) => setO("bookingWindowDays", num(e.target.value))} className="input" />
          </Field>
          <Field label="Advance (%)" hint="For custom, theme & large orders">
            <input type="number" min="0" max="100" value={o.advancePercent} onChange={(e) => setO("advancePercent", num(e.target.value))} className="input" />
          </Field>
          <Field label="Cash on delivery up to (Rs.)" hint="Bigger orders need an advance">
            <input type="number" min="0" value={o.codLimit} onChange={(e) => setO("codLimit", num(e.target.value))} className="input" />
          </Field>
          <Field label="Eggless extra (Rs. per lb)">
            <input type="number" min="0" value={o.egglessPerLb} onChange={(e) => setO("egglessPerLb", num(e.target.value))} className="input" />
          </Field>
          <Field label="Fondant figure (Rs. each)">
            <input type="number" min="0" value={o.figurinePrice} onChange={(e) => setO("figurinePrice", num(e.target.value))} className="input" />
          </Field>
          {["square", "heart"].map((shape) => (
            <Field key={shape} label={`${shape[0].toUpperCase()}${shape.slice(1)} shape extra (Rs.)`}>
              <input type="number" min="0" value={o.shapeSurcharge?.[shape] ?? 0} onChange={(e) => setO("shapeSurcharge", { ...o.shapeSurcharge, round: 0, [shape]: num(e.target.value) })} className="input" />
            </Field>
          ))}
        </div>
      </Panel>
      <Panel title="Closed dates" action={<span className="text-xs text-cocoa-400">Also editable from the kitchen calendar</span>}>
        <div className="flex flex-wrap gap-2">
          {(o.blockedDates || []).map((d) => (
            <button type="button" key={d} onClick={() => setO("blockedDates", o.blockedDates.filter((x) => x !== d))} className="chip">
              {d} ✕
            </button>
          ))}
          <input type="date" onChange={(e) => e.target.value && !o.blockedDates?.includes(e.target.value) && setO("blockedDates", [...(o.blockedDates || []), e.target.value].sort())} className="input w-auto py-1.5 text-xs" aria-label="Add a closed date" />
        </div>
      </Panel>
      <Panel title="Serving guide">
        <RowList
          rows={v.servingGuide}
          onChange={(rows) => set("servingGuide", rows)}
          newRow={{ weight: "", serves: "", size: "" }}
          columns={[
            { key: "weight", label: "Weight", className: "basis-24 flex-1", placeholder: "2 lb" },
            { key: "serves", label: "Serves", className: "basis-24 flex-1", placeholder: "10–14" },
            { key: "size", label: "Size", className: "basis-48 flex-[2]", placeholder: '7" round' },
          ]}
        />
      </Panel>
    </div>
  );
}

function DeliveryTab({ v, set }) {
  const d = v.delivery;
  const setD = (k, val) => set("delivery", { ...d, [k]: val });
  return (
    <div className="space-y-6">
      <Panel title="Pickup & general">
        <div className="space-y-4">
          <Toggle checked={Boolean(d.pickup?.enabled)} onChange={(x) => setD("pickup", { ...d.pickup, enabled: x })} label="Offer self pickup" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pickup label">
              <input value={d.pickup?.label || ""} onChange={(e) => setD("pickup", { ...d.pickup, label: e.target.value })} className="input" />
            </Field>
            <Field label="Free delivery above (Rs.)" hint="0 = never free">
              <input type="number" min="0" value={d.freeAbove ?? 0} onChange={(e) => setD("freeAbove", num(e.target.value))} className="input" />
            </Field>
            <Field label="Pickup note" className="sm:col-span-2">
              <input value={d.pickup?.note || ""} onChange={(e) => setD("pickup", { ...d.pickup, note: e.target.value })} className="input" />
            </Field>
            <Field label="Other areas note" className="sm:col-span-2">
              <input value={d.otherAreasNote || ""} onChange={(e) => setD("otherAreasNote", e.target.value)} className="input" />
            </Field>
          </div>
        </div>
      </Panel>
      <Panel title="Delivery areas">
        <RowList
          rows={d.zones}
          onChange={(rows) => setD("zones", rows)}
          newRow={{ name: "", fee: 400, active: true }}
          addLabel="Add area"
          columns={[
            { key: "name", label: "Area", className: "basis-56 flex-[3]" },
            { key: "fee", label: "Fee (Rs.)", type: "number", className: "basis-24 flex-1" },
            { key: "active", label: "On", type: "switch", className: "w-14 flex-none" },
          ]}
        />
      </Panel>
      <Panel title="Time slots">
        <RowList
          rows={d.slots}
          onChange={(rows) => setD("slots", rows)}
          newRow={{ id: "", label: "", fee: 0, active: true }}
          addLabel="Add slot"
          columns={[
            { key: "label", label: "Label", className: "basis-56 flex-[3]", placeholder: "12 PM – 3 PM" },
            { key: "id", label: "Code", className: "basis-24 flex-1", placeholder: "noon" },
            { key: "fee", label: "Extra (Rs.)", type: "number", className: "basis-24 flex-1" },
            { key: "active", label: "On", type: "switch", className: "w-14 flex-none" },
          ]}
        />
        <p className="mt-3 text-xs text-cocoa-400">Keep the code of existing slots unchanged; past orders refer to it.</p>
      </Panel>
    </div>
  );
}

function PaymentTab({ v, set }) {
  const p = v.payment;
  const accounts = p.accounts || {};
  const setAcc = (method, k, val) => set("payment", { ...p, accounts: { ...accounts, [method]: { ...accounts[method], [k]: val } } });
  return (
    <div className="space-y-6">
      <Panel title="Payment methods">
        <div className="grid gap-3 sm:grid-cols-2">
          {p.methods.map((m, i) => (
            <div key={m.id} className="flex items-center justify-between gap-3 rounded-2xl border border-cocoa-800/[.06] bg-cream-50 p-3">
              <input value={m.label} onChange={(e) => set("payment", { ...p, methods: p.methods.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} className="input py-2" aria-label={`${m.id} label`} />
              <Toggle checked={m.active !== false} onChange={(x) => set("payment", { ...p, methods: p.methods.map((y, j) => (j === i ? { ...y, active: x } : y)) })} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Accounts shown to customers">
        <div className="grid gap-6 lg:grid-cols-3">
          {["jazzcash", "easypaisa"].map((m) => (
            <div key={m} className="space-y-3">
              <p className="text-sm font-medium capitalize text-cocoa-700">{m === "jazzcash" ? "JazzCash" : "Easypaisa"}</p>
              <Field label="Account title">
                <input value={accounts[m]?.title || ""} onChange={(e) => setAcc(m, "title", e.target.value)} className="input" />
              </Field>
              <Field label="Mobile number">
                <input value={accounts[m]?.number || ""} onChange={(e) => setAcc(m, "number", e.target.value)} className="input" />
              </Field>
            </div>
          ))}
          <div className="space-y-3">
            <p className="text-sm font-medium text-cocoa-700">Bank</p>
            {[
              ["bankName", "Bank"],
              ["title", "Account title"],
              ["account", "Account number"],
              ["iban", "IBAN / Raast"],
            ].map(([k, label]) => (
              <Field key={k} label={label}>
                <input value={accounts.bank?.[k] || ""} onChange={(e) => setAcc("bank", k, e.target.value)} className="input" />
              </Field>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  );
}

function ListTab({ title, section, v, set, columns, newRow, addLabel, note }) {
  return (
    <Panel title={title}>
      {note && <p className="mb-4 text-xs text-cocoa-500">{note}</p>}
      <RowList rows={v[section]} onChange={(rows) => set(section, rows)} columns={columns} newRow={newRow} addLabel={addLabel} />
    </Panel>
  );
}

function ClassesTab({ v, set }) {
  const c = v.classes;
  return (
    <div className="space-y-6">
      <Panel title="Baking classes">
        <div className="space-y-4">
          <Toggle checked={Boolean(c.enabled)} onChange={(x) => set("classes", { ...c, enabled: x })} label="Show the classes page" />
          <Field label="Introduction">
            <textarea value={c.intro || ""} onChange={(e) => set("classes", { ...c, intro: e.target.value })} rows={2} className="input resize-y" />
          </Field>
        </div>
      </Panel>
      <Panel title="Classes on offer">
        <RowList
          rows={c.list || []}
          onChange={(rows) => set("classes", { ...c, list: rows })}
          newRow={{ title: "", level: "Beginner", duration: "", price: 0, description: "" }}
          addLabel="Add class"
          columns={[
            { key: "title", label: "Title", className: "basis-48 flex-[2]" },
            { key: "level", label: "Level", className: "basis-32 flex-1" },
            { key: "duration", label: "Duration", className: "basis-32 flex-1" },
            { key: "price", label: "Fee (Rs.)", type: "number", className: "basis-24 flex-1" },
            { key: "description", label: "What they'll learn", type: "textarea", className: "basis-full" },
          ]}
        />
      </Panel>
    </div>
  );
}

const POLICY_LABELS = {
  ordering: "Ordering & notice",
  payment: "Payment",
  delivery: "Delivery",
  cancellation: "Cancellation",
  quality: "Quality & care",
  ingredients: "Ingredients & halal",
  customDesign: "Custom designs",
};

function PoliciesTab({ v, set }) {
  return (
    <Panel title="Policies" action={<span className="text-xs text-cocoa-400">Shown on the site and used by Cherry</span>}>
      <div className="space-y-4">
        {Object.entries(POLICY_LABELS).map(([k, label]) => (
          <Field key={k} label={label}>
            <textarea value={v.policies[k] || ""} onChange={(e) => set("policies", { ...v.policies, [k]: e.target.value })} rows={3} className="input resize-y" />
          </Field>
        ))}
      </div>
    </Panel>
  );
}

export default function Settings() {
  const { data, setData, error, loading, reload } = useAdminData("/admin/settings");
  const [tab, setTab] = useState("store");
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setDraft(structuredClone(data));
  }, [data]);

  const current = TABS.find((t) => t.id === tab);
  const dirtyTabs = useMemo(() => {
    if (!data || !draft) return new Set();
    return new Set(TABS.filter((t) => t.sections.some((s) => JSON.stringify(data[s]) !== JSON.stringify(draft[s]))).map((t) => t.id));
  }, [data, draft]);

  const set = (section, value) => setDraft((d) => ({ ...d, [section]: value }));

  const save = async () => {
    setSaving(true);
    try {
      let latest = data;
      for (const section of current.sections) {
        if (JSON.stringify(data[section]) === JSON.stringify(draft[section])) continue;
        latest = (await api.put(`/admin/settings/${section}`, draft[section])).data;
      }
      setData(latest);
      toast.success("Settings saved. The store updates within a few seconds.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorNote message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader eyebrow="Settings" title="Your store" />
      <div className="scrollbar-none -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cls("chip relative shrink-0", tab === t.id && "chip-active")}>
            {t.label}
            {dirtyTabs.has(t.id) && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-label="unsaved changes" />}
          </button>
        ))}
      </div>

      {(loading || !draft) && <SkeletonRows rows={3} className="h-48" />}

      {draft && (
        <div className="pb-24">
          {tab === "store" && <StoreTab v={draft} set={set} />}
          {tab === "ordering" && <OrderingTab v={draft} set={set} />}
          {tab === "delivery" && <DeliveryTab v={draft} set={set} />}
          {tab === "payment" && <PaymentTab v={draft} set={set} />}
          {tab === "flavours" && (
            <ListTab
              title="Flavours"
              section="flavours"
              v={draft}
              set={set}
              addLabel="Add flavour"
              note="Surcharges are per pound, so a 3 lb premium cake adds three times the amount."
              newRow={{ id: "", name: "", tier: "classic", surchargePerLb: 0, notes: "", available: true }}
              columns={[
                { key: "name", label: "Name", className: "basis-44 flex-[2]" },
                { key: "tier", label: "Tier", type: "select", options: [["classic", "Classic"], ["special", "Special"], ["premium", "Premium"]], className: "basis-28 flex-1" },
                { key: "surchargePerLb", label: "Extra / lb", type: "number", className: "basis-24 flex-1" },
                { key: "available", label: "On", type: "switch", className: "w-14 flex-none" },
                { key: "notes", label: "Description", className: "basis-full" },
              ]}
            />
          )}
          {tab === "styles" && (
            <ListTab
              title="Custom cake styles"
              section="styles"
              v={draft}
              set={set}
              addLabel="Add style"
              note="These power the cake builder and Cherry's quotes. Keep the codes of existing styles unchanged."
              newRow={{ id: "", name: "", pricePerLb: 1800, minLb: 2, leadHours: 24, extra: 0, description: "" }}
              columns={[
                { key: "name", label: "Name", className: "basis-40 flex-[2]" },
                { key: "id", label: "Code", className: "basis-24 flex-1" },
                { key: "pricePerLb", label: "Rs. / lb", type: "number", className: "basis-24 flex-1" },
                { key: "minLb", label: "Min lb", type: "number", className: "basis-20 flex-1" },
                { key: "leadHours", label: "Notice (hrs)", type: "number", className: "basis-24 flex-1" },
                { key: "extra", label: "Flat extra", type: "number", className: "basis-24 flex-1" },
                { key: "description", label: "Description", className: "basis-full" },
              ]}
            />
          )}
          {tab === "addons" && (
            <div className="space-y-6">
              <ListTab
                title="Add-ons"
                section="addons"
                v={draft}
                set={set}
                addLabel="Add add-on"
                newRow={{ id: "", name: "", price: 0, category: "extras", active: true }}
                columns={[
                  { key: "name", label: "Name", className: "basis-48 flex-[2]" },
                  { key: "price", label: "Price", type: "number", className: "basis-24 flex-1" },
                  { key: "category", label: "Group", type: "select", options: [["candles", "Candles"], ["toppers", "Toppers"], ["gifts", "Gifts"], ["extras", "Extras"]], className: "basis-28 flex-1" },
                  { key: "active", label: "On", type: "switch", className: "w-14 flex-none" },
                ]}
              />
              <ListTab
                title="Occasions"
                section="occasions"
                v={draft}
                set={set}
                addLabel="Add occasion"
                newRow={{ id: "", name: "" }}
                columns={[
                  { key: "name", label: "Name", className: "basis-48 flex-[2]" },
                  { key: "id", label: "Code", className: "basis-32 flex-1" },
                ]}
              />
            </div>
          )}
          {tab === "coupons" && (
            <ListTab
              title="Promo codes"
              section="coupons"
              v={draft}
              set={set}
              addLabel="Add code"
              newRow={{ code: "", type: "flat", value: 0, minSubtotal: 0, firstOrderOnly: false, active: true, description: "" }}
              columns={[
                { key: "code", label: "Code", className: "basis-32 flex-1" },
                { key: "type", label: "Type", type: "select", options: [["flat", "Rs. off"], ["percent", "% off"]], className: "basis-28 flex-1" },
                { key: "value", label: "Value", type: "number", className: "basis-20 flex-1" },
                { key: "minSubtotal", label: "Min order", type: "number", className: "basis-24 flex-1" },
                { key: "firstOrderOnly", label: "1st order", type: "switch", default: false, className: "w-16 flex-none" },
                { key: "active", label: "On", type: "switch", className: "w-14 flex-none" },
                { key: "description", label: "Description (public)", className: "basis-full" },
              ]}
            />
          )}
          {tab === "classes" && <ClassesTab v={draft} set={set} />}
          {tab === "policies" && <PoliciesTab v={draft} set={set} />}
        </div>
      )}

      {draft && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cocoa-800/[.07] bg-cream/90 backdrop-blur-xl lg:left-64">
          <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <span className="text-xs text-cocoa-500">{dirtyTabs.has(tab) ? `Unsaved changes in ${current.label}` : "Everything is saved"}</span>
            <div className="flex gap-2">
              {dirtyTabs.has(tab) && (
                <button onClick={() => setDraft((d) => ({ ...d, ...Object.fromEntries(current.sections.map((s) => [s, structuredClone(data[s])])) }))} className="btn-ghost btn-sm">
                  Discard
                </button>
              )}
              <button disabled={saving || !dirtyTabs.has(tab)} onClick={save} className="btn-primary btn-sm min-w-[110px]">
                {saving ? <Spinner /> : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
