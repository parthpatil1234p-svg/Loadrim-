import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Loadrim — Hard Capacity Gate & Burnout Guardrail',
  description:
    'A hard capacity gate that halts daily overcommitment, forces explicit trade-offs, and dynamically calibrates for burnout prevention.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-300">
        {children}
      </body>
    </html>
  );
}
