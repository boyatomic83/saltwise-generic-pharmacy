import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaltWise — Generic Medicine Price Comparator",
  description:
    "Search branded Indian medicines, see their exact salt composition, and switch to identical-salt generics for up to 80% less.",
};

export const viewport: Viewport = {
  themeColor: "#0F766E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">{children}</body>
    </html>
  );
}
