import { useEffect } from 'react';

/** Sets a descriptive document title for each page (WCAG 2.4.2). */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · HRFlow`;
  }, [title]);
}
