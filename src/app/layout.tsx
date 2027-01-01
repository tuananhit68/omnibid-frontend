import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: "OmniBid – Sàn đấu giá trực tuyến",
  description: "Sàn đấu giá trực tuyến minh bạch, chuẩn xác và đáng tin cậy.",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "OmniBid",
    title: "OmniBid – Sàn đấu giá trực tuyến",
    description: "Sàn đấu giá trực tuyến minh bạch, chuẩn xác và đáng tin cậy.",
  },
  twitter: {
    card: "summary_large_image",
    title: "OmniBid – Sàn đấu giá trực tuyến",
    description: "Sàn đấu giá trực tuyến minh bạch, chuẩn xác và đáng tin cậy.",
  },
  icons: {
    icon: [
      {
        url: "/favicon-32.png?v=3",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-dark-32.png?v=3",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/favicon-light.svg?v=3",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-dark.svg?v=3",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0037B0",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-bg text-text">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
