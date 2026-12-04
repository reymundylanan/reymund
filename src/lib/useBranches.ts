"use client";

// The public list of branches: every *active* branch in the database, so a branch
// added in Admin shows up on the site by itself. The two original branches keep
// their fixed ids (used by booking and links) and details from lib/data.

import { useEffect, useState } from "react";
import { branchContacts, type BranchContact } from "@/lib/data";
import { createClient } from "@/lib/supabase/client";
import { branchCatalogHref, branchSlug } from "@/lib/branchSlug";

export type PublicBranch = BranchContact & { catalogHref: string };

type BranchRow = {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: unknown;
  facebook: string | null;
  region: string | null;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const STATIC_LIST: PublicBranch[] = branchContacts.map((b) => ({ ...b, catalogHref: branchCatalogHref(b.name) }));

function fromRow(row: BranchRow): PublicBranch {
  const legacy = branchContacts.find((b) => b.name === row.name);
  if (legacy) {
    return {
      ...legacy,
      address: row.address || legacy.address,
      phone: row.phone || legacy.phone,
      catalogHref: branchCatalogHref(legacy.name),
    };
  }
  const time = typeof row.hours === "string" ? row.hours : "";
  return {
    id: branchSlug(row.name),
    name: row.name,
    rating: 0, // no reviews yet: the star is hidden
    area: row.region ?? "",
    address: row.address ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    facebook: row.facebook ?? "",
    open: true,
    hours: DAYS.map((day) => ({ day, time })),
    catalogHref: branchCatalogHref(row.name),
  };
}

/** Original branches first (in their usual order), then new ones oldest first. */
function order(list: PublicBranch[]): PublicBranch[] {
  const rank = (b: PublicBranch) => {
    const i = branchContacts.findIndex((c) => c.id === b.id);
    return i === -1 ? branchContacts.length : i;
  };
  return list.map((b, i) => ({ b, i })).sort((x, y) => rank(x.b) - rank(y.b) || x.i - y.i).map(({ b }) => b);
}

let cache: PublicBranch[] | null = null;
let pending: Promise<PublicBranch[]> | null = null;

export function loadBranches(): Promise<PublicBranch[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= (async () => {
    const { data, error } = await createClient()
      .from("branches")
      .select("name, address, phone, email, hours, facebook, region")
      .eq("status", "active")
      .order("created_at");
    pending = null;
    if (error || !data) return STATIC_LIST; // offline or blocked: keep the built-in list
    cache = order((data as BranchRow[]).map(fromRow));
    return cache;
  })();
  return pending;
}

/** Starts with the built-in list, then switches to the live one. */
export function useBranches(): PublicBranch[] {
  const [list, setList] = useState<PublicBranch[]>(() => cache ?? STATIC_LIST);
  useEffect(() => {
    let live = true;
    loadBranches().then((l) => { if (live) setList(l); });
    return () => { live = false; };
  }, []);
  return list;
}
