import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Shared renderer for the Open Graph + Twitter social cards. Kept OUT of the
// app/ route tree so route-segment config (runtime/size/alt/contentType) is
// never re-exported between routes — Next.js forbids re-exporting `runtime`,
// which broke the build. Each image route declares its own config literally
// and calls this to produce the image.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "MIA — Autonomous restaurant intelligence by Innowi";
export const OG_CONTENT_TYPE = "image/png";

export async function renderOgCard() {
  const logo = await readFile(
    join(process.cwd(), "public/brand/mia-wordmark-dark.png"),
  );
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const stroke = "rgba(255,255,255,0.14)";

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background:
            "linear-gradient(135deg, #0b3b44 0%, #116b62 52%, #1ea08e 100%)",
          color: "#ffffff",
        }}
      >
        {/* Faint brand watermark + food glyphs filling the right side */}
        <div
          style={{
            position: "absolute",
            right: -30,
            top: 250,
            fontSize: 300,
            fontWeight: 800,
            letterSpacing: -12,
            color: "rgba(255,255,255,0.05)",
            display: "flex",
          }}
        >
          MIA
        </div>
        <svg
          style={{ position: "absolute", right: 96, top: 120 }}
          width="92"
          height="92"
          viewBox="0 0 24 24"
          fill="none"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Z" />
        </svg>
        <svg
          style={{ position: "absolute", right: 250, bottom: 96 }}
          width="80"
          height="80"
          viewBox="0 0 24 24"
          fill="none"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 2v2" />
          <path d="M14 2v2" />
          <path d="M6 2v2" />
          <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 0 1 0 8h-1" />
        </svg>

        {/* Top — white wordmark + by Innowi */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <img src={logoSrc} width={196} height={73} />
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.72)",
            }}
          >
            by Innowi
          </div>
        </div>

        {/* Headline (two even lines) + tagline */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: -2.5,
            }}
          >
            <div style={{ display: "flex" }}>Faster recovery.</div>
            <div style={{ display: "flex" }}>Smarter guests.</div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 32,
              fontSize: 32,
              lineHeight: 1.4,
              maxWidth: 860,
              color: "rgba(255,255,255,0.86)",
            }}
          >
            Autonomous restaurant intelligence — MIA spots the slowdown, drafts
            the campaign, and waits for your one-tap approval.
          </div>
        </div>

        {/* Bottom accent */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 25,
            color: "rgba(255,255,255,0.82)",
          }}
        >
          <div
            style={{
              display: "flex",
              width: 14,
              height: 14,
              borderRadius: 99,
              background: "#5eead4",
            }}
          />
          <div style={{ display: "flex" }}>
            SMS + email · one-tap approval · revenue attributed
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
