"use client";

import Image from "next/image";

const stats = [
  { value: "2+", label: "Prime Branches" },
  { value: "50+", label: "Staff Professionals" },
  { value: "10k+", label: "Happy Clients" },
];

const FOUNDERS = [
  { name: "Ms. Jessa Aisa Rivera-Quimada, RN", role: "Co-Founder" },
  { name: "Ms. Jessica Rivera-Lim, RN", role: "Founder" },
];

export default function Leadership() {
  return (
    <section className="bg-blush px-6 py-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.2fr]">
        {/* Framed portrait: a gold outline offset behind a white mat, caption on the mat
            so nothing darkens the photo. Static on purpose (no scroll motion). */}
        <figure className="relative self-center pb-4 pr-4 sm:pb-5 sm:pr-5">
          <div aria-hidden className="absolute inset-0 left-4 top-4 rounded-[28px] border-2 border-coral/50 sm:left-5 sm:top-5" />
          <div className="relative rounded-[28px] bg-white p-3 shadow-[0_24px_60px_-28px_rgba(59,42,31,0.45)] ring-1 ring-coral/20 sm:p-4">
            {/* Gold frame, the same as the Services category cards. */}
            <div className="relative aspect-[2048/1472] overflow-hidden rounded-[20px] border-[3px] border-coral bg-champagne/40 ring-1 ring-champagne/60 ring-offset-2 ring-offset-white">
              <Image
                src="/images/about/founders.jpg"
                alt="The founders of Blush Spa & Aesthetics, Ms. Jessa Aisa Rivera-Quimada, RN and Ms. Jessica Rivera-Lim, RN"
                fill
                sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="flex items-center gap-3 px-2 pb-1 pt-4">
              <span aria-hidden className="h-10 w-1 shrink-0 rounded-full bg-coral" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-coral-dark">
                  Founders of Blush Spa &amp; Aesthetics
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-ink">
                  Ms. Jessa Aisa Rivera-Quimada, RN · Ms. Jessica Rivera-Lim, RN
                </p>
              </div>
            </figcaption>
          </div>
        </figure>

        <div>
          <span className="inline-block rounded-full border border-coral/40 px-4 py-1.5 text-xs font-semibold text-coral-dark">
            Our Founders
          </span>
          <h2 data-m="title" className="mt-4 text-3xl font-semibold text-ink">
            Founded by Nurses, Built on{" "}
            <span className="text-coral">Genuine Care</span>.
          </h2>

          <p className="mt-4 text-ink/70">
            Blush Spa &amp; Aesthetics was founded by Ms. Jessa Aisa Rivera-Quimada, RN and Ms. Jessica
            Rivera-Lim, RN. As registered nurses, they built Blush on the standards of their profession —
            safety, precision and genuine care — and have grown it from a local vision into a trusted name
            for aesthetic excellence.
          </p>
          <p className="mt-4 text-ink/70">
            Our mission is simple yet profound: to empower our clients by
            enhancing their natural beauty through science-backed aesthetic
            treatments and therapeutic spa experiences, all while maintaining
            the highest standards of professional ethics.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {FOUNDERS.map((f) => (
              <li key={f.name} className="rounded-2xl border border-coral/30 bg-white/70 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-coral-dark">{f.role}</p>
                <p className="mt-0.5 font-semibold leading-snug text-ink">{f.name}</p>
              </li>
            ))}
          </ul>

          <div data-m="wave" data-m-v="cascade" className="mt-8 grid grid-cols-3 gap-6 border-t border-ink/10 pt-6">
            {stats.map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-semibold text-coral-dark">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-medium uppercase text-ink/50">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
