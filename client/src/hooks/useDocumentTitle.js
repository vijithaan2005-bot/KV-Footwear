import { useEffect } from 'react';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | KV Footwear` : 'KV Footwear – Step Into Your Style';
  }, [title]);
}
