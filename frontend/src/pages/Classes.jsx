import { HiOutlineClock, HiOutlineAcademicCap } from "react-icons/hi2";
import { Img, PageLoader, Reveal, SectionHeading } from "../components/ui";
import EnquiryForm from "../components/ui/EnquiryForm";
import { rs } from "../lib/format";
import { useConfig, useSeo } from "../hooks";

const PHOTOS = ["vintage-bow", "unicorn-dream-theme", "rose-swirl-cupcakes", "brownie-gift-box"];

export default function Classes() {
  const config = useConfig();
  useSeo({ title: "Baking classes", description: "Hands-on baking classes in Karachi with Khansa: cake basics, bento & vintage piping, fondant figurines and brownie boxes." });
  if (!config) return <PageLoader />;
  const { classes } = config;

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream py-16 lg:py-20">
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <p className="eyebrow">Baking classes</p>
            <h1 className="mt-3 text-display-lg">
              Bake it yourself, <em className="accent">beautifully</em>
            </h1>
            <p className="mt-5 max-w-lg text-[16px] text-cocoa-500">{classes.intro}</p>
            <p className="mt-3 max-w-lg text-sm text-cocoa-400">Small groups of 4–6, all ingredients and tools included, and you take home everything you bake.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-3">
              {PHOTOS.map((p, i) => (
                <Img key={p} src={`/images/cakes/${p}.webp`} alt="" className={`aspect-square w-full rounded-3xl object-cover ${i % 2 ? "translate-y-6" : ""}`} priority={i < 2} />
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-20">
        {!classes.enabled || !classes.list.length ? (
          <p className="text-center text-cocoa-500">New classes are being planned. Leave your details below and we'll let you know first.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {classes.list.map((c, i) => (
              <Reveal key={c.title} delay={(i % 2) * 0.08}>
                <article className="card flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="min-w-0 text-[1.75rem] leading-tight sm:text-3xl">{c.title}</h2>
                    <span className="shrink-0 whitespace-nowrap pt-1 font-display text-xl text-rose-600 sm:text-2xl">{rs(c.price)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-cocoa-500">
                    <span className="flex items-center gap-1.5">
                      <HiOutlineAcademicCap className="text-rose-500" /> {c.level}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <HiOutlineClock className="text-rose-500" /> {c.duration}
                    </span>
                  </div>
                  <p className="mt-4 flex-1 text-sm text-cocoa-500">{c.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="container-page grid gap-10 lg:grid-cols-[1fr_1.3fr]">
        <SectionHeading align="left" eyebrow="Register your interest" title="Save your" script="seat">
          Tell us which class you'd like and we'll share the next dates and fee details on WhatsApp.
        </SectionHeading>
        <EnquiryForm type="class" subjects={classes.list.map((c) => c.title)} cta="Register interest" />
      </section>
    </>
  );
}
