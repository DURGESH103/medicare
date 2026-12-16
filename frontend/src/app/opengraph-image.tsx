import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { BrandMark } from "@/lib/brand-mark";

export const alt = `${siteConfig.name}: ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const { name, tagline, theme } = siteConfig;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff", color: theme.ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 700, paddingLeft: 80 }}>
          <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -3 }}>{name}</div>
          <div style={{ fontSize: 40, marginTop: 12, opacity: 0.75 }}>{tagline}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 500 }}>
          <BrandMark width={460} />
        </div>
      </div>
    ),
    size,
  );
}
