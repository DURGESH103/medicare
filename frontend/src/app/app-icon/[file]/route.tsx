import { ImageResponse } from "next/og";
import { BrandMark } from "@/lib/brand-mark";

const files: Record<string, { size: number; maskable?: boolean }> = {
  "192.png": { size: 192 },
  "512.png": { size: 512 },
  "maskable-512.png": { size: 512, maskable: true },
};

export const generateStaticParams = () => Object.keys(files).map((file) => ({ file }));

/** Icons for the installed app, see manifest.ts. */
export async function GET(_request: Request, { params }: RouteContext<"/app-icon/[file]">) {
  const icon = files[(await params).file];
  if (!icon) return new Response("Not found", { status: 404 });
  const { size, maskable } = icon;
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: "#fff",
          borderRadius: maskable ? 0 : size * 0.22,
        }}
      >
        {/* Only the middle 80% of a maskable icon is sure to be visible. */}
        <BrandMark width={size * (maskable ? 0.62 : 0.78)} />
      </div>
    ),
    { width: size, height: size },
  );
}
