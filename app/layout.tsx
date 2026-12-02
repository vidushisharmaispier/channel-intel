import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./globals.css";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: { default: "Channel Intel", template: "%s – Channel Intel" },
  description: "Telegram channel details collected from public t.me pages",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before the page is drawn, so there's no flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen md:flex">
        <Suspense fallback={<div className="sidebar md:h-screen md:w-64" />}>
          <Nav canLogOut={Boolean(process.env.DASHBOARD_PASSWORD)} />
        </Suspense>
        <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-9">{children}</main>
      </body>
    </html>
  );
}
