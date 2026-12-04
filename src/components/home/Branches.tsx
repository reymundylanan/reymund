"use client";

import { useEffect, useState } from "react";
import { MapPin, Navigation, Phone } from "lucide-react";
import { useBranches } from "@/lib/useBranches";
import { createClient } from "@/lib/supabase/client";

function parseTime12h(s: string): number | null {
  const m = s.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = parseInt(m[1]);
  const min = parseInt(m[2]);
  const p = m[3].toUpperCase();
  if (p === "PM" && h !== 12) h += 12;
  if (p === "AM" && h === 12) h = 0;
  return h * 60 + min;
}

function isOpenNow(hours: string, now: Date): boolean {
  const parts = hours.split(" - ");
  if (parts.length !== 2) return false;
  const open = parseTime12h(parts[0]);
  const close = parseTime12h(parts[1]);
  if (open == null || close == null) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  return cur >= open && cur < close;
}

export default function Branches() {
  const branches = useBranches();
  const [selected, setSelected] = useState<string>(branches[0]?.id ?? "");
  const [dbHours, setDbHours] = useState<Record<string, string>>({});
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const supabase = createClient();
    supabase.from("branches").select("name, hours").then(({ data }) => {
      if (!data) return;
      const hrs: Record<string, string> = {};
      for (const row of data) {
        if (row.name && row.hours) {
          hrs[row.name as string] = typeof row.hours === "string" ? row.hours : String(row.hours);
        }
      }
      setDbHours(hrs);
    });
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const selectedBranch = branches.find((b) => b.id === selected) ?? branches[0];
  if (!selectedBranch) return null;
  const mapQuery = encodeURIComponent(selectedBranch.address);
  const mapSrc = `https://www.google.com/maps?q=${mapQuery}&output=embed`;
  const contact = selectedBranch;

  return (
    <section id="branches" data-m="branches" className="mx-auto max-w-7xl px-6 py-20">
      {/* One warm, gold-edged panel: words and branches on the left, the map
          in a gold frame on the right. */}
      <div className="relative isolate overflow-hidden rounded-[2rem] border border-[#efe3c6] bg-gradient-to-br from-white via-[#fffaf0] to-[#f7ecd2] p-6 shadow-[0_30px_60px_-40px_rgba(70,48,18,0.45)] sm:p-10">
        <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,164,74,0.22),transparent_65%)]" />
        <span aria-hidden className="pointer-events-none absolute -bottom-28 -right-20 -z-10 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(201,164,74,0.18),transparent_65%)]" />

        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-stretch">
          <div className="flex flex-col">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-coral-dark">
              <span aria-hidden className="h-px w-8 bg-champagne" />
              Find Us Near You
            </p>
            <h2 data-m="title" className="mt-3 max-w-lg text-3xl font-semibold text-ink sm:text-4xl">
              Luxury Comfort at Every Corner
            </h2>
            <p className="mt-3 max-w-xl text-ink/60">
              With {branches.length} locations, our sanctuary is never too far.
              Each branch features our synchronized design language and premium
              facilities.
            </p>

            <div data-m-list className="mt-8 space-y-4">
          {branches.map((branch) => {
            const hoursStr = dbHours[branch.name] ?? branch.hours[now.getDay()]?.time ?? "";
            const open = hoursStr ? isOpenNow(hoursStr, now) : branch.open;
            return (
              <button
                key={branch.id}
                onClick={() => setSelected(branch.id)}
                className={`flex w-full gap-4 rounded-2xl border p-4 text-left transition duration-300 ${
                  selected === branch.id
                    ? "border-coral bg-gradient-to-br from-[#fff8e8] to-[#f8ecd0] shadow-[0_14px_28px_-20px_rgba(168,132,58,0.7)]"
                    : "border-[#efe3c6] bg-white/80 hover:border-coral/50 hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                    selected === branch.id
                      ? "bg-coral text-white"
                      : "bg-blush text-coral-dark"
                  }`}
                >
                  <MapPin className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-ink">{branch.name}</h3>
                    {open ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">Open</span>
                    ) : (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-600">Closed</span>
                    )}
                  </div>
                  <p className="text-sm text-ink/50">{hoursStr}</p>
                  <p className="mt-1 text-sm text-ink/60">{branch.address}</p>
                </div>
              </button>
            );
          })}
            </div>
          </div>

        {/* The map in a fine gold frame. */}
        <div data-m-map className="rounded-[1.6rem] bg-gradient-to-br from-[#e9c868] via-[#f7e7bd] to-[#c9a24a] p-[3px] shadow-[0_24px_48px_-28px_rgba(70,48,18,0.55)]">
        <div className="flex h-full flex-col overflow-hidden rounded-[1.45rem] bg-skin/60">
          <iframe
            key={mapSrc}
            title={`Map to ${selectedBranch.name}`}
            src={mapSrc}
            width="100%"
            height="100%"
            style={{ minHeight: 320, border: 0, display: "block", flex: 1 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3">
            <p className="text-sm font-semibold text-ink">{selectedBranch.name}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white transition hover:bg-coral-dark"
              >
                <Navigation className="h-4 w-4" aria-hidden /> Get directions
              </a>
              {contact?.phone && (
                <a
                  href={`tel:${contact.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-1.5 rounded-full border border-nude px-4 py-2 text-sm font-semibold text-ink/80 transition hover:border-coral hover:text-coral-dark"
                >
                  <Phone className="h-4 w-4" aria-hidden /> Call
                </a>
              )}
            </div>
          </div>
        </div>
        </div>
        </div>
      </div>
    </section>
  );
}
