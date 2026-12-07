import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FirebaseProvider } from '@/components/FirebaseProvider';

export const viewport: Viewport = {
  themeColor: '#060708',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Proximo — Agendamento e Fila Online',
  description:
    'Aplicativo de agendamento, fila online em tempo real e controle de disponibilidade para barbearias.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Proximo',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Proximo — Agendamento e Fila Online',
    description:
      'Aplicativo de agendamento, fila online em tempo real e controle de disponibilidade para barbearias.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Proximo — Agendamento e Fila Online',
    description:
      'Aplicativo de agendamento, fila online em tempo real e controle de disponibilidade para barbearias.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body suppressHydrationWarning className="min-h-screen bg-[#060708] text-zinc-100">
        <ErrorBoundary>
          <FirebaseProvider>{children}</FirebaseProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
