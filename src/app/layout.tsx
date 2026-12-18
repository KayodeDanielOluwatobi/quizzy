import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "./providers";
import { ACCENT_SWATCHES, APP_NAME, APP_TAGLINE } from "@/lib/brand";
import "katex/dist/katex.min.css";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} · ${APP_TAGLINE}`,
  description:
    "Learn smarter, remember deeper, and walk into every exam ready.",
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/icon-192.png",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
};

export const viewport: Viewport = {
  themeColor: "#F4F1EC",
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var root=document.documentElement;var t=localStorage.getItem("quizzy_theme")||"light";var d=t==="dark"||(t==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);root.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"#14130F":"#F4F1EC");var swatches=${JSON.stringify(ACCENT_SWATCHES)};var savedAccent=localStorage.getItem("quizzy_accent");var swatch=swatches[0];if(savedAccent){var low=savedAccent.toLowerCase();for(var i=0;i<swatches.length;i++){if(swatches[i].hex.toLowerCase()===low){swatch=swatches[i];break;}}}root.dataset.accent=swatch.id;if(d&&swatch.id==="black"){root.style.setProperty("--accent","#F4F1EC");root.style.setProperty("--accent-tint","rgba(244, 241, 236, 0.14)");root.style.setProperty("--on-accent","#14130F");root.style.setProperty("--accent-glow","rgba(244, 241, 236, 0.14)");}else{var eh=(d&&swatch.darkHex)?swatch.darkHex:swatch.hex;var eo=(d&&swatch.darkOnAccent)?swatch.darkOnAccent:swatch.onAccent;var eg=(d&&swatch.darkGlow)?swatch.darkGlow:swatch.glow;root.style.setProperty("--accent",eh);root.style.setProperty("--accent-tint",d?"color-mix(in srgb, "+eh+" 20%, #1E1C18)":swatch.tint);root.style.setProperty("--on-accent",eo);root.style.setProperty("--accent-glow",eg);}root.style.setProperty("--accent-on-dark",swatch.id==="black"?"#FFFFFF":(swatch.darkHex||swatch.hex));root.style.setProperty("--on-accent-dark",swatch.id==="black"?"#1C1B19":(swatch.darkOnAccent||swatch.onAccent));var pwa=window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||window.navigator.standalone===true;if(pwa){root.dataset.pwa="true";var vp=document.querySelector('meta[name="viewport"]');if(vp)vp.setAttribute("content","width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${bricolage.variable} ${jakarta.variable} font-sans antialiased bg-paper text-ink selection:bg-accent-tint selection:text-ink`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
