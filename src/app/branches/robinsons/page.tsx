import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BranchGallery from "@/components/branches/BranchGallery";
import BranchExplorer from "@/components/branches/BranchExplorer";
import { fetchBranchData } from "@/lib/branchCatalog";

// Services, photos and hours change in Admin: read them on every visit.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Robinsons Pagadian Branch",
  description: "Blush Spa & Aesthetics at Robinsons Pagadian — hours, location and services. Book your visit online.",
  alternates: { canonical: "/branches/robinsons" },
};

export default async function RobinsonsBranchPage() {
  const { info, categories, galleryPhotos } = await fetchBranchData("Robinsons Pagadian", "Robinsons Pagadian");

  return (
    <>
      <Header />
      <main className="flex-1">
        <BranchGallery
          name="Blush Spa Aesthetics - Robinsons Pagadian"
          hours={info.hours}
          photos={galleryPhotos}
        />
        <BranchExplorer defaultBranchId="robinson-mall" categories={categories} branchInfo={info} />
      </main>
      <Footer />
    </>
  );
}
