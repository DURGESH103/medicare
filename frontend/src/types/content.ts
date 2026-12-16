export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  points?: string[];
}

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  topic: string;
  image: string;
  imageAlt: string;
  readingMinutes: number;
  sections: ArticleSection[];
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  detail: string;
  rating: number;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface FaqGroup {
  title: string;
  items: Faq[];
}
