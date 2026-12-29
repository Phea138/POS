import Script from 'next/script';
import type { ReactNode } from 'react';

/* The shared shell. header.php only belonged to index.php, so its <head> content
   (title, description, fonts) lives in page.tsx. Each page links its own original CSS. */
export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <head>
                <Script src="/ModernAlert.js" strategy="beforeInteractive" />
            </head>
            <body>{children}</body>
        </html>
    );
}
