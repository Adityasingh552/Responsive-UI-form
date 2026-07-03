import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Udyam Registration — MSME | Government of India",
  description:
    "Register your Micro, Small and Medium Enterprise (MSME) under Udyam Registration. " +
    "Free online registration by the Ministry of MSME, Government of India. " +
    "Aadhaar + PAN validation for new enterprises.",
  keywords: [
    "Udyam Registration",
    "MSME Registration",
    "Aadhaar Verification",
    "PAN Validation",
    "Government of India",
    "Ministry of MSME",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased min-h-screen bg-[#f0f4f8]">
        {/* Government top bar */}
        <header className="w-full">
          {/* Dark blue top strip */}
          <div className="bg-[#1a3a6a] text-white py-2 px-4">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              <span className="text-xs sm:text-sm font-medium">
                Government of India
              </span>
              <span className="text-xs text-white/70 hidden sm:inline">
                Ministry of Micro, Small &amp; Medium Enterprises
              </span>
            </div>
          </div>

          {/* White branding bar */}
          <div className="bg-white shadow-sm py-3 px-4">
            <div className="max-w-6xl mx-auto flex items-center gap-4">
              {/* Emblem placeholder */}
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#2a5f9f] flex items-center justify-center text-white font-bold text-lg">
                U
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-[#2a5f9f] leading-tight">
                  Udyam Registration
                </h1>
                <p className="text-xs text-gray-500 hidden sm:block">
                  For New Enterprise who are not Registered yet as MSME
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1">{children}</main>

        {/* Footer */}
        <footer className="bg-gray-100 border-t border-gray-200 mt-12 py-6 px-4">
          <div className="max-w-6xl mx-auto text-center text-xs text-gray-500 space-y-1">
            <p>
              Website Content Managed by Ministry of Micro, Small and
              Medium Enterprises, Government of India
            </p>
            <p>
              Website hosted &amp; managed by National Informatics Centre,
              Ministry of Electronics and IT, Government of India
            </p>
          </div>
        </footer>

        {/* Toast container */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: "14px",
              borderRadius: "10px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
            },
          }}
        />
      </body>
    </html>
  );
}
