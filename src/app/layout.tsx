import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/layout/TopNav";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Verity — your real story, tailored to every job",
  description:
    "Tell your story once. Verity tailors it to every job, honestly, and keeps track of every application.",
  themeColor: "#F8F9FC",
  icons: {
    icon: [
      {
        url: "/brand/favicon.svg",
        type: "image/svg+xml",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased min-h-screen flex flex-col`}>
        <TopNav />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
