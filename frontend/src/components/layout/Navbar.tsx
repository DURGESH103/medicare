import Link from "next/link";
import { SearchBar } from "@/components/shop/SearchBar";
import { Logo } from "@/components/ui/Logo";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/api";
import { DesktopNav } from "./DesktopNav";
import { HeaderActions } from "./HeaderActions";
import { MobileMenu } from "./MobileMenu";

export async function Navbar() {
  const categories = await getCategories();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="container-page flex h-16 items-center gap-2 lg:h-20 lg:gap-6">
          <MobileMenu />
          <Link href="/" aria-label={`${siteConfig.name} home`} className="mr-auto rounded-full lg:mr-0">
            <Logo />
          </Link>
          <DesktopNav categories={categories} />
          <SearchBar className="ml-auto hidden max-w-sm flex-1 md:block" />
          <HeaderActions />
        </div>
      </header>
      {/* Phones get a full-width search that scrolls away with the page. */}
      <div className="container-page pt-3 md:hidden">
        <SearchBar />
      </div>
    </>
  );
}
