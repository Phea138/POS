import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of TakeAway.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'POS - Take Away' };

export default function TakeAwayLayout({ children }: { children: ReactNode }) {
    return children;
}
