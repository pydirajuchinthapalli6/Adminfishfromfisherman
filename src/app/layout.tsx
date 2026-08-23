import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fish From Fisherman — Admin Portal & Store Operations",
  description:
    "Official Admin Management Portal for Fish From Fisherman. Live order tracking, customer notifications, inventory management, Today's Special promo manager, and delivery zone matrix.",
  keywords: [
    "Fish From Fisherman Admin",
    "Jaalari Peta Admin Portal",
    "Vizag Seafood Management",
    "Order Tracking Admin",
    "Fish Store Inventory",
  ],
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
