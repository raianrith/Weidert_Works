import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { AuthGate } from "@/components/auth-gate";
import { Shell } from "@/components/shell";
import { StoreProvider } from "@/components/store";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: "Weidert Works",
  description: "Internal agency work: requests, projects, rocks, and how we work.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${fraunces.variable} font-sans`}>
        <StoreProvider>
          <AuthGate>
            <Shell>{children}</Shell>
          </AuthGate>
        </StoreProvider>
      </body>
    </html>
  );
}
