import { useEffect, useState } from 'react';

/**
 * Matches Flutter's DashboardScreen breakpoints:
 *   < 900       'compact'   → masthead + bottom nav
 *   900–1180    'rail'      → icon-only sidebar
 *   >= 1180     'wide'      → full sidebar with labels
 */
export function useBreakpoint() {
  const compute = () => {
    if (typeof window === 'undefined') return 'compact';
    const w = window.innerWidth;
    if (w >= 1180) return 'wide';
    if (w >= 900)  return 'rail';
    return 'compact';
  };

  const [bp, setBp] = useState(compute);

  useEffect(() => {
    let raf = null;
    const onResize = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setBp(compute()));
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return bp;
}
