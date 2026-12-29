import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* <title> and <meta name="viewport"> of setting/inventory/inventory.html
   (page.tsx is a client component, so they live here) */
export const metadata: Metadata = { title: 'Inventory - POS Settings' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

export default function InventorySettingPageLayout({ children }: { children: ReactNode }) {
    return children;
}
