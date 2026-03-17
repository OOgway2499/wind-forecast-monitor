import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WindWatch — UK Wind Forecast Monitor",
  description: "Real-time monitoring of UK national wind power generation forecasts vs actuals",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
