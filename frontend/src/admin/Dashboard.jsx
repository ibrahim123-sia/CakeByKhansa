import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { HiOutlineBanknotes, HiOutlineChatBubbleLeftEllipsis, HiOutlineStar, HiArrowRight, HiOutlineTruck, HiOutlineShoppingBag } from "react-icons/hi2";
import { Img } from "../components/ui";
import { prettyDate, rs, cls } from "../lib/format";
import { ErrorNote, PageHeader, Panel, StatusBadge, todayPk, useAdminData } from "./shared";

function Kpi({ label, value, hint, accent }) {
  return (
    <div className={cls("rounded-3xl border border-cocoa-800/[.06] p-5 shadow-soft", accent ? "bg-cocoa-800 text-cream" : "bg-white/80")}>
      <p className={cls("text-[11px] font-medium uppercase tracking-[.18em]", accent ? "text-gold-300" : "text-cocoa-400")}>{label}</p>
      <p className={cls("mt-3 font-display text-3xl leading-none tabular-nums sm:text-[2.1rem]", accent ? "text-cream" : "text-cocoa-900")}>{value}</p>
      {hint && <p className={cls("mt-2 text-xs", accent ? "text-cream/60" : "text-cocoa-400")}>{hint}</p>}
    </div>
  );
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-2xl bg-cocoa-800 px-4 py-2.5 text-xs text-cream shadow-lift">
      <p className="text-cream/60">{prettyDate(p.date)}</p>
      <p className="mt-0.5 font-medium tabular-nums">{rs(p.revenue)}</p>
      <p className="text-cream/60">
        {p.orders} order{p.orders === 1 ? "" : "s"}
      </p>
    </div>
  );
}

