import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moxy — Product Mockup Studio",
  description: "Tasarımını ürün yüzeyine yerleştir, gerçekçi mockup görselleri oluştur.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
