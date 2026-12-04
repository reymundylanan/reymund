// The web address of a branch's catalog page, made from its name
// ("Dipolog" -> "/branches/dipolog"). Shared by the server page and the browser list.

/** The two original branches keep the addresses they've always had. */
export const LEGACY_BRANCH_HREF: Record<string, string> = {
  "One Cecilia Center": "/branches/pagadian",
  "Robinsons Pagadian": "/branches/robinsons",
};

/** Names already taken by fixed pages under /branches. */
const RESERVED = new Set(["pagadian", "robinsons"]);

export function branchSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return RESERVED.has(slug) ? `${slug}-branch` : slug || "branch";
}

export function branchCatalogHref(name: string): string {
  return LEGACY_BRANCH_HREF[name] ?? `/branches/${branchSlug(name)}`;
}
