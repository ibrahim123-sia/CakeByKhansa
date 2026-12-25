import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Field, Logo, Spinner } from "../components/ui";
import { fetchCart, login, register } from "../store/slices";
import { clearAgentLocal } from "../store/agentSlice";
import { useSeo } from "../hooks";

export default function Auth({ mode }) {
  const isLogin = mode === "login";
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  useSeo({ title: isLogin ? "Sign in" : "Create an account", noindex: true });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await dispatch(isLogin ? login({ email: form.email, password: form.password }) : register(form));
    setBusy(false);
    if (res.error) {
      toast.error(res.payload?.message || "Something went wrong");
      return;
    }
    dispatch(clearAgentLocal());
    dispatch(fetchCart());
    toast.success(isLogin ? `Welcome back, ${res.payload.user.name.split(" ")[0]}!` : "Welcome to Cake By Khansa!");
    navigate(next || (res.payload.user.role === "admin" ? "/admin" : "/account"), { replace: true });
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <section className="container-page grid min-h-[calc(100vh-var(--header-h))] items-center gap-12 py-12 lg:grid-cols-2">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="relative hidden overflow-hidden rounded-arch lg:block">
        <img src={isLogin ? "/images/cakes/rosette-garden.webp" : "/images/cakes/pink-butterfly-garden.webp"} alt="" className="aspect-[4/5] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa-900/60 to-transparent" />
        <p className="absolute bottom-10 left-10 right-10 font-display text-3xl italic leading-snug text-cream">“Every cake is boxed with a ribbon, like it's going to my own family.”</p>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
        <Logo />
        <h1 className="mt-8 text-display-md">{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-cocoa-500">{isLogin ? "Sign in to track orders, reorder favourites and check out faster." : "Save your addresses and favourites, and see all your orders in one place."}</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          {!isLogin && (
            <>
              <Field label="Full name">
                <input required autoComplete="name" className="input" value={form.name} onChange={set("name")} />
              </Field>
              <Field label="Mobile number (optional)">
                <input type="tel" autoComplete="tel" className="input" placeholder="0300 1234567" value={form.phone} onChange={set("phone")} />
              </Field>
            </>
          )}
          <Field label="Email">
            <input required type="email" autoComplete="email" className="input" value={form.email} onChange={set("email")} />
          </Field>
          <Field label="Password" hint={isLogin ? undefined : "At least 6 characters"}>
            <input required type="password" minLength={6} autoComplete={isLogin ? "current-password" : "new-password"} className="input" value={form.password} onChange={set("password")} />
          </Field>
          <button disabled={busy} className="btn-primary w-full py-4">
            {busy ? <Spinner /> : isLogin ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-cocoa-500">
          {isLogin ? "New here? " : "Already have an account? "}
          <Link to={`${isLogin ? "/register" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-rose-600 underline">
            {isLogin ? "Create an account" : "Sign in"}
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-cocoa-400">
          No account needed to order. <Link to="/menu" className="underline">Continue as a guest</Link>
        </p>
      </motion.div>
    </section>
  );
}
