import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { HiHeart, HiOutlineHeart, HiArrowUpRight } from "react-icons/hi2";
import { Img, Stars } from "../ui";
import { toggleWishlist } from "../../store/slices";
import { cls, rs } from "../../lib/format";

export default function ProductCard({ product, index = 0, priority = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const saved = user?.wishlist?.some((id) => String(id) === String(product._id));
  const from = product.fromPrice ?? Math.min(...product.variants.map((v) => v.price));
  const second = product.images?.[1]?.url;

  const onSave = async (e) => {
    e.preventDefault();
    if (!user) {
      toast("Sign in to save your favourite cakes", { action: { label: "Sign in", onClick: () => navigate("/login") } });
      return;
    }
    const res = await dispatch(toggleWishlist(product._id));
    if (!res.error) toast.success(res.payload.saved ? "Saved to your favourites" : "Removed from favourites");
  };

  return (
    <motion.article initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }} className="group relative">
      <Link to={`/cakes/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-blush-100">
          <Img src={product.images?.[0]?.url} alt={product.name} priority={priority} className={cls("absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-[1.2s] ease-out group-hover:scale-[1.06]", second && "group-hover:opacity-0")} />
          {second && <Img src={second} alt="" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition-[transform,opacity] duration-[1.2s] ease-out group-hover:scale-100 group-hover:!opacity-100" />}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-cocoa-900/25 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          {product.badges?.[0] && <span className="badge absolute bottom-3 left-3 bg-cream/90 text-cocoa-700 backdrop-blur">{product.badges[0]}</span>}
          <span className="absolute bottom-4 right-4 flex h-11 w-11 translate-y-3 items-center justify-center rounded-full bg-cream text-cocoa-800 opacity-0 shadow-soft transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <HiArrowUpRight />
          </span>
        </div>
        <div className="mt-3 px-1">
          <h3 className="font-display text-[19px] leading-tight text-cocoa-800 transition-colors group-hover:text-rose-600 sm:text-[21px]">{product.name}</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-cocoa-500">
            <span>
              from <span className="font-medium tabular-nums text-cocoa-800">{rs(from)}</span>
            </span>
            {/* Stars only once there are enough reviews to mean something. */}
            {product.numReviews >= 3 && (
              <span className="flex items-center gap-1 text-xs text-cocoa-400">
                <Stars value={product.rating} className="h-3 w-3" /> {product.numReviews}
              </span>
            )}
          </p>
        </div>
      </Link>
      <button onClick={onSave} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-rose-500 shadow-soft backdrop-blur transition hover:scale-110" aria-label={saved ? "Remove from favourites" : "Save to favourites"} aria-pressed={saved}>
        {saved ? <HiHeart /> : <HiOutlineHeart />}
      </button>
    </motion.article>
  );
}

export function ProductSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[4/5] rounded-[28px]" />
      <div className="skeleton mt-4 h-4 w-1/3" />
      <div className="skeleton mt-2 h-6 w-2/3" />
    </div>
  );
}
