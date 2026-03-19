import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AtmosView — Meteorological Intelligence Platform",
    template: "%s · AtmosView",
  },
  description:
    "Real-time meteorological data visualization. GFS and WRF model outputs for Central Asia — temperature, pressure, wind, precipitation, humidity.",
  keywords: [
    "weather",
    "meteorology",
    "GFS",
    "WRF",
    "Central Asia",
    "atmospheric data",
    "weather visualization",
  ],
};

export const viewport: Viewport = {
  themeColor: "#060B14",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">{children}</body>
    </html>
  );
}
