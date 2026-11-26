import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { ThemeProvider } from '@/components/layout/theme-provider';
import { ScrollReveal } from '@/components/layout/scroll-reveal';

export const metadata: Metadata = {
  metadataBase: new URL('https://thedayinfo.com'),
  title: {
    default: 'The Day Info — Recherche appliquée',
    template: '%s | The Day Info',
  },
  description: "Initiative pour les développeurs axée sur la recherche appliquée",
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: 'The Day Info',
    locale: 'fr_FR',
    url: 'https://thedayinfo.com',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_day_info',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-body antialiased',
          'font-body'
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <ScrollReveal />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
