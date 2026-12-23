import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { APP_CONFIG } from "@/config/app";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { getCanonicalAppUrl } from "@/lib/db/slug";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const title = `${APP_CONFIG.name} — LLM Cost Optimizer by ${APP_CONFIG.parentBrand}`;
const description =
  "Find cheaper models, caching and batch savings for your LLM API bill. Free, no login.";

export const metadata: Metadata = {
  metadataBase: new URL(getCanonicalAppUrl()),
  title: { default: title, template: `%s | ${APP_CONFIG.name}` },
  description,
  openGraph: { title, description, siteName: APP_CONFIG.name, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
