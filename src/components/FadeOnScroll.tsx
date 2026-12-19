import React, { useEffect, useRef } from 'react';

interface FadeOnScrollProps {
  children: React.ReactNode;
}

export const FadeOnScroll: React.FC<FadeOnScrollProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!container || reducedMotion) {
      return;
    }

    const targets: HTMLElement[] = Array.from(container.querySelectorAll(':scope > * > *')) as HTMLElement[];
    const main = container.closest('main');
    const header = document.querySelector('header');
    let frameId = 0;

    const update = () => {
      frameId = 0;
      const mainTop = main?.getBoundingClientRect().top ?? 0;
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      const visibleTop = Math.max(mainTop, headerBottom);
      const visibleHeight = Math.max(1, window.innerHeight - visibleTop);
      const fadeDistance = visibleHeight * 0.15;

      if (window.scrollY <= 0) {
        targets.forEach(element => {
          element.style.opacity = '1';
          element.style.transform = 'translateY(0) scale(1)';
          element.style.filter = 'blur(0px)';
        });
        return;
      }

      targets.forEach(element => {
        const rect = element.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const fadeProgress = center < visibleTop + fadeDistance
          ? Math.min(1, (visibleTop + fadeDistance - center) / fadeDistance)
          : center > window.innerHeight - fadeDistance
          ? Math.min(1, (center - (window.innerHeight - fadeDistance)) / fadeDistance)
          : 0;
        const opacity = 1 - fadeProgress * 0.6;
        const translateY = center < visibleTop + fadeDistance
          ? -24 * fadeProgress
          : center > window.innerHeight - fadeDistance
          ? 24 * fadeProgress
          : 0;
        const scale = 1 - 0.015 * fadeProgress;
        const blur = 0;

        element.style.opacity = `${opacity}`;
        element.style.transform = `translateY(${translateY}px) scale(${scale})`;
        element.style.filter = `blur(${blur}px)`;
      });
    };

    const requestUpdate = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(update);
      }
    };

    targets.forEach(element => {
      element.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out, filter 0.5s ease-out';
    });
    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    return () => {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      targets.forEach(element => {
        element.style.transition = '';
        element.style.opacity = '';
        element.style.transform = '';
        element.style.filter = '';
      });
    };
  }, []);

  return (
    <div ref={containerRef} style={{ display: 'contents' }}>
      {children}
    </div>
  );
};
