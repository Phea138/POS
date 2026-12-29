import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of invoice/invoice.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'Receipt - Coffee Shop' };

export default function InvoiceLayout({ children }: { children: ReactNode }) {
    return children;
}
