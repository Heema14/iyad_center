import type { Metadata } from "next";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollTop from "@/components/ScrollTop";

export const metadata: Metadata = {
  title: "سنتر اياد ابو غالي",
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
    <html lang="ar" dir="rtl">
      <head>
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
        <SmoothScroll />
        {children}
        <ScrollTop />
      </body>
    </html>
  );
}
