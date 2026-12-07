import React from 'react';
import { useScrollReveal, useReducedMotion, useCountUp } from '@/lib/motion';

interface CountUpProps {
    value: number;
    prefix?: string;
    suffix?: string;
    duration?: number;
    className?: string;
}

export default function CountUp({ value, prefix = '', suffix = '', duration = 1200, className = '' }: CountUpProps) {
    const { ref, inView } = useScrollReveal<HTMLSpanElement>();
    const reduced = useReducedMotion();
    const count = useCountUp(value, duration, inView);

    return (
        <span ref={ref} className={className}>
            {prefix}
            {reduced ? value : count}
            {suffix}
        </span>
    );
}
