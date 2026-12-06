import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bella Ciao SeaFooods — Admin Portal & Store Operations",
  description:
    "Official Admin Management Portal for Bella Ciao SeaFooods. Live order tracking, customer notifications, inventory management, Today's Special promo manager, and delivery zone matrix.",
  keywords: [
    "Bella Ciao SeaFooods Admin",
    "Fishing Harbour Admin Portal",
    "Vizag Seafood Management",
    "Order Tracking Admin",
    "Fish Store Inventory",
  ],
  icons: {
    icon: "/images/bella_ciao_circle.png",
    apple: "/images/bella_ciao_circle.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="admin-container">{children}</div>
      </body>
    </html>
  );
}
