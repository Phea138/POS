'use client';
import { useEffect } from 'react';

/* Your Settings pages start with  <body data-page="products">  (categories / colors / inventory).
   Next.js owns <body> (it is in layout.tsx), so this puts the same attribute on it, so a script
   that reads document.body.dataset.page keeps working. */
export default function BodyData({ page }: { page: string }) {
    useEffect(() => {
        document.body.setAttribute('data-page', page);
        return () => document.body.removeAttribute('data-page');
    }, [page]);
    return null;
}