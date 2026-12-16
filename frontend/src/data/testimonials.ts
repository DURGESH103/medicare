/**
 * MOCK DATA: placeholder testimonials written for layout purposes.
 * Replace with genuine, consented customer reviews before launch.
 */
import type { Testimonial } from "@/types/content";

export const testimonials: Testimonial[] = [
  {
    id: "sample-1",
    quote:
      "I order my father's monthly medicines here. Someone calls if anything on the prescription is unclear, which puts us both at ease.",
    name: "Sample Customer A",
    detail: "Orders monthly refills",
    rating: 5,
  },
  {
    id: "sample-2",
    quote:
      "Diapers and wipes arrived before the weekend, packed properly. Reordering takes me about a minute on my phone.",
    name: "Sample Customer B",
    detail: "Shops baby care",
    rating: 5,
  },
  {
    id: "sample-3",
    quote:
      "I wasn't sure which blood pressure monitor to buy. The pharmacist asked two questions and suggested the cheaper one.",
    name: "Sample Customer C",
    detail: "Bought a health device",
    rating: 4,
  },
];
