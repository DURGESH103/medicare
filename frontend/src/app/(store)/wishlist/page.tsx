import type { Metadata } from "next";
import { WishlistView } from "@/components/product/WishlistView";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <>
      <PageHeader title="Wishlist" />
      <div className="container-page pb-16 md:pb-24">
        <WishlistView />
      </div>
    </>
  );
}
