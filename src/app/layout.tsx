import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/PwaRegistrar";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Amigo Secreto — Sorteio Inteligente & Experiência Festiva",
    template: "%s | Amigo Secreto",
  },
  description:
    "Organize seu Amigo Secreto sem complicação: sorteio criptografado, grupos de família, restrições de casais, lista de desejos, WhatsApp em 1 toque e chat anônimo.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Amigo Secreto",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#D93848",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased selection:bg-festive-red/15 selection:text-festive-red-dark">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
