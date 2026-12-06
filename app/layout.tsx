import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Career Coach — grounded in O*NET",
  description:
    "A trustworthy AI career coach that answers only from U.S. Department of Labor O*NET data and names its source.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
