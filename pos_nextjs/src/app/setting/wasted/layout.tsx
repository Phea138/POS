import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* <title> and <meta name="viewport"> of setting/Wasted/wasted.html
   (page.tsx is a client component, so they live here) */
export const metadata: Metadata = { title: 'Wasted Record' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function WastedSettingPageLayout({ children }: { children: ReactNode }) {
    return children;
}
