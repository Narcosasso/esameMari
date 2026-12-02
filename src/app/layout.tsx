import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { SWRegister } from "@/components/SWRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Biochimica · Allenamento esame", template: "%s · Biochimica" },
  description: "Quiz di Biochimica Generale a livello d'esame di Medicina: allenamento, simulazioni a tempo e ripasso degli errori.",
  manifest: "/manifest.webmanifest",
  applicationName: "Biochimica",
  appleWebApp: { capable: true, title: "Biochimica", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f4ef",
};

// Applica il tema prima del primo paint, per evitare lampi chiaro/scuro.
const themeScript = `(function(){try{var t="system";var r=localStorage.getItem("biochimica-quiz:progress:v1");if(r){var d=JSON.parse(r);t=(d&&d.impostazioni&&d.impostazioni.tema)||"system"}var s=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=s?"dark":"light"}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
        <SWRegister />
      </body>
    </html>
  );
}
