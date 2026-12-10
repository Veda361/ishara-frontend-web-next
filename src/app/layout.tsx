import type { Metadata, Viewport } from 'next';
import { APP_CONFIG } from '@/config/app';
import { AppProviders } from '@/components/common/AppProviders';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: `${APP_CONFIG.brandName} — ${APP_CONFIG.tagline}`,
    template: `%s | ${APP_CONFIG.brandName}`,
  },
  description: APP_CONFIG.description,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

