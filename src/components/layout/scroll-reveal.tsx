'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Reveals elements marked with `data-reveal` as they scroll into view by adding
 * the `.in` class (CSS handles the transition). Re-runs on route change so
 * client-navigated pages animate too. No dependency, respects reduced-motion
 * via the CSS media query.
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    const id = requestAnimationFrame(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)'));
      if (!els.length) return;
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('in');
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
      );
      els.forEach((el) => observer!.observe(el));
    });

    return () => {
      cancelAnimationFrame(id);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
