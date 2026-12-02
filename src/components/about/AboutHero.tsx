import Image from "next/image";

const FOUNDERS = [
  { name: "Ms. Jessa Aisa Rivera-Quimada, RN", role: "Co-Founder" },
  { name: "Ms. Jessica Rivera-Lim, RN", role: "Founder" },
];

const FOUNDER_NAMES = "Ms. Jessa Aisa Rivera-Quimada, RN and Ms. Jessica Rivera-Lim, RN";

export default function AboutHero() {
  return (
    <section className="relative overflow-hidden bg-cream px-6 py-16 sm:py-20">
      {/* Soft gold glow behind the text and the photo. */}
      <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-champagne/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 right-0 h-[28rem] w-[28rem] rounded-full bg-skin/70 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <span className="inline-block rounded-full border border-coral/40 bg-white/70 px-4 py-1.5 text-xs font-semibold text-coral-dark">
            Est. in Pagadian City
          </span>
          <h1 data-m="title" className="mt-4 text-5xl font-semibold text-ink">
            Elegance
            <br />
            <span className="italic text-coral">Redefined.</span>
          </h1>
          <p className="mt-5 max-w-xl text-ink/70">
            Blush Spa &amp; Aesthetics was founded by two registered nurses, {FOUNDER_NAMES}, to bring
            world-class spa and aesthetic care to Pagadian City — crafted with precision and delivered
            with a heart for quality care.
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {FOUNDERS.map((f) => (
              <li key={f.name} className="rounded-2xl border border-champagne bg-white/80 px-5 py-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-coral-dark">{f.role}</p>
                <p className="mt-1 font-semibold leading-snug text-ink">{f.name}</p>
              </li>
            ))}
          </ul>
        </div>

        <figure data-m="clip-photo" className="relative mx-auto w-full max-w-md lg:max-w-none">
          {/* Fine gold frame offset behind the photo. */}
          <div aria-hidden className="absolute -right-3 -top-3 h-full w-full rounded-[2rem] border border-coral/50 sm:-right-4 sm:-top-4" />
          <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] bg-skin shadow-[0_24px_48px_-24px_rgba(120,90,40,0.45)]">
            <Image
              src="/images/about/about1.jpg"
              alt={`The founders of Blush Spa & Aesthetics, ${FOUNDER_NAMES}`}
              fill
              priority
              sizes="(min-width: 1024px) 480px, 90vw"
              className="object-cover object-left contrast-[1.15] saturate-[1.15]"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/30 to-transparent px-5 pb-5 pt-16 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">The Founders</p>
              <p className="mt-1 text-sm font-semibold leading-snug">
                Ms. Jessa Aisa Rivera-Quimada, RN
                <br />
                Ms. Jessica Rivera-Lim, RN
              </p>
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}
