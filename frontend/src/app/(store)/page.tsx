import { BestSellers } from "@/components/home/BestSellers";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { Hero } from "@/components/home/Hero";
import { InstallBanner } from "@/components/home/InstallBanner";
import { Newsletter } from "@/components/home/Newsletter";
import { PromoBanner } from "@/components/home/PromoBanner";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { TrustBar } from "@/components/home/TrustBar";
import { WellnessSection } from "@/components/home/WellnessSection";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustBar />
      <CategoriesSection />
      <FeaturedProducts />
      <PromoBanner />
      <WhyChooseUs />
      <BestSellers />
      <WellnessSection />
      <TestimonialsSection />
      <InstallBanner />
      <Newsletter />
    </>
  );
}
