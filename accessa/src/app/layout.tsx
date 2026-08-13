import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "Accessa — AI-Powered Website Accessibility Auditor",
    template: "%s · Accessa",
  },
  description:
    "Paste any URL and get a plain-English WCAG accessibility report in seconds — scored, prioritized, and paired with fix-ready code.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%234f46e5'/%3E%3Cpath d='M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z' stroke='white' stroke-width='2' fill='none' stroke-linecap='round' stroke-linejoin='round' transform='translate(0 0)'/%3E%3C/svg%3E",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col bg-app-mesh font-sans text-slate-900 antialiased">
  <div className="noise-overlay" aria-hidden="true" />
  <Navbar />
  <div className="flex-1">{children}</div>
  <Footer />
</body>
    </html>
  );
}