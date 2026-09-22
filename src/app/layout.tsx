import type { Metadata } from 'next';
// Los iconos provienen de showcase-port como SVG inline (nunca de una librería
// npm de iconos): no hay import de fonts de iconos acá.
import './globals.css';
// Componentes exportados de showcase-port adaptados con piel Groasis
// (chip, button, text-field, ripple). Va DESPUÉS de globals.css para que las
// clases de componentes se apliquen sobre la base (el port solo consume los
// tokens Salvia/Ámbar/neutros, no los redefine: sin colisión).
import './port.css';

export const metadata: Metadata = {
  title: 'Groasis — Donde la estética crece',
  description:
    'Groasis gestiona la relación entre tu negocio de estética y tus clientes. Agenda única, reservas y disponibilidad.',
  icons: {
    icon: '/images/isotipo.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
