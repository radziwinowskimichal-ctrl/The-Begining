import type { Metadata } from 'next';
import '@fontsource-variable/nunito';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/cinzel';
import './globals.css';

export const metadata: Metadata = {
  title: 'AETERNIS — Kroniki Epok',
  description: 'Turowa gra strategiczna 4X od paleolitu po antyk w stylu cel-shading.',
  openGraph: {
    title: 'AETERNIS — Kroniki Epok',
    description: 'Turowa gra strategiczna 4X od paleolitu po antyk w stylu cel-shading.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AETERNIS — Kroniki Epok',
    description: 'Turowa gra strategiczna 4X od paleolitu po antyk w stylu cel-shading.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body suppressHydrationWarning data-state="title">
        {children}
      </body>
    </html>
  );
}
