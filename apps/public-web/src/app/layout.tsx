import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "VoltRide | Pakistan's First 100% Electric Bike Ride-Hailing Platform",
  description: "Affordable, green, on-demand electric motorcycle rides nationwide across Pakistan. Negotiate fares transparently, zero petrol emissions, 100% verified EV drivers.",
  keywords: ["Electric Bike Pakistan", "Bykea Alternative", "inDrive Electric Bike", "VoltRide Pakistan", "EV Ride Hailing Pakistan"],
  authors: [{ name: "VoltRide Mobility Pakistan" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossOrigin="" />
      </head>
      <body className="antialiased min-h-screen flex flex-col selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
