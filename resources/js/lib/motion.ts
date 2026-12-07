import { useState, useEffect, useRef, useCallback } from 'react';

// ── CSS variable definitions (inject via <style>) ──────────────────────
export const motionCSSVars = `
  :root {
    --motion-dur-fast: 200ms;
    --motion-dur-normal: 400ms;
    --motion-dur-slow: 600ms;
    --motion-dur-reveal: 500ms;
    --motion-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --motion-ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
    --motion-ease-linear: linear;
    --motion-dist-sm: 12px;
    --motion-dist-md: 24px;
    --motion-dist-lg: 40px;
  }
  @media (prefers-reduced-motion: reduce) {
    :root {
      --motion-dur-fast: 0ms;
      --motion-dur-normal: 0ms;
      --motion-dur-slow: 0ms;
      --motion-dur-reveal: 200ms;
      --motion-dist-sm: 0px;
      --motion-dist-md: 0px;
      --motion-dist-lg: 0px;
    }
  }
`;

// ── JS constants ───────────────────────────────────────────────────────
export const DURATION = {
    fast: 200,
    normal: 400,
    slow: 600,
    reveal: 500,
} as const;

export const EASING = {
    out: 'cubic-bezier(0.22, 1, 0.36, 1)',
    bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    linear: 'linear',
} as const;

export const DISTANCE = {
    sm: 12,
    md: 24,
    lg: 40,
} as const;

// ── useReducedMotion ───────────────────────────────────────────────────
// Checks both the OS preference AND a localStorage toggle ("tw-reduce-motion")
export function useReducedMotion(): boolean {
    const [reduced, setReduced] = useState(() => {
        if (typeof window === 'undefined') return false;
        const ls = localStorage.getItem('tw-reduce-motion');
        if (ls === '1') return true;
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });

    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const handler = () => {
            const ls = localStorage.getItem('tw-reduce-motion');
            setReduced(ls === '1' || mq.matches);
        };
        mq.addEventListener('change', handler);

        // Also listen for storage changes from other tabs
        const onStorage = (e: StorageEvent) => {
            if (e.key === 'tw-reduce-motion') handler();
        };
        window.addEventListener('storage', onStorage);

        return () => {
            mq.removeEventListener('change', handler);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    return reduced;
}

// ── useScrollReveal ────────────────────────────────────────────────────
// Returns a ref to attach and a boolean `inView` that fires once.
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(): {
    ref: React.RefCallback<T>;
    inView: boolean;
} {
    const [inView, setInView] = useState(false);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const elRef = useRef<T | null>(null);

    // Clean up helper
    const disconnect = useCallback(() => {
        if (observerRef.current && elRef.current) {
            observerRef.current.unobserve(elRef.current);
        }
    }, []);

    const ref = useCallback(
        (node: T | null) => {
            // Disconnect previous
            disconnect();
            elRef.current = node;

            if (!node) return;

            // SSR guard
            if (typeof IntersectionObserver === 'undefined') {
                setInView(true);
                return;
            }

            observerRef.current = new IntersectionObserver(
                ([entry]) => {
                    if (entry.isIntersecting) {
                        setInView(true);
                        // Fire once
                        observerRef.current?.unobserve(entry.target);
                    }
                },
                {
                    threshold: 0.15,
                    rootMargin: '0px 0px -10% 0px',
                },
            );

            observerRef.current.observe(node);
        },
        [disconnect],
    );

    return { ref, inView };
}

// ── useCountUp ─────────────────────────────────────────────────────────
// Animates from 0 to `target` over `duration` ms when `trigger` is true.
export function useCountUp(target: number, duration: number = 1200, trigger: boolean = true): number {
    const [value, setValue] = useState(0);
    const rafRef = useRef(0);

    useEffect(() => {
        if (!trigger) return;

        const start = performance.now();
        const step = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            // ease-out quad
            const eased = 1 - (1 - progress) * (1 - progress);
            setValue(Math.round(eased * target));
            if (progress < 1) {
                rafRef.current = requestAnimationFrame(step);
            }
        };
        rafRef.current = requestAnimationFrame(step);

        return () => cancelAnimationFrame(rafRef.current);
    }, [target, duration, trigger]);

    return value;
}
