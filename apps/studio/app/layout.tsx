import type { Metadata } from 'next';
import { DM_Sans, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const brandFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-brand',
  display: 'swap',
  weight: ['600', '700', '800'],
});

const uiFont = DM_Sans({
  subsets: ['latin'],
  variable: '--font-ui',
  display: 'swap',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Barlo Studio',
  description: 'Configuración de preset JSON para Barlo Bot',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`h-full dark ${brandFont.variable} ${uiFont.variable}`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}