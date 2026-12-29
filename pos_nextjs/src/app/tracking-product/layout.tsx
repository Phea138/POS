import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of TrackingProduct.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'POS - Tracking Product' };

export default function TrackingProductLayout({ children }: { children: ReactNode }) {
    return children;
}
