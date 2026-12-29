import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* <title> and <meta name="viewport"> of setting/product/product.html
   (page.tsx is a client component, so they live here) */
export const metadata: Metadata = { title: 'Products - POS Settings' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

export default function ProductsSettingPageLayout({ children }: { children: ReactNode }) {
    return children;
}
