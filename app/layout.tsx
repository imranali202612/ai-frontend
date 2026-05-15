import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RouteProgress } from "@/components/app/route-progress";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "MIA Studio · Autonomous restaurant intelligence",
    template: "%s · MIA Studio",
  },
  description:
    "MIA quietly watches your restaurant, drafts personalized SMS and email campaigns with a limited-time coupon, and waits for your one-tap approval. By Innowi.",
  applicationName: "MIA Studio",
  authors: [{ name: "Innowi" }],
  creator: "Innowi",
  publisher: "Innowi",
  openGraph: {
    type: "website",
    siteName: "MIA Studio",
    title: "MIA Studio · Autonomous restaurant intelligence",
    description:
      "Quiet hour? MIA writes the campaign. You tap approve. Built by Innowi for restaurants that want their evenings full.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MIA Studio · Autonomous restaurant intelligence",
    description: "Quiet hour? MIA writes the campaign. You tap approve.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <ThemeProvider>
          <QueryProvider>
            <TooltipProvider delayDuration={300}>
              <Suspense fallback={null}>
                <RouteProgress />
              </Suspense>
              {children}
              <Toaster position="top-right" richColors closeButton />
            </TooltipProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
