import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AppHeader from "./components/navigation/AppHeader";
import MobileNavigation from "./components/navigation/MobileNavigation";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EcoNot",
  description: "Rheem hybrid water heater control",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppHeader />

        <div className="min-h-full flex-1 pb-[76px] sm:pb-[84px]">
          {children}
        </div>
        <MobileNavigation />
      </body>
    </html>
  );
}
