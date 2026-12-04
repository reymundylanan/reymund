import { aboutLocations } from "@/lib/data";
import { fetchActiveBranches, type ActiveBranch } from "@/lib/branchCatalog";
import { branchCatalogHref, branchSlug } from "@/lib/branchSlug";
import { branchPitch, type BranchStats } from "@/lib/branchGuide";
import { getBranchStats } from "@/lib/supabase/queries/branchStats";
import LocationsGrid, { type LocationCard } from "@/components/about/LocationsGrid";

// Each About-page location ↔ its branch in the database, booking id and page.
const LINKS: Record<string, { branch: string; place: string; kind: BranchStats["kind"]; href: string; booking: string }> = {
  "one-cecilia-center": { branch: "One Cecilia Center", place: "One Cecilia Center", kind: "flagship", href: "/branches/pagadian", booking: "one-cecilia-center" },
  "robinson-pagadian": { branch: "Robinsons Pagadian", place: "Robinsons Mall", kind: "mall", href: "/branches/robinsons", booking: "robinson-mall" },
};

const FALLBACK_IMAGE = "/images/hero/clinic.jpeg";

/** A branch photo next/image can load (our own files or Supabase storage); otherwise the default. */
function safeImage(url: string | null): string {
  if (!url) return FALLBACK_IMAGE;
  if (url.startsWith("/")) return url;
  const storage = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/`;
  return url.startsWith(`${storage}public/`) || url.startsWith(`${storage}sign/`) ? url : FALLBACK_IMAGE;
}

/** "Amatong Road Extension, Miputak, Dipolog City, Philippines, 7100" -> "Dipolog City". */
function cityOf(b: ActiveBranch): string {
  const city = (b.address ?? "").split(",").map((p) => p.trim()).find((p) => /\bcity\b/i.test(p));
  return city ?? b.region ?? b.name;
}

export default async function Locations() {
  const active = await fetchActiveBranches();
  const isActive = (name: string) => active.length === 0 || active.some((b) => b.name === name);
  // The original branches keep their written introductions; any branch added in Admin follows.
  const known = aboutLocations.filter((l) => LINKS[l.id] && isActive(LINKS[l.id].branch));
  const added = active.filter((b) => !Object.values(LINKS).some((l) => l.branch === b.name));
  const stats = await getBranchStats([
    ...known.map((l) => ({ name: LINKS[l.id].branch, place: LINKS[l.id].place, kind: LINKS[l.id].kind })),
    ...added.map((b) => ({ name: b.name, place: b.name, kind: "branch" as const })),
  ]);
  const addedCards: LocationCard[] = added.map((b) => {
    const s = stats[b.name];
    return {
      id: branchSlug(b.name),
      name: `${b.name} Branch`,
      subtitle: cityOf(b),
      description: `Blush Spa & Aesthetics in ${cityOf(b)}. See its services, opening hours and directions, or book a visit.`,
      image: safeImage(b.image_url),
      href: branchCatalogHref(b.name),
      bookingBranchId: branchSlug(b.name),
      stats: s,
      pitch: branchPitch(s),
    };
  });
  const cards: LocationCard[] = known.map((l) => {
    const link = LINKS[l.id];
    const s = stats[link.branch];
    return {
      id: l.id,
      name: l.name,
      subtitle: l.subtitle,
      description: l.description,
      image: l.image,
      href: link.href,
      bookingBranchId: link.booking,
      stats: s,
      pitch: branchPitch(s),
    };
  });
  cards.push(...addedCards);

  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <div className="text-center">
        <h2 className="text-3xl font-semibold text-ink">
          Our <span className="text-coral">Premier</span> Locations
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-ink/60">
          Visit us at any of our {cards.length} branches. Point at (or tap) a branch and GlowSync AI will show you around.
        </p>
        <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-coral" />
      </div>
      <LocationsGrid locations={cards} />
    </section>
  );
}
