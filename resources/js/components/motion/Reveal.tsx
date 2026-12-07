import React from 'react';
import { useScrollReveal, useReducedMotion, DURATION, EASING, DISTANCE } from '@/lib/motion';

interface RevealProps {
    children: React.ReactNode;
    delay?: number;
    className?: string;
}

export default function Reveal({ children, delay = 0, className = '' }: RevealProps) {
    const { ref, inView } = useScrollReveal<HTMLDivElement>();
    const reduced = useReducedMotion();

    const style: React.CSSProperties = reduced
        ? {
              opacity: inView ? 1 : 0,
              transition: `opacity 200ms ease-out ${delay}ms`,
          }
        : {
              opacity: inView ? 1 : 0,
              transform: inView ? 'translateY(0)' : `translateY(${DISTANCE.md}px)`,
              transition: `opacity ${DURATION.reveal}ms ${EASING.out} ${delay}ms, transform ${DURATION.reveal}ms ${EASING.out} ${delay}ms`,
          };

    return (
        <div ref={ref} className={className} style={style}>
            {children}
        </div>
    );
}
