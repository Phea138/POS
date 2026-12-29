import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* <title> and <meta name="viewport"> of setting/Inventory_Report/inventory_report.html
   (page.tsx is a client component, so they live here) */
export const metadata: Metadata = { title: 'Inventory Report - POS Settings' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

export default function InventoryReportSettingPageLayout({ children }: { children: ReactNode }) {
    return children;
}
