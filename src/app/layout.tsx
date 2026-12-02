import type { Metadata, Viewport } from 'next';
import './globals.css';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const viewport: Viewport = {
  themeColor: '#070b14',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'Loadrim — Daily Capacity Gate & Burnout Guardrail',
    template: '%s | Loadrim',
  },
  description:
    'Stop stacking 15 hours of work into an 8-hour day. Loadrim enforces a hard daily capacity rim, forces 1-tap trade-offs, and auto-calibrates underestimation bias.',
  keywords: [
    'daily capacity planner',
    'burnout prevention',
    'task trade-off engine',
    'time estimation calibration',
    'micro-commitment',
    'deep work timer',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Loadrim — Daily Capacity Gate & Burnout Guardrail',
    description:
      'Enforce your daily work rim. Block silent overcommitment with 1-tap Defer, 25m Micro-Split, and Push trade-offs.',
    url: '/',
    siteName: 'Loadrim',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Loadrim — Daily Capacity Gate & Burnout Guardrail',
    description:
      'Enforce your daily work rim. Block silent overcommitment with 1-tap trade-offs and automatic burnout throttling.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Loadrim',
  applicationCategory: 'ProductivityApplication',
  operatingSystem: 'Web',
  description:
    'A hard daily capacity gate and burnout guardrail that computes Effective Capacity = Available Hours * Focus Factor, blocks raw task stacking, and calibrates underestimation bias.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-300">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
