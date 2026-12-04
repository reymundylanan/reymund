// The catalog page for any branch added in Admin (/branches/dipolog, ...).
// The two original branches keep their own pages at /branches/pagadian and /branches/robinsons.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BranchGallery from "@/components/branches/BranchGallery";
import BranchExplorer from "@/components/branches/BranchExplorer";
import { fetchActiveBranches, fetchBranchData } from "@/lib/branchCatalog";
import { branchSlug } from "@/lib/branchSlug";

export const dynamic = "force-dynamic";

async function findBranch(slug: string) {
  const branches = await fetchActiveBranches();
  return branches.find((b) => branchSlug(b.name) === slug) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const branch = await findBranch(slug);
  if (!branch) return { title: "Branch not found" };
  return {
    title: `${branch.name} Branch`,
    description: `Blush Spa & Aesthetics at ${branch.name} — hours, location and services. Book your visit online.`,
    alternates: { canonical: `/branches/${slug}` },
  };
}

export default async function DynamicBranchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const branch = await findBranch(slug);
  if (!branch) notFound();

  const { info, categories, galleryPhotos } = await fetchBranchData(branch.name, branch.region ?? "");

  return (
    <>
      <Header />
      <main className="flex-1">
        <BranchGallery name={`Blush Spa Aesthetics - ${branch.name}`} hours={info.hours} photos={galleryPhotos} />
        <BranchExplorer defaultBranchId={branchSlug(branch.name)} categories={categories} branchInfo={info} />
      </main>
      <Footer />
    </>
  );
}
