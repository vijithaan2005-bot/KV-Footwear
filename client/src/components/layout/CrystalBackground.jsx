import { lazy, Suspense, useEffect, useState } from 'react';
import ErrorBoundary from '../ui/ErrorBoundary';

const CrystalDust = lazy(() => import('../../animations/CrystalDust'));

/* Mounted after the page is interactive, so it never delays first paint. Skipped for visitors who prefer reduced motion. */
export default function CrystalBackground({ density }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 350));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setReady(true));
    return () => cancel(id);
  }, []);
  if (!ready) return null;
  return <ErrorBoundary><Suspense fallback={null}><CrystalDust density={density} /></Suspense></ErrorBoundary>;
}
