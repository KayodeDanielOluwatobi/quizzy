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

const DARK_PAPER_MAP = {
  tangerine: "#14110E",
  cobalt: "#0B101B",
  berry: "#160C13",
  violet: "#0E0B1A",
  sunflower: "#15110A",
  teal: "#081414",
  lime: "#0A110C",
  black: "#0A0A0B",
};

const THEME_INIT_SCRIPT = `(function(){try{var root=document.documentElement;var t=localStorage.getItem("quizzy_theme")||"light";var d=t==="dark"||(t==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=d?"dark":"light";root.dataset.theme=r;root.style.colorScheme=r;var swatches=${JSON.stringify(ACCENT_SWATCHES.map((s) => ({ id: s.id, hex: s.hex })))};var savedAccent=localStorage.getItem("quizzy_accent");var swatch=swatches[0];if(savedAccent){var low=savedAccent.toLowerCase();for(var i=0;i<swatches.length;i++){if(swatches[i].hex.toLowerCase()===low){swatch=swatches[i];break;}}}root.dataset.accent=swatch.id;var darkMap=${JSON.stringify(DARK_PAPER_MAP)};var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?(darkMap[swatch.id]||"#14110E"):"#F4F1EC");var sb=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(sb)sb.setAttribute("content",d?"black-translucent":"default");var pwa=window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||window.navigator.standalone===true;if(pwa){root.dataset.pwa="true";var vp=document.querySelector('meta[name="viewport"]');if(vp)vp.setAttribute("content","width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no");}}catch(e){}})();`;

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
