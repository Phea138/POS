import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of DineIn.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'POS - Dine In' };

export default function DineInLayout({ children }: { children: ReactNode }) {
    return children;
}