function Alert({ to, icon: Icon, count, label }) {
  if (!count) return null;
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-2xl border border-gold-400/30 bg-gold-200/30 px-4 py-3 text-sm transition hover:bg-gold-200/60">
      <Icon className="h-5 w-5 shrink-0 text-gold-600" />
      <span className="flex-1 text-cocoa-700">
        <strong className="font-semibold">{count}</strong> {label}
      </span>
      <HiArrowRight className="text-cocoa-400 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export default function Dashboard() {
  const user = useSelector((s) => s.auth.user);
  const { data, error, loading, reload } = useAdminData("/admin/stats");
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Karachi" }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = todayPk();

  return (
    <>
      <PageHeader eyebrow={prettyDate(today, { weekday: "long", day: "numeric", month: "long" })} title={`${greeting}, ${user?.name?.split(" ")[0] || "Khansa"}`}>
        <Link to="/admin/schedule" className="btn-outline btn-sm">
          Kitchen calendar
        </Link>
        <Link to="/admin/orders?status=active" className="btn-primary btn-sm">
          Active orders
        </Link>
      </PageHeader>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-32" />
            ))}
          </div>
          <div className="skeleton h-72" />
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {(data.pendingPayments > 0 || data.newEnquiries > 0 || data.pendingReviews > 0) && (
            <div className="grid gap-3 md:grid-cols-3">
              <Alert to="/admin/orders?payment=proof_submitted" icon={HiOutlineBanknotes} count={data.pendingPayments} label={`payment proof${data.pendingPayments === 1 ? "" : "s"} to verify`} />
              <Alert to="/admin/enquiries" icon={HiOutlineChatBubbleLeftEllipsis} count={data.newEnquiries} label={`new enquir${data.newEnquiries === 1 ? "y" : "ies"}`} />
              <Alert to="/admin/reviews" icon={HiOutlineStar} count={data.pendingReviews} label={`review${data.pendingReviews === 1 ? "" : "s"} awaiting approval`} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi accent label="This month" value={rs(data.monthRevenue)} hint={`${data.monthOrders} order${data.monthOrders === 1 ? "" : "s"} delivering this month`} />
            <Kpi label="All-time revenue" value={rs(data.revenue)} hint={`${data.orders} orders`} />
            <Kpi label="Average order" value={rs(data.averageOrder)} />
            <Kpi label="Customers" value={data.customers} hint="with accounts" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Last 30 days" className="lg:col-span-2" action={<span className="text-xs text-cocoa-400">Revenue by order date</span>}>
              <div className="h-64" role="img" aria-label="Revenue over the last 30 days">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#B4506A" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#B4506A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tickFormatter={(d) => prettyDate(d, { day: "numeric", month: "short" })} tick={{ fontSize: 11, fill: "#8C766A" }} axisLine={false} tickLine={false} minTickGap={28} />
                    <YAxis tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} tick={{ fontSize: 11, fill: "#8C766A" }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#D2AD67", strokeDasharray: "3 3" }} />
                    <Area type="monotone" dataKey="revenue" stroke="#B4506A" strokeWidth={2} fill="url(#rev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Orders by status" bodyClass="p-5">
              <ul className="space-y-2.5">
                {["Received", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered", "Cancelled"].map((s) => (
                  <li key={s}>
                    <Link to={`/admin/orders?status=${encodeURIComponent(s)}`} className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm transition hover:bg-blush-50">
                      <StatusBadge status={s} />
                      <span className="tabular-nums text-cocoa-700">{data.byStatus[s] || 0}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel title="Next 7 days" action={<Link to="/admin/schedule" className="text-xs text-rose-600 hover:underline">Open calendar</Link>}>
            <div className="grid grid-cols-7 gap-2">
              {data.week.map((d) => {
                const pct = Math.min((d.orders / Math.max(d.capacity, 1)) * 100, 100);
                const full = d.orders >= d.capacity;
                return (
                  <Link key={d.date} to={`/admin/orders?date=${d.date}&sort=date`} className={cls("flex flex-col items-center rounded-2xl border px-1 py-3 text-center transition hover:shadow-soft", d.blocked ? "border-dashed border-cocoa-800/15 bg-cocoa-800/[.03]" : "border-cocoa-800/[.06] bg-cream-50")}>
                    <span className="text-[10px] uppercase tracking-wider text-cocoa-400">{prettyDate(d.date, { weekday: "short" })}</span>
                    <span className="font-display text-2xl leading-tight text-cocoa-800">{prettyDate(d.date, { day: "numeric" })}</span>
                    <div className="mt-2 h-1.5 w-full max-w-[52px] overflow-hidden rounded-full bg-cocoa-800/[.07]">
                      <div className={cls("h-full rounded-full", full ? "bg-rose-600" : "bg-gold-400")} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="mt-1.5 text-[11px] tabular-nums text-cocoa-500">{d.blocked ? "Off" : `${d.orders}/${d.capacity}`}</span>
                  </Link>
                );
              })}
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Today's bakes" action={<Link to={`/admin/orders?date=${today}&sort=date`} className="text-xs text-rose-600 hover:underline">All</Link>}>
              {data.today.length === 0 ? (
                <p className="py-6 text-center text-sm text-cocoa-400">Nothing is due today. Enjoy a cup of chai ☕</p>
              ) : (
                <ul className="divide-y divide-cocoa-800/[.06]">
                  {data.today.map((o) => (
                    <li key={o._id}>
                      <Link to={`/admin/orders/${o._id}`} className="flex items-start gap-3 py-3 transition hover:opacity-80">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush-100 text-rose-600">{o.method === "pickup" ? <HiOutlineShoppingBag /> : <HiOutlineTruck />}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-cocoa-800">{o.customer}</p>
                            <StatusBadge status={o.status} />
                          </div>
                          <p className="truncate text-xs text-cocoa-500">{o.items.join(", ")}</p>
                          <p className="text-[11px] text-cocoa-400">
                            {o.orderNumber} · {o.slot}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Most ordered">
              {data.topItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-cocoa-400">No orders yet.</p>
              ) : (
                <ul className="space-y-3">
                  {data.topItems.map((t, i) => (
                    <li key={t.name} className="flex items-center gap-3">
                      <span className="w-4 text-xs tabular-nums text-cocoa-300">{i + 1}</span>
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-blush-100">{t.image && <Img src={t.image} alt="" className="h-full w-full object-cover" />}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-cocoa-800">{t.name}</p>
                        <p className="text-xs text-cocoa-400">{t.qty} sold</p>
                      </div>
                      <span className="text-sm tabular-nums text-cocoa-700">{rs(t.revenue)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
