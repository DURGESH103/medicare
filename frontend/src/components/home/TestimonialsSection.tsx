import { SectionHeading } from "@/components/ui/SectionHeading";
import { testimonials } from "@/data/testimonials";
import { TestimonialCard } from "./TestimonialCard";

export function TestimonialsSection() {
  if (testimonials.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-heading" className="overflow-hidden pb-14 md:pb-24">
      <div className="container-page">
        <SectionHeading id="testimonials-heading" title="What customers say" className="!mb-4 md:!mb-6" />
        <ul tabIndex={0} aria-label="Customer reviews" className="snap-row -mx-5 scroll-px-5 gap-4 px-5 pt-1 pb-8 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
          {testimonials.map((testimonial) => (
            <li key={testimonial.id} className="w-[85%] md:w-auto">
              <TestimonialCard testimonial={testimonial} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
