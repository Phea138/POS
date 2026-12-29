import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/* <title> of New.html  (page.tsx is a client component, so the title lives here) */
export const metadata: Metadata = { title: 'New Order' };

export default function NewOrderLayout({ children }: { children: ReactNode }) {
    return children;
}
