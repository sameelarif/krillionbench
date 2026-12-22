'use client';

import { useLayoutEffect, useRef } from 'react';

// Measure layout positions separately from transforms so consecutive sorts
// can continue from the on-screen position of a moving row.
export default function useReorder(sortKey) {
  const list = useRef(null);
  const previous = useRef(new Map());
  const lastSort = useRef(sortKey);
  const animations = useRef(new WeakMap());

  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll(':scope > [data-reorder]'));
    const measure = () => new Map(rows.map(row => [row.dataset.reorder, row.offsetTop]));
    const positions = measure();
    const changed = lastSort.current !== sortKey;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (changed && !reduced) {
      // Finish layout reads before animating, including interrupted moves.
      const moves = rows.map(row => {
        const id = row.dataset.reorder;
        const before = previous.current.get(id);
        const animation = animations.current.get(row);
        const transform = animation?.playState === 'running' && getComputedStyle(row).transform;
        const offset = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform).m42 : 0;
        return { row, delta: before === undefined ? 0 : before + offset - positions.get(id), animation };
      });
      for (const { row, delta, animation } of moves) {
        animation?.cancel();
        if (!delta) continue;
        const movement = row.animate([
          { transform: 'translateY(' + delta + 'px)' },
          { transform: 'translateY(0)' },
        ], { duration: 420, easing: 'cubic-bezier(.22,.75,.25,1)' });
        animations.current.set(row, movement);
      }
    }
    previous.current = positions;
    lastSort.current = sortKey;
    // Native disclosure toggles and viewport changes also move the rows.
    const observer = new ResizeObserver(() => { previous.current = measure(); });
    observer.observe(root);
    return () => observer.disconnect();
  });
  return list;
}
