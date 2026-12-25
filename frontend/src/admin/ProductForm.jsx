import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { HiArrowLeft, HiPlus, HiOutlineTrash, HiOutlineSparkles, HiChevronLeft, HiChevronRight, HiOutlinePhoto } from "react-icons/hi2";
import api, { errorMessage, uploadImage } from "../lib/api";
import { Field, Img, Spinner } from "../components/ui";
import { CATEGORY_LABELS, cls } from "../lib/format";
import { ErrorNote, Panel, SkeletonRows, Toggle } from "./shared";

const EMPTY = {
  name: "",
  slug: "",
  category: "signature",
  occasions: [],
  tagline: "",
  description: "",
  images: [],
  variants: [{ label: "2 lb", price: "", weightLb: 2, serves: "10–14" }],
  flavourMode: "choice",
  flavours: [],
  fixedFlavour: "",
  options: { message: true, messageMax: 30, photo: false, eggless: true },
  leadHours: 24,
  requiresAdvance: false,
  badges: [],
  allergens: ["Dairy", "Eggs", "Gluten"],
  featured: false,
  isActive: true,
  sortOrder: 100,
};

const toForm = (p) => ({
  ...EMPTY,
  ...p,
  occasions: p.occasions || [],
  flavours: p.flavours || [],
  fixedFlavour: p.fixedFlavour || "",
  options: { ...EMPTY.options, ...(p.options || {}) },
  variants: p.variants.map((v) => ({ label: v.label, price: v.price, weightLb: v.weightLb || 0, serves: v.serves || "" })),
});

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotes, setAiNotes] = useState("");
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api.get("/admin/settings").then(({ data }) => setSettings(data)).catch(() => {});
    if (isNew) return;
    setLoading(true);
    api
      .get(`/admin/products/${id}`)
      .then(({ data }) => setForm(toForm(data)))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  useEffect(() => {
    document.title = `${isNew ? "New item" : form.name || "Edit item"} · Studio`;
  }, [isNew, form.name]);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };
  const setOption = (key, value) => set("options", { ...form.options, [key]: value });
  const setVariant = (i, key, value) => set("variants", form.variants.map((v, j) => (j === i ? { ...v, [key]: value } : v)));
  const toggleIn = (key, value) => set(key, form[key].includes(value) ? form[key].filter((x) => x !== value) : [...form[key], value]);

  const addImages = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadImage(file, { folder: "products", admin: true }));
      set("images", [...form.images, ...urls.map((url) => ({ url, alt: "" }))]);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const moveImage = (i, dir) => {
    const list = [...form.images];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    set("images", list);
  };

  const writeWithAi = async () => {
    if (!form.name.trim()) return toast.error("Give the item a name first");
    setAiBusy(true);
    try {
      const { data } = await api.post("/ai/describe", { name: form.name, category: CATEGORY_LABELS[form.category], notes: aiNotes || form.description });
      setForm((f) => ({ ...f, tagline: data.tagline || f.tagline, description: data.description || f.description }));
      setDirty(true);
      toast.success("Draft written. Read it through and tweak anything that isn't quite you.");
    } catch (e) {
      toast.error(e.response?.status === 503 ? "AI writing needs a Groq or Gemini key on the server." : errorMessage(e));
    } finally {
      setAiBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const body = {
      ...form,
      variants: form.variants.map((v) => ({ ...v, price: Number(v.price), weightLb: Number(v.weightLb) || 0 })),
      leadHours: Number(form.leadHours),
      sortOrder: Number(form.sortOrder),
    };
    try {
      const { data } = isNew ? await api.post("/admin/products", body) : await api.put(`/admin/products/${id}`, body);
      toast.success(isNew ? `${data.name} added to the menu` : "Saved");
      setDirty(false);
      if (isNew) navigate(`/admin/menu/${data._id}`, { replace: true });
      else setForm(toForm(data));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorNote message={error} />;
  if (loading) return <SkeletonRows rows={4} className="h-40" />;

  const flavours = settings?.flavours || [];
  const occasions = settings?.occasions || [];

  return (
    <form onSubmit={save} className="pb-24">
      <Link to="/admin/menu" className="inline-flex items-center gap-1.5 text-xs text-cocoa-500 hover:text-cocoa-800">
        <HiArrowLeft /> Menu
      </Link>
      <div className="mt-3 mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-4xl leading-none sm:text-5xl">{isNew ? "New menu item" : form.name}</h1>
        {!isNew && (
          <a href={`/cakes/${form.slug}`} target="_blank" rel="noreferrer" className="text-xs text-rose-600 hover:underline">
            View in store ↗
          </a>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" className="sm:col-span-2">
                <input required value={form.name} onChange={(e) => set("name", e.target.value)} className="input" placeholder="e.g. Vintage Bow Cake" />
              </Field>
              <Field label="Category">
                <select value={form.category} onChange={(e) => set("category", e.target.value)} className="input">
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Link" hint="Leave empty to use the name">
                <input value={form.slug} onChange={(e) => set("slug", e.target.value)} className="input" placeholder="vintage-bow" />
              </Field>
              <Field label="Tagline" className="sm:col-span-2">
                <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={160} className="input" placeholder="One line that makes people want it" />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={6} className="input resize-y" />
              </Field>
            </div>
            <div className="mt-4 rounded-2xl bg-blush-50 p-4">
              <p className="flex items-center gap-1.5 text-sm font-medium text-cocoa-700">
                <HiOutlineSparkles className="text-rose-500" /> Write with AI
              </p>
              <p className="mt-1 text-xs text-cocoa-500">Jot down a few notes (sponge, decoration, who it's for) and get a polished tagline and description.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input value={aiNotes} onChange={(e) => setAiNotes(e.target.value)} placeholder="e.g. lilac buttercream, pearls, pastel butterflies, for girls' birthdays" className="input py-2.5" />
                <button type="button" disabled={aiBusy} onClick={writeWithAi} className="btn-rose btn-sm shrink-0">
                  {aiBusy ? <Spinner /> : "✨ Write it"}
                </button>
              </div>
            </div>
          </Panel>

          <Panel
            title="Photos"
            action={
              <>
                <input ref={fileRef} type="file" accept="image/*" multiple onChange={addImages} className="hidden" />
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="btn-outline btn-sm">
                  {uploading ? <Spinner /> : <HiPlus />} Upload
                </button>
              </>
            }
          >
            {form.images.length === 0 ? (
              <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-cocoa-800/10 py-10 text-sm text-cocoa-400 hover:border-rose-300 hover:text-rose-500">
                <HiOutlinePhoto className="h-8 w-8" /> Add at least one photo
              </button>
            ) : (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {form.images.map((img, i) => (
                  <li key={img.url} className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-blush-100">
                    <Img src={img.url} alt="" className="h-full w-full object-cover" />
                    {i === 0 && <span className="badge absolute left-2 top-2 bg-cocoa-800 text-cream">Cover</span>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-cocoa-900/60 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <span className="flex">
                        <button type="button" onClick={() => moveImage(i, -1)} className="rounded-full p-1.5 text-white hover:bg-white/20" aria-label="Move left">
                          <HiChevronLeft />
                        </button>
                        <button type="button" onClick={() => moveImage(i, 1)} className="rounded-full p-1.5 text-white hover:bg-white/20" aria-label="Move right">
                          <HiChevronRight />
                        </button>
                      </span>
                      <button type="button" onClick={() => set("images", form.images.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-white hover:bg-white/20" aria-label="Remove photo">
                        <HiOutlineTrash />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Sizes & prices"
            action={
              <button type="button" onClick={() => set("variants", [...form.variants, { label: "", price: "", weightLb: 0, serves: "" }])} className="btn-ghost btn-sm">
                <HiPlus /> Add size
              </button>
            }
          >
            <div className="hidden grid-cols-[1.4fr_1fr_.8fr_1fr_auto] gap-2 pb-2 text-[11px] uppercase tracking-[.12em] text-cocoa-400 sm:grid">
              <span>Label</span>
              <span>Price (Rs.)</span>
              <span>Weight (lb)</span>
              <span>Serves</span>
              <span className="w-9" />
            </div>
            <div className="space-y-3">
              {form.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-100/60 p-3 sm:grid-cols-[1.4fr_1fr_.8fr_1fr_auto] sm:bg-transparent sm:p-0">
                  <input required value={v.label} onChange={(e) => setVariant(i, "label", e.target.value)} placeholder="2 lb / Box of 6" className="input col-span-2 py-2.5 sm:col-span-1" aria-label="Size label" />
                  <input required type="number" min="1" value={v.price} onChange={(e) => setVariant(i, "price", e.target.value)} placeholder="3200" className="input py-2.5" aria-label="Price" />
                  <input type="number" min="0" step="0.5" value={v.weightLb} onChange={(e) => setVariant(i, "weightLb", e.target.value)} className="input py-2.5" aria-label="Weight in pounds" />
                  <input value={v.serves} onChange={(e) => setVariant(i, "serves", e.target.value)} placeholder="10–14" className="input py-2.5" aria-label="Serves" />
                  <button type="button" disabled={form.variants.length === 1} onClick={() => set("variants", form.variants.filter((_, j) => j !== i))} className="flex h-11 w-9 items-center justify-center rounded-full text-cocoa-400 hover:text-rose-600 disabled:opacity-30" aria-label="Remove size">
                    <HiOutlineTrash />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-cocoa-400">Weight in pounds is used for premium-flavour and eggless surcharges. Use 0 for boxes and gifts.</p>
          </Panel>

          <Panel title="Flavours">
            <div className="flex flex-wrap gap-2">
              {[
                ["choice", "Customer chooses"],
                ["fixed", "One flavour"],
                ["none", "No flavour (gift)"],
              ].map(([value, label]) => (
                <button type="button" key={value} onClick={() => set("flavourMode", value)} className={cls("chip", form.flavourMode === value && "chip-active")}>
                  {label}
                </button>
              ))}
            </div>
            {form.flavourMode === "fixed" && (
              <Field label="Flavour" className="mt-4">
                <input value={form.fixedFlavour} onChange={(e) => set("fixedFlavour", e.target.value)} className="input" placeholder="Double Chocolate Fudge" />
              </Field>
            )}
            {form.flavourMode === "choice" && (
              <div className="mt-4">
                <p className="text-xs text-cocoa-500">{form.flavours.length === 0 ? "All available flavours can be chosen. Tick some to limit the choice." : `${form.flavours.length} flavour${form.flavours.length === 1 ? "" : "s"} allowed.`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {flavours.map((f) => (
                    <button type="button" key={f.id} onClick={() => toggleIn("flavours", f.id)} className={cls("chip", form.flavours.includes(f.id) && "chip-active", f.available === false && "opacity-50")}>
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Visibility">
            <div className="space-y-4">
              <Toggle checked={form.isActive} onChange={(v) => set("isActive", v)} label="Show on the menu" />
              <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Feature on the home page" />
              <Field label="Sort order" hint="Lower numbers show first">
                <input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} className="input" />
              </Field>
            </div>
          </Panel>

          <Panel title="Ordering">
            <div className="space-y-4">
              <Field label="Notice needed (hours)" hint="24 = next day · 72 = three days">
                <input type="number" min="0" step="12" value={form.leadHours} onChange={(e) => set("leadHours", e.target.value)} className="input" />
              </Field>
              <Toggle checked={form.requiresAdvance} onChange={(v) => set("requiresAdvance", v)} label="Needs an advance" />
              <Toggle checked={form.options.message} onChange={(v) => setOption("message", v)} label="Message on cake" />
              {form.options.message && (
                <Field label="Message length (characters)">
                  <input type="number" min="5" max="80" value={form.options.messageMax} onChange={(e) => setOption("messageMax", Number(e.target.value))} className="input" />
                </Field>
              )}
              <Toggle checked={form.options.photo} onChange={(v) => setOption("photo", v)} label="Customer uploads a photo" />
              <Toggle checked={form.options.eggless} onChange={(v) => setOption("eggless", v)} label="Eggless available" />
            </div>
          </Panel>

          <Panel title="Occasions">
            <div className="flex flex-wrap gap-2">
              {occasions.map((o) => (
                <button type="button" key={o.id} onClick={() => toggleIn("occasions", o.id)} className={cls("chip", form.occasions.includes(o.id) && "chip-active")}>
                  {o.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Labels">
            <div className="space-y-4">
              <Field label="Badges" hint="Comma separated, e.g. Bestseller, New">
                <input value={form.badges.join(", ")} onChange={(e) => set("badges", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} className="input" />
              </Field>
              <Field label="Allergens" hint="Comma separated">
                <input value={form.allergens.join(", ")} onChange={(e) => set("allergens", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} className="input" />
              </Field>
            </div>
          </Panel>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cocoa-800/[.07] bg-cream/90 backdrop-blur-xl lg:left-64">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <span className="text-xs text-cocoa-500">{dirty ? "Unsaved changes" : isNew ? "Fill in the details" : "All changes saved"}</span>
          <div className="flex gap-2">
            <Link to="/admin/menu" className="btn-ghost btn-sm">
              Cancel
            </Link>
            <button disabled={saving || uploading} className="btn-primary btn-sm min-w-[120px]">
              {saving ? <Spinner /> : isNew ? "Add to menu" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
