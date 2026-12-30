import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RccTechZ',
  description:
    'An interactive 10-second laptop reveal landing experience for RccTechZ, the student technology community at RCC Institute of Information Technology.',
  openGraph: {
    title: 'RccTechZ',
    description:
      'An interactive 10-second laptop reveal landing experience for RccTechZ, the student technology community at RCC Institute of Information Technology.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Montserrat:wght@500;600;700;800;900&family=Outfit:wght@600;700;800&family=Playfair+Display:wght@600;700&family=Space+Grotesk:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-black text-[#fff4dc] antialiased selection:bg-[#a21217] selection:text-[#fff4dc]">
        {children}
      </body>
    </html>
  );
}
