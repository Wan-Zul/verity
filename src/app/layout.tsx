import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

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

// No global top bar: the landing page renders its own header, and the app
// pages use the AppShell sidebar (with its own mobile top bar).
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased min-h-screen flex flex-col`}>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
