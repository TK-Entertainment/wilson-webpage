import { type Metadata } from "next";
import { RootProvider } from "next-docs-ui/provider";
import { Chocolate_Classical_Sans, Inter, Noto_Sans_TC, Space_Mono } from "next/font/google";
import type { ReactNode } from "react";
import Navbar from "@/components/Navigation/navbar";
import Footer from "@/components/footer";
import BackToTop from "@/components/backtotop";
import NoDocSearch from "@/components/search/nodocsearch";
import {
  ogImage,
  rssAlternate,
  siteDescription,
  siteName,
  siteUrl,
} from "@/utils/seo";
import "next-docs-ui/style.css";
import "./global.css";

const inter = Inter({
  subsets: ["latin"],
});

// 字型在建置時下載並由網站自己提供，不再讓 Google 字型擋住畫面
const noto = Noto_Sans_TC({
  weight: "variable",
  display: "swap",
  preload: false,
  variable: "--font-noto",
});

// 標題用
const title = Chocolate_Classical_Sans({
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-title",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl),
    title: {
      // 各頁面自己帶完整標題（例如「威爾森的生活札記 | 文章名」）
      template: "%s",
      default: siteName,
    },
    description: siteDescription,
    // 圖示放在 public/：app/icon.svg 會被新版 vercel CLI 當成要在伺服器跑的路由，next-on-pages 不接受
    icons: { icon: { url: "/icon.svg", type: "image/svg+xml" } },
    alternates: rssAlternate,
    openGraph: {
      type: "website",
      siteName,
      locale: "zh_TW",
      title: siteName,
      description: siteDescription,
      images: [{ ...ogImage("default"), alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description: siteDescription,
      images: [{ ...ogImage("default"), alt: siteName }],
    },
  };
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="zh-Hant-TW"
      className={`${inter.className} ${noto.variable} ${title.variable} ${spaceMono.variable}`}
    >
      <body>
        <Navbar />
        <RootProvider search={{ SearchDialog: NoDocSearch }}>
          {children}
        </RootProvider>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}
