import { FaWhatsapp, FaInstagram } from "react-icons/fa6";
import { HiOutlineMapPin, HiOutlineClock, HiOutlineEnvelope, HiOutlineBuildingOffice2 } from "react-icons/hi2";
import { PageLoader, Reveal, Sprinkles } from "../components/ui";
import EnquiryForm from "../components/ui/EnquiryForm";
import { useConfig, useSeo } from "../hooks";

export default function Contact() {
  const config = useConfig();
  useSeo({ title: "Contact", description: "Get in touch with Cake By Khansa for custom cakes, corporate orders and events in Karachi." });
  if (!config) return <PageLoader />;
  const b = config.brand;

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-12 pt-16">
        <Sprinkles />
        <div className="container-page relative text-center">
          <Reveal>
            <p className="eyebrow">Contact</p>
            <h1 className="mt-3 text-display-lg">
              Let's talk <span className="script">cake</span>
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-cocoa-500">The quickest way to reach us is WhatsApp. For events, corporate orders and bulk boxes, send us the details below.</p>
          </Reveal>
        </div>
      </section>

      <section className="container-page grid gap-10 pb-10 lg:grid-cols-[1fr_1.4fr]">
        <Reveal className="space-y-4">
          <a href={`https://wa.me/${b.whatsapp}`} target="_blank" rel="noreferrer" className="card flex items-center gap-4 p-6 transition hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-xl text-white">
              <FaWhatsapp />
            </span>
            <span>
              <span className="block font-medium text-cocoa-800">WhatsApp</span>
              <span className="text-sm text-cocoa-500">{b.phone}</span>
            </span>
          </a>
          <a href={`https://instagram.com/${b.instagram}`} target="_blank" rel="noreferrer" className="card flex items-center gap-4 p-6 transition hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] text-xl text-white">
              <FaInstagram />
            </span>
            <span>
              <span className="block font-medium text-cocoa-800">Instagram</span>
              <span className="text-sm text-cocoa-500">@{b.instagram}</span>
            </span>
          </a>
          <div className="card space-y-4 p-6 text-sm text-cocoa-600">
            <p className="flex gap-3">
              <HiOutlineMapPin className="mt-0.5 h-4 w-4 text-rose-500" /> Home studio, {b.area}, {b.city} (pickup by appointment)
            </p>
            <p className="flex gap-3">
              <HiOutlineClock className="mt-0.5 h-4 w-4 text-rose-500" /> {b.hours}
            </p>
            <a href={`mailto:${b.email}`} className="flex gap-3 hover:text-rose-600">
              <HiOutlineEnvelope className="mt-0.5 h-4 w-4 text-rose-500" /> {b.email}
            </a>
            <p className="flex gap-3">
              <HiOutlineBuildingOffice2 className="mt-0.5 h-4 w-4 text-rose-500" /> Offices, schools & events: logo cakes, sheet cakes, cupcake and brownie boxes in bulk.
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <EnquiryForm type="corporate" withDate subjects={["Custom cake question", "Corporate / office order", "School or event order", "Wedding & dessert table", "Something else"]} />
        </Reveal>
      </section>
    </>
  );
}
