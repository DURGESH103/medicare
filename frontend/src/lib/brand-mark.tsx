import { siteConfig } from "@/config/site";

/** The capsule mark built from plain boxes, for generated icons and share images. */
export function BrandMark({ width }: { width: number }) {
  const { primary, ink } = siteConfig.theme;
  const height = width * 0.52;
  return (
    <div style={{ display: "flex", width, height, transform: "rotate(-45deg)" }}>
      <div style={{ width: "50%", height: "100%", background: primary, borderRadius: `${height}px 0 0 ${height}px` }} />
      <div style={{ width: "50%", height: "100%", background: ink, borderRadius: `0 ${height}px ${height}px 0` }} />
    </div>
  );
}
