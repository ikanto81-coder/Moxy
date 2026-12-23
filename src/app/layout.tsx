import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moxy — Product Mockup Studio",
  description: "Create realistic product mockups from artwork and reusable templates.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
