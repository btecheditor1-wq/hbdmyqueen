import { useEffect, useState } from 'react';

export function CustomCursor({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [ringPos, setRingPos] = useState({ x: -100, y: -100 });
  const [hoveringInteractive, setHoveringInteractive] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReduced) return;

    document.documentElement.classList.add('custom-cursor-active');
    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('button, a, input, textarea, select, [role="button"]')
      );
      setHoveringInteractive(interactive);
    };

    const onLeave = () => setVisible(false);

    const loop = () => {
      curX += (targetX - curX) * 0.18;
      curY += (targetY - curY) * 0.18;
      setRingPos({ x: curX, y: curY });
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      document.documentElement.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled || !visible) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 z-[90] pointer-events-none rounded-full bg-[#D44D7E]"
        style={{
          width: hoveringInteractive ? 6 : 7,
          height: hoveringInteractive ? 6 : 7,
          transform: `translate3d(${pos.x - 3.5}px, ${pos.y - 3.5}px, 0)`,
          boxShadow: '0 0 10px rgba(212, 77, 126, 0.55)',
        }}
      />
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 z-[89] pointer-events-none rounded-full border border-[#D44D7E]/60 transition-[width,height,background-color] duration-200"
        style={{
          width: hoveringInteractive ? 42 : 28,
          height: hoveringInteractive ? 42 : 28,
          backgroundColor: hoveringInteractive ? 'rgba(232, 111, 150, 0.14)' : 'transparent',
          transform: `translate3d(${ringPos.x - (hoveringInteractive ? 21 : 14)}px, ${
            ringPos.y - (hoveringInteractive ? 21 : 14)
          }px, 0)`,
        }}
      />
    </>
  );
}
