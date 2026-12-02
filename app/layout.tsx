import type { Metadata } from "next";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollTop from "@/components/ScrollTop";
import NavProgress from "@/components/NavProgress";
import ThemeProvider from "@/components/ThemeProvider";

// عنوان الموقع الكامل: ضروري ليصير رابط صورة المعاينة مطلقاً. ضع NEXT_PUBLIC_SITE_URL في Vercel
function siteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: "سنتر اياد ابو غالي",
  openGraph: {
    type: "website",
    siteName: "سنتر اياد ابو غالي",
    locale: "ar_AR",
    title: "سنتر اياد ابو غالي",
    description: "عبايات وجلابيات وأطقم واسواريهات وبلايز نسائية، صيفي وشتوي.",
    images: ["/logo.png"],
  },
  icons: { icon: "/logo.png", shortcut: "/logo.png", apple: "/logo.png" },
  description:
    "عبايات وجلابيات وأطقم واسواريهات وبلايز نسائية، صيفي وشتوي. تصفّح الموديلات وتواصل معنا عبر واتساب.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('iyad-center-theme');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Alexandria:wght@500;600;700;800&display=swap"
        />
      </head>
      <body>
        <ThemeProvider>
          <SmoothScroll />
          <NavProgress />
          {children}
          <ScrollTop />
        </ThemeProvider>
      </body>
    </html>
  );
}
