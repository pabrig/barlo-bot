import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Barlo Studio',
  description: 'Configuración de preset JSON para Barlo Bot',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full dark">
      <body className="min-h-full bg-[#0b0e14] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}