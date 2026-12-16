import type { SocialPlatform } from "@/types/site";

/** Brand glyphs, drawn here because Lucide no longer ships them. */
const paths: Record<SocialPlatform, string> = {
  instagram:
    "M12 2c2.7 0 3 0 4.1.1 2.5.1 4.7 1.2 5.5 4 .3 1 .4 1.5.4 5.9s-.1 4.9-.4 5.9c-.8 2.8-3 3.9-5.5 4-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-2.5-.1-4.7-1.2-5.5-4C2.1 16.9 2 16.4 2 12s.1-4.9.4-5.9c.8-2.8 3-3.9 5.5-4C9 2 9.3 2 12 2zm0 2c-3.9 0-4.3 0-5.2.2-1.3.3-2.2 1-2.5 2.5C4 7.6 4 8 4 12s0 4.4.3 5.3c.3 1.5 1.2 2.2 2.5 2.5.9.2 1.3.2 5.2.2s4.3 0 5.2-.2c1.3-.3 2.2-1 2.5-2.5.3-.9.3-1.3.3-5.3s0-4.4-.3-5.3c-.3-1.5-1.2-2.2-2.5-2.5C16.3 4 15.9 4 12 4zm0 3.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6zm0 2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zm5.1-3.4a1.150 1.150 0 1 1 0 2.3 1.150 1.150 0 0 1 0-2.3z",
  facebook: "M13.5 22v-8h2.8l.5-3.3h-3.3V8.6c0-1 .4-1.7 1.8-1.7h1.6V4c-.6-.1-1.5-.2-2.4-.2-2.5 0-4.2 1.5-4.2 4.3v2.6H7.5V14h2.8v8z",
  x: "M17.7 3h3.1l-6.7 7.7L22 21h-6.2l-4.8-6.3L5.4 21H2.3l7.2-8.2L2 3h6.3l4.4 5.8zm-1.1 16.2h1.7L7.5 4.7H5.6z",
  youtube: "M21.6 7.2c-.2-.9-.9-1.5-1.7-1.7C18.3 5 12 5 12 5s-6.3 0-7.9.5c-.8.2-1.5.8-1.7 1.7C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.5 1.7 1.7C5.7 19 12 19 12 19s6.3 0 7.9-.5c.8-.2 1.5-.8 1.7-1.7.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z",
  linkedin: "M6.9 8.7H3.6V20h3.3zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.5c0-3.4-1.8-5-4.2-5-2 0-2.8 1.1-3.3 1.8V8.7H9.6V20h3.3v-6.3c0-1.4.6-2.5 2-2.5 1.5 0 2.2 1 2.2 2.6V20h3.3z",
};

export const socialNames: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

export function SocialIcon({ platform, className }: { platform: SocialPlatform; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={className}>
      <path d={paths[platform]} />
    </svg>
  );
}
