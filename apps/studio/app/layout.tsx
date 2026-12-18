import type { Metadata } from 'next';
import { IBM_Plex_Mono, VT323 } from 'next/font/google';
import './globals.css';

const displayFont = VT323({
  subsets: ['latin'],
  variable: '--font-brand',
  display: 'swap',
  weight: '400',
});

const monoFont = IBM_Plex_Mono({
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
    <html lang="es" className={`h-full dark ${displayFont.variable} ${monoFont.variable}`}>
      <body className="min-h-full font-mono">{children}</body>
    </html>
  );
}