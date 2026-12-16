import { Stars } from "@/components/ui/Rating";
import type { Testimonial } from "@/types/content";

export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <figure className="flex h-full flex-col rounded-panel bg-white p-6 shadow-card ring-1 ring-line md:p-8">
      <Stars value={testimonial.rating} />
      <blockquote className="mt-4 mb-6 text-lg leading-relaxed">
        <p>“{testimonial.quote}”</p>
      </blockquote>
      <figcaption className="mt-auto">
        <span className="block font-semibold">{testimonial.name}</span>
        <span className="text-sm text-ink-600">{testimonial.detail}</span>
      </figcaption>
    </figure>
  );
}
