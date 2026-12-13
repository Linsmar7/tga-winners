import { useEffect } from 'react';

const BASE_TITLE = 'TGA Winners — Bolão The Game Awards';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · TGA Winners` : BASE_TITLE;
    return () => {
      document.title = BASE_TITLE;
    };
  }, [title]);
}
