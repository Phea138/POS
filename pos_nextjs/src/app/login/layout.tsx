import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* <title> and viewport of logPage.html (page.tsx is a client component, so they live here) */
export const metadata: Metadata = { title: 'POS Login · MT Center' };

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 2,
    userScalable: true,
};

export default function LoginLayout({ children }: { children: ReactNode }) {
    return children;
}
