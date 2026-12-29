import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of StransactionRecord/stransaction.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'Transaction Record' };

export default function TransactionLayout({ children }: { children: ReactNode }) {
    return children;
}
