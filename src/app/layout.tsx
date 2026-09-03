import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Groasis',
  description: 'Gestión de negocio',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
