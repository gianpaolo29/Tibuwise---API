import { Head, Link, usePage } from '@inertiajs/react';
import { dashboard, login } from '@/routes';
import { Download, Target, Trophy, Flame, Smartphone, TrendingUp, Coins, ArrowRight, Menu, X, Sparkles, Eye, Monitor, Zap, Heart, Users, Gift, DollarSign, ChevronDown, ShoppingBag, GraduationCap, Briefcase, Quote, RotateCw } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { motionCSSVars, useReducedMotion, useCountUp, useScrollReveal } from '@/lib/motion';
import Reveal from '@/components/motion/Reveal';

// Animation phase constants
const SPLASH_MIN_MS = 1200;
const SPLASH_MAX_MS = 2500;
const SPLASH_EXIT_MS = 350;

// Object entrance order
const OBJECT_ORDER = [
    'streak', 'target', 'calendar', 'student-id', 'trophy', '20peso', '1peso', '10peso', '5peso',
] as const;

type Phase = 'splash' | 'hero-build' | 'objects' | 'idle';

// Smooth scroll helper
function smoothScrollTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// Animated number component for Market section
function AnimatedNumber({ target, suffix = '', prefix = '' }: { target: number; suffix?: string; prefix?: string }) {
    const { ref, inView } = useScrollReveal<HTMLDivElement>();
    const value = useCountUp(target, 1600, inView);
    return (
        <div ref={ref}>
            <span>{prefix}{value.toLocaleString()}{suffix}</span>
        </div>
    );
}

// Expandable panel component
function ExpandablePanel({ title, children }: { title: string; children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="tw-feature-card rounded-2xl border border-gray-100/80 bg-white overflow-hidden">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between px-5 py-4 text-left"
            >
                <span className="text-[15px] font-bold text-gray-900">{title}</span>
                <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
            </button>
            <div
                className="overflow-hidden transition-all duration-400"
                style={{ maxHeight: open ? '600px' : '0px', opacity: open ? 1 : 0 }}
            >
                <div className="px-5 pb-5 text-sm text-gray-500 leading-relaxed">
                    {children}
                </div>
            </div>
        </div>
    );
}

// 360° Product Viewer
const FRAME_COUNT = 39; // 0-38, extracted from turntable video
const FRAME_SRCS = Array.from({ length: FRAME_COUNT }, (_, i) => `/images/product/360/frame-${String(i).padStart(2, '0')}.webp`);
const SIDE_BUTTONS: { label: string; frame: number; icon?: 'left' | 'right' }[] = [
    { label: '◀', icon: 'left' } as any,
    { label: 'Front', frame: 0 },
    { label: 'Features', frame: 10 },
    { label: 'Tagline', frame: 20 },
    { label: 'Story', frame: 30 },
    { label: '▶', icon: 'right' } as any,
];

function ProductViewer360() {
    const frameRef = useRef(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const imgARef = useRef<HTMLImageElement>(null);
    const progressRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);
    const preloadedImgs = useRef<HTMLImageElement[]>([]);

    const [loaded, setLoaded] = useState(false);
    const [activeBtn, setActiveBtn] = useState(0);
    const [animating, setAnimating] = useState(false);
    const hasInteracted = useRef(false);
    const isDragging = useRef(false);
    const animRaf = useRef(0);

    // Momentum
    const velocityRef = useRef(0);
    const lastDragX = useRef(0);
    const lastDragTime = useRef(0);
    const momentumRaf = useRef(0);
    const fractionalPos = useRef(0);

    // Auto-rotate direction: 1 = forward, -1 = reverse
    const autoDir = useRef(1);
    const autoFrame = useRef(0);

    // --- Show a frame instantly via DOM refs ---
    const showFrame = useCallback((index: number) => {
        const idx = ((index % FRAME_COUNT) + FRAME_COUNT) % FRAME_COUNT;
        frameRef.current = idx;
        fractionalPos.current = idx;

        const imgA = imgARef.current;
        if (imgA && preloadedImgs.current[idx]) {
            imgA.src = preloadedImgs.current[idx].src;
        }

        // Update progress bar
        const progress = idx / FRAME_COUNT;
        if (progressRef.current) {
            progressRef.current.style.width = `${progress * 100}%`;
        }
        // Update active button highlight
        const matchBtn = SIDE_BUTTONS.findIndex(b => 'frame' in b && b.frame === idx);
        if (matchBtn !== -1) setActiveBtn(idx);
    }, []);

    // --- Preload ---
    useEffect(() => {
        let mounted = true;
        const imgs: HTMLImageElement[] = [];
        Promise.all(
            FRAME_SRCS.map((src, i) => {
                const img = new Image();
                img.src = src;
                imgs[i] = img;
                return img.decode().catch(() => {});
            })
        ).then(() => {
            if (!mounted) return;
            preloadedImgs.current = imgs;
            if (imgARef.current) imgARef.current.src = imgs[0].src;
            setLoaded(true);
        });
        return () => { mounted = false; };
    }, []);

    // --- Auto-rotate: forward then reverse, repeating ---
    useEffect(() => {
        if (!loaded) return;
        let cancelled = false;
        const speed = 125; // ms per frame (~8fps)
        const run = () => {
            if (cancelled || hasInteracted.current) return;
            autoFrame.current += autoDir.current;
            // Reverse direction at boundaries
            if (autoDir.current === 1 && autoFrame.current >= FRAME_COUNT) {
                autoDir.current = -1;
                autoFrame.current = FRAME_COUNT - 1;
            } else if (autoDir.current === -1 && autoFrame.current <= 0) {
                autoDir.current = 1;
                autoFrame.current = 0;
            }
            showFrame(autoFrame.current);
            setTimeout(run, speed);
        };
        run();
        return () => { cancelled = true; };
    }, [loaded, showFrame]);

    const markInteracted = useCallback(() => {
        if (hasInteracted.current) return;
        hasInteracted.current = true;
        if (hintRef.current) hintRef.current.style.opacity = '0';
    }, []);

    const dragStartX = useRef(0);
    const dragStartFrame = useRef(0);

    const getFrameFromDragX = useCallback((clientX: number): number => {
        const container = containerRef.current;
        if (!container) return dragStartFrame.current;
        const width = container.offsetWidth;
        const dx = clientX - dragStartX.current;
        const sensitivity = FRAME_COUNT * 0.6;
        const raw = dragStartFrame.current + (dx / width) * sensitivity;
        return ((raw % FRAME_COUNT) + FRAME_COUNT) % FRAME_COUNT;
    }, []);

    // --- Momentum ---
    const startMomentum = useCallback(() => {
        cancelAnimationFrame(momentumRaf.current);
        let vel = velocityRef.current;
        if (Math.abs(vel) < 0.005) return;
        const friction = 0.94;
        let lastTime = performance.now();
        const tick = (now: number) => {
            const dt = now - lastTime;
            lastTime = now;
            vel *= friction;
            if (Math.abs(vel) < 0.003) return;
            fractionalPos.current += vel * dt;
            const idx = Math.round(fractionalPos.current);
            if (idx !== frameRef.current) showFrame(idx);
            momentumRaf.current = requestAnimationFrame(tick);
        };
        momentumRaf.current = requestAnimationFrame(tick);
    }, [showFrame]);

    const stopMomentum = useCallback(() => {
        cancelAnimationFrame(momentumRaf.current);
        velocityRef.current = 0;
    }, []);

    // --- Pointer handlers ---
    const onPointerDown = useCallback((e: React.PointerEvent) => {
        if (e.pointerType === 'touch') return;
        e.preventDefault();
        stopMomentum();
        isDragging.current = true;
        markInteracted();
        dragStartX.current = e.clientX;
        dragStartFrame.current = frameRef.current;
        lastDragX.current = e.clientX;
        lastDragTime.current = performance.now();
        velocityRef.current = 0;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }, [markInteracted, stopMomentum]);

    const onPointerMove = useCallback((e: React.PointerEvent) => {
        if (!isDragging.current) return;
        const now = performance.now();
        const dt = now - lastDragTime.current;
        if (dt > 0) {
            const width = containerRef.current?.offsetWidth || 400;
            const dxPx = e.clientX - lastDragX.current;
            velocityRef.current = (dxPx / width) * FRAME_COUNT * 0.6 / dt;
        }
        lastDragX.current = e.clientX;
        lastDragTime.current = now;
        showFrame(Math.round(getFrameFromDragX(e.clientX)));
    }, [getFrameFromDragX, showFrame]);

    const onPointerUp = useCallback(() => {
        if (!isDragging.current) return;
        isDragging.current = false;
        startMomentum();
    }, [startMomentum]);

    // --- Touch handlers ---
    const touchStartX = useRef(0);
    const touchStartY = useRef(0);
    const touchAxis = useRef<'h' | 'v' | null>(null);

    const onTouchStart = useCallback((e: React.TouchEvent) => {
        const t = e.touches[0];
        touchStartX.current = t.clientX;
        touchStartY.current = t.clientY;
        touchAxis.current = null;
        dragStartX.current = t.clientX;
        dragStartFrame.current = frameRef.current;
        lastDragX.current = t.clientX;
        lastDragTime.current = performance.now();
        velocityRef.current = 0;
        stopMomentum();
    }, [stopMomentum]);

    const onTouchMove = useCallback((e: React.TouchEvent) => {
        const t = e.touches[0];
        const dx = Math.abs(t.clientX - touchStartX.current);
        const dy = Math.abs(t.clientY - touchStartY.current);
        if (!touchAxis.current) {
            if (dx > 8 || dy > 8) {
                touchAxis.current = dx > dy ? 'h' : 'v';
                if (touchAxis.current === 'h') markInteracted();
            }
            return;
        }
        if (touchAxis.current === 'v') return;
        e.preventDefault();
        const now = performance.now();
        const dt = now - lastDragTime.current;
        if (dt > 0) {
            const width = containerRef.current?.offsetWidth || 400;
            const dxPx = t.clientX - lastDragX.current;
            velocityRef.current = (dxPx / width) * FRAME_COUNT * 0.6 / dt;
        }
        lastDragX.current = t.clientX;
        lastDragTime.current = now;
        showFrame(Math.round(getFrameFromDragX(t.clientX)));
    }, [getFrameFromDragX, showFrame, markInteracted]);

    const onTouchEnd = useCallback(() => {
        touchAxis.current = null;
        startMomentum();
    }, [startMomentum]);

    // --- Spin: full rotation in a direction, landing on front (frame 0) ---
    const spinFull = useCallback((direction: 1 | -1) => {
        markInteracted();
        stopMomentum();
        setAnimating(true);
        cancelAnimationFrame(animRaf.current);
        const startFrame = frameRef.current;
        const totalFrames = FRAME_COUNT;
        const duration = totalFrames * 45;
        const start = performance.now();
        const tick = (now: number) => {
            const elapsed = now - start;
            const p = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - p) * (1 - p);
            const offset = Math.round(eased * totalFrames);
            showFrame(startFrame + offset * direction);
            if (p < 1) {
                animRaf.current = requestAnimationFrame(tick);
            } else {
                showFrame(0);
                setAnimating(false);
            }
        };
        animRaf.current = requestAnimationFrame(tick);
    }, [showFrame, markInteracted, stopMomentum]);

    // --- Spin to a specific frame ---
    const spinTo = useCallback((target: number) => {
        markInteracted();
        stopMomentum();
        setAnimating(true);
        cancelAnimationFrame(animRaf.current);
        const startFrame = frameRef.current;
        // Pick shortest path
        let distance = target - startFrame;
        if (distance > FRAME_COUNT / 2) distance -= FRAME_COUNT;
        if (distance < -FRAME_COUNT / 2) distance += FRAME_COUNT;
        const totalFrames = Math.abs(distance);
        const dir = distance >= 0 ? 1 : -1;
        const duration = Math.max(totalFrames * 45, 200);
        const start = performance.now();
        const tick = (now: number) => {
            const elapsed = now - start;
            const p = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - p) * (1 - p);
            const offset = Math.round(eased * totalFrames);
            showFrame(startFrame + offset * dir);
            if (p < 1) {
                animRaf.current = requestAnimationFrame(tick);
            } else {
                showFrame(target);
                setAnimating(false);
            }
        };
        animRaf.current = requestAnimationFrame(tick);
    }, [showFrame, markInteracted, stopMomentum]);

    return (
        <div className="text-center">
            <div className="tw-viewer-wrapper relative mx-auto" style={{ maxWidth: '100%' }}>
                <div className="tw-viewer-glow" aria-hidden="true" />

                {/* Viewer card */}
                <div
                    ref={containerRef}
                    className="tw-viewer-card relative mx-auto rounded-[1.25rem] sm:rounded-[1.5rem] select-none overflow-hidden"
                    style={{
                        background: 'rgb(216, 217, 217)',
                        cursor: 'grab',
                        touchAction: 'pan-y',
                    }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                >
                    {/* Edge fade mask */}
                    <div
                        style={{
                            maskImage: 'radial-gradient(ellipse 90% 85% at 50% 50%, black 65%, transparent 100%)',
                            WebkitMaskImage: 'radial-gradient(ellipse 90% 85% at 50% 50%, black 65%, transparent 100%)',
                        }}
                    >
                        <img
                            ref={imgARef}
                            src={FRAME_SRCS[0]}
                            alt="Tibuwise product 360\u00b0 view"
                            className="pointer-events-none block mx-auto"
                            style={{
                                maxWidth: 800,
                                width: '100%',
                                height: 'auto',
                                imageRendering: 'auto',
                            }}
                            draggable={false}
                        />
                    </div>

                    {/* Loading overlay */}
                    {!loaded && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 gap-3" style={{ background: 'rgb(216, 217, 217)' }}>
                            <div className="tw-loader-ring">
                                <RotateCw className="w-5 h-5 text-sky-400" />
                            </div>
                            <span className="text-[11px] text-gray-400 font-medium tracking-wide uppercase">Loading 360&deg;</span>
                        </div>
                    )}
                </div>

                {/* Hint - below image, above progress bar */}
                <div
                    ref={hintRef}
                    className="flex items-center justify-center gap-2 mt-2.5 mb-1 pointer-events-none"
                    style={{
                        opacity: loaded ? 0.6 : 0,
                        transition: 'opacity 700ms ease-out',
                    }}
                >
                    <RotateCw className="w-3 h-3 text-gray-400 tw-hint-spin" />
                    <span className="text-[11px] font-medium text-gray-400 tracking-wide">Drag to rotate</span>
                </div>

                {/* Progress track */}
                <div className="relative h-[3px] mx-6 sm:mx-10 mt-1 rounded-full overflow-hidden bg-gray-100">
                    <div
                        ref={progressRef}
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{
                            width: '0%',
                            background: 'linear-gradient(90deg, #0ea5e9, #38bdf8, #7dd3fc)',
                            boxShadow: '0 0 8px rgba(14,165,233,0.4)',
                        }}
                    />
                </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-center gap-2 sm:gap-2.5 mt-5 flex-wrap">
                {SIDE_BUTTONS.map((btn, i) => {
                    if (btn.icon === 'left') {
                        return (
                            <button
                                key="spin-left"
                                onClick={() => spinFull(-1)}
                                disabled={animating}
                                className="tw-viewer-btn w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-white text-gray-400 border border-gray-100/80 hover:text-gray-900 hover:border-gray-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.02)] transition-all duration-300"
                                aria-label="Rotate left"
                            >
                                <ArrowRight className="w-4 h-4 rotate-180" />
                            </button>
                        );
                    }
                    if (btn.icon === 'right') {
                        return (
                            <button
                                key="spin-right"
                                onClick={() => spinFull(1)}
                                disabled={animating}
                                className="tw-viewer-btn w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-white text-gray-400 border border-gray-100/80 hover:text-gray-900 hover:border-gray-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.02)] transition-all duration-300"
                                aria-label="Rotate right"
                            >
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        );
                    }
                    const active = activeBtn === btn.frame;
                    return (
                        <button
                            key={btn.label}
                            onClick={() => spinTo(btn.frame!)}
                            disabled={animating}
                            className={`tw-viewer-btn group relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-[12px] sm:text-[13px] font-semibold transition-all duration-300 ${
                                active
                                    ? 'bg-gray-900 text-white shadow-[0_4px_16px_rgba(0,0,0,0.15),0_1px_3px_rgba(0,0,0,0.08)]'
                                    : 'bg-white text-gray-400 border border-gray-100/80 hover:text-gray-900 hover:border-gray-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.02)]'
                            }`}
                        >
                            {active && (
                                <span
                                    className="absolute inset-0 rounded-full"
                                    style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.15), transparent 60%)' }}
                                />
                            )}
                            <span className="relative">{btn.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default function Welcome() {
    const { auth } = usePage().props;
    const [scrolled, setScrolled] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);

    // Animation state
    const [phase, setPhase] = useState<Phase>('splash');
    const [splashExiting, setSplashExiting] = useState(false);
    const [heroVisible, setHeroVisible] = useState(false);
    const [objectsVisible, setObjectsVisible] = useState(false);
    const hasExited = useRef(false);
    const isReturn = useRef(false);

    // Motion system
    const reducedMotion = useReducedMotion();
    const [heroParallax, setHeroParallax] = useState({ scale: 1, opacity: 1 });

    // Mouse parallax
    const mouseRef = useRef({ x: 0, y: 0 });
    const heroRef = useRef<HTMLDivElement>(null);
    const objectRefs = useRef<(HTMLDivElement | null)[]>([]);
    const rafRef = useRef<number>(0);
    const lerpPos = useRef<{ x: number; y: number }[]>([]);

    // Preload hero images and manage splash exit
    useEffect(() => {
        if (sessionStorage.getItem('tw-visited')) {
            isReturn.current = true;
        }
        sessionStorage.setItem('tw-visited', '1');

        const speedFactor = isReturn.current ? 0.6 : 1;
        const splashMin = isReturn.current ? 400 : SPLASH_MIN_MS;
        const splashMax = isReturn.current ? 1200 : SPLASH_MAX_MS;

        const imageSrcs = [
            '/images/landing/app-screenshot.png',
            '/images/landing/calendar.png', '/images/landing/streak.png',
            '/images/landing/trophy.png', '/images/landing/target.png',
            '/images/landing/student-id.png', '/images/landing/20peso.png',
            '/images/landing/1peso.png', '/images/landing/10peso.png',
            '/images/landing/5peso.png',
        ];

        const loadImages = () => Promise.all(
            imageSrcs.map(src => {
                const img = new Image();
                img.src = src;
                return img.decode().catch(() => {});
            })
        );

        const splashStart = Date.now();

        const exitSplash = () => {
            if (hasExited.current) return;
            hasExited.current = true;

            setSplashExiting(true);

            const el = document.getElementById('tw-splash');
            if (el) {
                el.classList.add('is-exiting');
                setTimeout(() => el.classList.add('is-hidden'), SPLASH_EXIT_MS);
            }

            setTimeout(() => {
                setPhase('hero-build');
                setHeroVisible(true);

                setTimeout(() => {
                    setPhase('objects');
                    setObjectsVisible(true);

                    setTimeout(() => setPhase('idle'), 700 * speedFactor);
                }, 300 * speedFactor);
            }, 200 * speedFactor);
        };

        const hardCap = setTimeout(exitSplash, splashMax);

        loadImages().then(() => {
            const elapsed = Date.now() - splashStart;
            const remaining = Math.max(0, splashMin - elapsed);
            setTimeout(exitSplash, remaining);
        });

        // Smooth scrolling for anchor links
        document.documentElement.style.scrollBehavior = 'smooth';

        const onScroll = () => {
            setScrolled(window.scrollY > 60);
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            setScrollProgress(docHeight > 0 ? window.scrollY / docHeight : 0);

            const heroHeight = heroRef.current?.offsetHeight || 600;
            const progress = Math.min(window.scrollY / heroHeight, 1);
            setHeroParallax({
                scale: 1 - progress * 0.08,
                opacity: 1 - progress * 0.6,
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            clearTimeout(hardCap);
            window.removeEventListener('scroll', onScroll);
            document.documentElement.style.scrollBehavior = '';
        };
    }, []);

    // Mouse parallax (desktop only, idle phase)
    useEffect(() => {
        if (phase !== 'idle') return;

        const hasHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (!hasHover) return;

        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) return;

        const objCount = objectRefs.current.length;
        lerpPos.current = Array.from({ length: objCount }, () => ({ x: 0, y: 0 }));

        const strengths = [18, 16, 14, 16, 10, 8, 6, 6, 5];

        const onMouseMove = (e: MouseEvent) => {
            const hero = heroRef.current;
            if (!hero) return;
            const rect = hero.getBoundingClientRect();
            mouseRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            mouseRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        };

        let isVisible = true;
        const onVisibility = () => { isVisible = !document.hidden; };

        const observer = new IntersectionObserver(
            ([entry]) => { isVisible = entry.isIntersecting; },
            { threshold: 0.1 }
        );
        if (heroRef.current) observer.observe(heroRef.current);

        const loop = () => {
            if (isVisible) {
                objectRefs.current.forEach((el, i) => {
                    if (!el) return;
                    const s = strengths[i] || 8;
                    const targetX = mouseRef.current.x * s;
                    const targetY = mouseRef.current.y * s;
                    const lp = lerpPos.current[i];
                    lp.x += (targetX - lp.x) * 0.08;
                    lp.y += (targetY - lp.y) * 0.08;
                    el.style.transform = `translate3d(${lp.x}px, ${lp.y}px, 0)`;
                });
            }
            rafRef.current = requestAnimationFrame(loop);
        };

        window.addEventListener('mousemove', onMouseMove, { passive: true });
        document.addEventListener('visibilitychange', onVisibility);
        rafRef.current = requestAnimationFrame(loop);

        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('visibilitychange', onVisibility);
            cancelAnimationFrame(rafRef.current);
            if (heroRef.current) observer.unobserve(heroRef.current);
        };
    }, [phase]);

    const setObjRef = useCallback((i: number) => (el: HTMLDivElement | null) => {
        objectRefs.current[i] = el;
    }, []);

    const objOffsets: [number, number][] = [
        [120, -30], [-110, 50], [100, 50], [-120, -20],
        [80, -40], [-70, -40], [50, 30], [-40, 40], [-35, -20],
    ];

    const objStyle = (index: number): React.CSSProperties => {
        const [ox, oy] = objOffsets[index] || [0, 0];
        const delay = objectsVisible ? `${index * 70}ms` : '0ms';
        return {
            transform: objectsVisible
                ? 'translate(0, 0) scale(1) rotate(0deg)'
                : `translate(${ox}px, ${oy}px) scale(0.5) rotate(${ox > 0 ? '-12deg' : '12deg'})`,
            opacity: objectsVisible ? 1 : 0,
            filter: objectsVisible ? 'blur(0px)' : 'blur(6px)',
            transitionProperty: 'transform, opacity, filter',
            transitionDuration: '650ms, 500ms, 500ms',
            transitionTimingFunction: 'cubic-bezier(0.34,1.56,0.64,1), ease-out, ease-out',
            transitionDelay: `${delay}, ${delay}, ${delay}`,
        };
    };

    const navLinks = [
        { label: 'Problem', id: 'problem' },
        { label: 'Product', id: 'value-proposition' },
        { label: 'Customer', id: 'customer' },
        { label: 'Market', id: 'market' },
    ];

    return (
        <>
            <Head title="" />

            <div className="tw-landing min-h-screen text-gray-900 antialiased overflow-x-hidden" aria-busy={phase === 'splash'}>

                {/* Ambient background */}
                <div className="tw-ambient-bg" aria-hidden="true" />

                {/* Scroll progress bar */}
                <div
                    aria-hidden="true"
                    className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left"
                    style={{
                        background: 'linear-gradient(90deg, #0ea5e9, #38bdf8, #7dd3fc)',
                        transform: `scaleX(${scrollProgress})`,
                        boxShadow: '0 0 12px rgba(14,165,233,0.4)',
                    }}
                />

                {/* ====== NAVBAR ====== */}
                <div
                    className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-0 md:pt-4 px-0 md:px-5 lg:px-8"
                    style={{
                        opacity: heroVisible ? 1 : 0,
                        transform: heroVisible ? 'translateY(0)' : 'translateY(-12px)',
                        transition: 'opacity 500ms ease-out 100ms, transform 500ms cubic-bezier(0.22,1,0.36,1) 100ms',
                    }}
                >
                    <nav className={`flex items-center justify-between px-4 py-2.5 sm:px-5 lg:px-6 transition-all duration-500 ease-out ${
                        scrolled
                            ? 'max-w-[calc(100%-2rem)] md:max-w-[700px] w-full rounded-full bg-white/80 backdrop-blur-xl border border-gray-200/40 shadow-[0_4px_30px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.04)] md:mt-0 mt-2 mx-4 md:mx-0'
                            : 'max-w-[1200px] w-full rounded-none md:rounded-full bg-transparent border border-transparent'
                    }`}>
                        <div className="flex items-center gap-2.5">
                            <img src="/tibuwise-icon.png" alt="Tibuwise" className="w-8 h-8 rounded-xl shadow-sm" />
                            <span className="text-[15px] font-semibold tracking-tight text-gray-900">Tibuwise</span>
                        </div>
                        <div className="hidden md:flex items-center gap-5 text-[13px] text-gray-500">
                            {navLinks.map(({ label, id }) => (
                                <a
                                    key={id}
                                    href={`#${id}`}
                                    onClick={(e) => { e.preventDefault(); smoothScrollTo(id); }}
                                    className="nav-link-underline hover:text-gray-900 transition-colors font-medium"
                                >
                                    {label}
                                </a>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                            {auth.user ? (
                                <Link href={dashboard()} className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 text-white hover:bg-gray-800 px-4 sm:px-5 py-2 text-[12px] sm:text-[13px] font-semibold transition-all shadow-[0_2px_8px_rgba(0,0,0,0.12)]">Dashboard</Link>
                            ) : (
                                <a href="https://github.com/gianpaolo29/Tibuwise-App/releases/download/v1.0.0/TibuWise.v1.apk" download className="download-btn inline-flex items-center gap-1.5 rounded-full bg-gray-900 text-white hover:bg-gray-800 px-4 sm:px-5 py-2 text-[12px] sm:text-[13px] font-semibold transition-all shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
                                    <Download className="download-btn-icon w-3.5 h-3.5 transition-transform" />
                                    Download
                                </a>
                            )}
                            <button
                                onClick={() => setMenuOpen(!menuOpen)}
                                className="md:hidden w-11 h-11 flex items-center justify-center rounded-full text-gray-600 hover:text-gray-900 hover:bg-gray-100/80 transition-all"
                            >
                                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    </nav>
                    <div className={`absolute top-full left-4 right-4 sm:left-5 sm:right-5 mt-2 bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/40 shadow-[0_8px_40px_rgba(0,0,0,0.08)] overflow-hidden transition-all duration-300 md:hidden ${
                        menuOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-2 pointer-events-none'
                    }`}>
                        <div className="flex flex-col py-2">
                            {navLinks.map(({ label, id }) => (
                                <a
                                    key={id}
                                    href={`#${id}`}
                                    onClick={(e) => { e.preventDefault(); setMenuOpen(false); smoothScrollTo(id); }}
                                    className="px-5 py-3 text-[15px] font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50/80 transition-colors"
                                >
                                    {label}
                                </a>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Nav spacer */}
                <div className="h-14 md:h-20"></div>

                {/* ====== HERO ====== */}
                <section className="relative overflow-hidden" ref={heroRef}>

                    {/* Hero glow orbs */}
                    <div className="tw-hero-glow" aria-hidden="true">
                        <div className="tw-glow-orb tw-glow-orb-1" />
                        <div className="tw-glow-orb tw-glow-orb-2" />
                        <div className="tw-glow-orb tw-glow-orb-3" />
                    </div>

                    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-2 sm:pt-4 lg:pt-10">
                        <div className="relative flex items-start justify-center" style={{ minHeight: 'clamp(320px, 55vw, 520px)' }}>

                            {/* ===== FLOATING OBJECTS ===== */}

                            {/* 0: Streak (mid-left, LARGE) */}
                            <div
                                ref={setObjRef(0)}
                                className="absolute top-[40%] sm:top-[32%] lg:top-[28%] left-[-3%] sm:left-[-1%] lg:left-[2%] will-change-transform"
                                style={objStyle(0)}
                            >
                                <div className="animate-float-medium">
                                    <img src="/images/landing/streak.png" alt="Streak" className="w-[65px] sm:w-[110px] lg:w-[180px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)] rotate-[5deg]" />
                                </div>
                            </div>

                            {/* 1: Target (upper-right) */}
                            <div
                                ref={setObjRef(1)}
                                className="absolute top-[0%] right-[1%] sm:right-[4%] lg:right-[10%] will-change-transform"
                                style={objStyle(1)}
                            >
                                <div className="animate-float-medium">
                                    <img src="/images/landing/target.png" alt="Target" className="w-[52px] sm:w-[75px] lg:w-[125px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)] rotate-[5deg]" />
                                </div>
                            </div>

                            {/* 2: Calendar (upper-left) */}
                            <div
                                ref={setObjRef(2)}
                                className="absolute top-[0%] left-[1%] sm:left-[4%] lg:left-[12%] will-change-transform"
                                style={objStyle(2)}
                            >
                                <div className="animate-float-slow">
                                    <img src="/images/landing/calendar.png" alt="Calendar" className="w-[52px] sm:w-[70px] lg:w-[120px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)] rotate-[-6deg]" />
                                </div>
                            </div>

                            {/* 3: Student ID (mid-right, LARGE) */}
                            <div
                                ref={setObjRef(3)}
                                className="absolute top-[38%] sm:top-[28%] lg:top-[24%] right-[-3%] sm:right-[-1%] lg:right-[2%] will-change-transform"
                                style={objStyle(3)}
                            >
                                <div className="animate-float-slow">
                                    <img src="/images/landing/student-id.png" alt="Student ID" className="w-[65px] sm:w-[110px] lg:w-[175px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)] rotate-[-4deg]" />
                                </div>
                            </div>

                            {/* 4: Trophy (lower-left) */}
                            <div
                                ref={setObjRef(4)}
                                className="absolute bottom-[6%] left-[3%] sm:left-[8%] lg:left-[12%] hidden sm:block will-change-transform"
                                style={objStyle(4)}
                            >
                                <div className="animate-float-fast">
                                    <img src="/images/landing/trophy.png" alt="Trophy" className="w-[42px] sm:w-[50px] lg:w-[80px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)] rotate-[-4deg]" />
                                </div>
                            </div>

                            {/* 5: 20 peso (lower-right) */}
                            <div
                                ref={setObjRef(5)}
                                className="absolute bottom-[6%] right-[3%] sm:right-[6%] lg:right-[10%] hidden sm:block will-change-transform"
                                style={objStyle(5)}
                            >
                                <div className="animate-float-fast">
                                    <img src="/images/landing/20peso.png" alt="20 peso" className="w-[38px] sm:w-[48px] lg:w-[72px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.1)] rotate-[8deg]" />
                                </div>
                            </div>

                            {/* 6: 1 peso coin (desktop) */}
                            <div
                                ref={setObjRef(6)}
                                className="absolute top-[18%] left-[26%] hidden lg:block will-change-transform"
                                style={objStyle(6)}
                            >
                                <div className="animate-float-fast">
                                    <img src="/images/landing/1peso.png" alt="1 peso" className="w-[40px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.1)] rotate-[15deg]" />
                                </div>
                            </div>

                            {/* 7: 10 peso coin (desktop) */}
                            <div
                                ref={setObjRef(7)}
                                className="absolute top-[10%] right-[28%] hidden lg:block will-change-transform"
                                style={objStyle(7)}
                            >
                                <div className="animate-float-slow">
                                    <img src="/images/landing/10peso.png" alt="10 peso" className="w-[40px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.1)] rotate-[-10deg]" />
                                </div>
                            </div>

                            {/* 8: 5 peso coin (desktop) */}
                            <div
                                ref={setObjRef(8)}
                                className="absolute bottom-[18%] right-[20%] hidden lg:block will-change-transform"
                                style={objStyle(8)}
                            >
                                <div className="animate-float-medium">
                                    <img src="/images/landing/5peso.png" alt="5 peso" className="w-[38px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.1)] rotate-[-8deg]" />
                                </div>
                            </div>

                            {/* ===== CENTER: PHONE ===== */}
                            <div
                                className="relative z-[1] w-[55%] max-w-[270px]"
                                style={{
                                    opacity: heroVisible ? 1 : 0,
                                    transform: heroVisible
                                        ? (reducedMotion ? 'scale(1) translateY(0)' : `scale(${heroParallax.scale}) translateY(0)`)
                                        : 'scale(0.92) translateY(32px)',
                                    filter: heroVisible
                                        ? 'drop-shadow(0 8px 40px rgba(14,165,233,0.45)) drop-shadow(0 4px 16px rgba(14,165,233,0.3))'
                                        : 'blur(10px)',
                                    transition: heroVisible
                                        ? 'opacity 600ms ease-out 80ms, filter 800ms ease-out 300ms'
                                        : 'opacity 600ms ease-out 80ms, transform 600ms cubic-bezier(0.22,1,0.36,1) 80ms, filter 600ms ease-out 80ms',
                                }}
                            >
                                {/* Phone glow ring */}
                                <div
                                    className="tw-phone-glow"
                                    style={{
                                        opacity: heroVisible ? 1 : 0,
                                        transition: 'opacity 1200ms ease-out 400ms',
                                    }}
                                    aria-hidden="true"
                                />
                                <div
                                    className="overflow-hidden rounded-[1.5rem] sm:rounded-[2rem]"
                                    style={{
                                        maxHeight: 'clamp(280px, 48vw, 420px)',
                                        maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                                        WebkitMaskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                                    }}
                                >
                                    <img src="/images/landing/app-screenshot.png" alt="Tibuwise App" className="w-full" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Headline */}
                    <div
                        className="relative z-[2] text-center px-4 sm:px-6 -mt-4 sm:-mt-10 lg:-mt-16 pb-3 sm:pb-4 lg:pb-6"
                        style={reducedMotion ? undefined : { opacity: heroParallax.opacity }}
                    >
                        <h1 className="text-[1.75rem] sm:text-[2.5rem] md:text-[3.5rem] lg:text-[4.2rem] font-extrabold tracking-[-0.03em] text-gray-900 leading-[1.08]">
                            <span
                                className="inline-block"
                                style={{
                                    opacity: heroVisible ? 1 : 0,
                                    transform: heroVisible ? 'translateY(0)' : 'translateY(28px)',
                                    filter: heroVisible ? 'blur(0px)' : 'blur(4px)',
                                    transition: 'opacity 600ms cubic-bezier(0.22,1,0.36,1) 200ms, transform 600ms cubic-bezier(0.22,1,0.36,1) 200ms, filter 600ms ease-out 200ms',
                                }}
                            >
                                Teach kids to save,
                            </span>
                            <br />
                            <span
                                className="tw-gradient-text inline-block"
                                style={{
                                    opacity: heroVisible ? 1 : 0,
                                    transform: heroVisible ? 'translateY(0)' : 'translateY(28px)',
                                    filter: heroVisible ? 'blur(0px)' : 'blur(4px)',
                                    transition: 'opacity 600ms cubic-bezier(0.22,1,0.36,1) 300ms, transform 600ms cubic-bezier(0.22,1,0.36,1) 300ms, filter 600ms ease-out 300ms',
                                }}
                            >
                                coin by coin.
                            </span>
                        </h1>
                    </div>

                    {/* Description + CTA */}
                    <div
                        className="text-center px-4 sm:px-6 pb-10 sm:pb-16 lg:pb-28"
                        style={{
                            opacity: heroVisible ? 1 : 0,
                            transform: heroVisible ? 'translateY(0)' : 'translateY(24px)',
                            filter: heroVisible ? 'blur(0px)' : 'blur(3px)',
                            transition: 'opacity 600ms cubic-bezier(0.22,1,0.36,1) 400ms, transform 600ms cubic-bezier(0.22,1,0.36,1) 400ms, filter 600ms ease-out 400ms',
                        }}
                    >
                        <p className="text-[15px] sm:text-base md:text-lg text-gray-400 max-w-xl mx-auto leading-relaxed font-medium">
                            A smart piggy bank that connects to an app &mdash; drop coins in, set goals, earn badges, and watch savings grow.
                        </p>

                        <div
                            className="mt-6 sm:mt-8 flex flex-col items-center"
                            style={{
                                opacity: heroVisible ? 1 : 0,
                                transform: heroVisible ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
                                transition: 'opacity 600ms cubic-bezier(0.22,1,0.36,1) 520ms, transform 600ms cubic-bezier(0.22,1,0.36,1) 520ms',
                            }}
                        >
                            <a
                                href="https://github.com/gianpaolo29/Tibuwise-App/releases/download/v1.0.0/TibuWise.v1.apk"
                                download
                                className="download-btn group inline-flex items-center gap-3 sm:gap-4 rounded-full bg-gray-900 pl-4 pr-5 sm:pl-5 sm:pr-6 py-2.5 sm:py-3 hover:bg-gray-800 transition-all shadow-[0_4px_24px_rgba(0,0,0,0.12),0_1px_3px_rgba(0,0,0,0.08)]"
                            >
                                <img src="/tibuwise-icon.png" alt="Tibuwise" className="w-8 h-8 sm:w-9 sm:h-9 rounded-full shrink-0 object-cover" />
                                <div className="text-left">
                                    <p className="text-[10px] sm:text-[11px] text-gray-400 leading-tight font-medium">Free Android download</p>
                                    <p className="text-[14px] sm:text-[15px] text-white font-semibold leading-tight">Download the APK</p>
                                </div>
                                <Download className="download-btn-icon w-4 h-4 sm:w-5 sm:h-5 text-white ml-0.5 transition-transform" />
                            </a>
                            <p className="mt-2.5 text-[12px] sm:text-[13px] text-gray-400/70">Version 1.0.0 &middot; Android 8+ &middot; Free, no ads</p>
                        </div>
                    </div>
                </section>

                {/* ====== A. THE PROBLEM ====== */}
                <section id="problem" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-white relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    The Problem
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em] leading-tight">
                                    You can&apos;t see what&apos;s <span className="tw-gradient-text">in the jar</span>
                                </h2>
                            </Reveal>
                            <Reveal delay={60}>
                                <p className="mt-3 text-base text-gray-400 max-w-lg mx-auto font-medium">
                                    Millions save coins at home but have no idea how much they&apos;ve saved.
                                </p>
                            </Reveal>
                        </div>

                        {/* Stat strip */}
                        <Reveal delay={80}>
                            <div className="tw-feature-card group rounded-2xl border border-sky-100/80 bg-gradient-to-r from-sky-50/60 via-white to-sky-50/60 relative overflow-hidden mb-10">
                                <div className="tw-feature-card-shine" aria-hidden="true" />
                                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-10 py-6 px-6 relative z-[1]">
                                    <p className="text-4xl sm:text-5xl md:text-6xl font-extrabold tw-gradient-text leading-none">68%</p>
                                    <div className="text-center sm:text-left">
                                        <p className="text-base sm:text-lg text-gray-700 font-semibold">of Filipino adults with savings keep them at home</p>
                                        <p className="text-xs text-gray-300 mt-0.5">Source: BSP Financial Inclusion Survey</p>
                                    </div>
                                </div>
                            </div>
                        </Reveal>

                        {/* 3 problem cards */}
                        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                            {[
                                { icon: Eye, title: 'No way to track loose change', desc: 'Kids and adults who save coins in jars or piggy banks can\u2019t tell how much they have without opening it and counting by hand. Coins pile up with no record of the total.' },
                                { icon: Smartphone, title: 'Digital apps ignore physical coins', desc: 'GCash GSave, Maya Savings, and GoTyme Go Save only work with digital money. They can\u2019t accept the coins people receive as change from fares and daily purchases.' },
                                { icon: TrendingUp, title: 'Saving feels invisible', desc: 'Without a running total, saving feels slow and unrewarding. People lose motivation because they can\u2019t see progress, and small coins feel too insignificant to matter.' },
                            ].map(({ icon: Icon, title, desc }, i) => (
                                <Reveal key={title} delay={120 + i * 60} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-6 bg-white relative overflow-hidden h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center mb-4 shadow-sm relative z-[1]">
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <h3 className="text-[15px] font-bold text-gray-900 mb-2 relative z-[1]">{title}</h3>
                                        <p className="text-sm text-gray-400 leading-relaxed relative z-[1]">{desc}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ====== HOW IT WORKS ====== */}
                <section id="how-it-works" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-[#FAFBFC] relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    How it works
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em]">
                                    Simple as <span className="tw-gradient-text">1-2-3</span>
                                </h2>
                            </Reveal>
                        </div>
                        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8 lg:gap-12">
                            {[
                                { step: '1', icon: Coins, title: 'Drop Coins In', desc: 'Drop real coins into the Tibuwise box. Every coin is instantly detected and counted.' },
                                { step: '2', icon: Monitor, title: 'See Your Total on the LCD', desc: 'The built-in LCD screen shows your running total right away. No phone needed.' },
                                { step: '3', icon: Smartphone, title: 'Pair the App & Set Goals', desc: 'Optionally connect the mobile app to set savings goals, earn badges, and track progress. The box works without a phone.' },
                            ].map(({ step, icon: Icon, title, desc }, i) => (
                                <Reveal key={step} delay={i * 80} className="h-full">
                                    <div className="tw-step-card text-center group h-full">
                                        <div className="relative mx-auto w-14 h-14 mb-5">
                                            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center border border-gray-100/80 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_16px_rgba(14,165,233,0.12)] transition-all duration-300">
                                                <Icon className="w-6 h-6 text-sky-500" />
                                            </div>
                                            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-gradient-to-br from-sky-400 to-sky-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-[0_2px_8px_rgba(14,165,233,0.3)]">
                                                {step}
                                            </div>
                                        </div>
                                        <h3 className="text-base font-bold text-gray-900 mb-1.5">{title}</h3>
                                        <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ====== FEATURES ====== */}
                <section id="features" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-white relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    Features
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em]">
                                    Everything in <span className="tw-gradient-text">one place.</span>
                                </h2>
                            </Reveal>
                            <Reveal delay={80}>
                                <p className="mt-3 text-base text-gray-400 max-w-lg mx-auto font-medium">
                                    Tibuwise makes saving fun, visual, and rewarding for kids.
                                </p>
                            </Reveal>
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
                            {[
                                { icon: Coins, title: 'Coin Tracking', desc: 'Every coin dropped into the device is automatically counted and logged in real time.', gradient: 'from-amber-400 to-amber-600' },
                                { icon: Target, title: 'Savings Goals', desc: 'Set goals with target amounts and deadlines. Watch the progress bar fill up!', gradient: 'from-emerald-400 to-emerald-600' },
                                { icon: Trophy, title: 'Badges & Rewards', desc: 'Earn badges for milestones like first deposit, goal reached, and long streaks.', gradient: 'from-yellow-400 to-amber-500' },
                                { icon: Flame, title: 'Saving Streaks', desc: 'Build daily saving streaks and use streak freezes to protect your progress.', gradient: 'from-orange-400 to-red-500' },
                                { icon: Smartphone, title: 'Multi-Device', desc: 'Pair multiple piggy bank devices to one account. Perfect for siblings!', gradient: 'from-sky-400 to-sky-600' },
                                { icon: TrendingUp, title: 'Progress Reports', desc: 'Visual charts and stats so parents and kids can see saving habits over time.', gradient: 'from-violet-400 to-violet-600' },
                            ].map(({ icon: Icon, title, desc, gradient }, i) => (
                                <Reveal key={title} delay={i * 60} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-5 bg-white relative overflow-hidden h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-3.5 shadow-sm relative z-[1]`}>
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <h3 className="text-[15px] font-bold text-gray-900 mb-1 relative z-[1]">{title}</h3>
                                        <p className="text-sm text-gray-400 leading-relaxed relative z-[1]">{desc}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ====== B. VALUE PROPOSITION + 360° VIEWER ====== */}
                <section id="value-proposition" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-[#FAFBFC] relative overflow-hidden">
                    {/* Decorative orb */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(500px,100vw)] h-[min(500px,100vw)] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.04) 0%, transparent 70%)', filter: 'blur(40px)' }} aria-hidden="true" />

                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 relative z-[1]">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    Value Proposition
                                </div>
                            </Reveal>
                        </div>

                        {/* Two-column: 360° viewer left, quote right */}
                        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 items-start mb-8 sm:mb-10">
                            {/* Left: 360° Product Viewer */}
                            <Reveal delay={40}>
                                <div className="lg:sticky lg:top-28">
                                    <ProductViewer360 />
                                </div>
                            </Reveal>

                            {/* Right: Quote + tagline */}
                            <div>
                                <Reveal delay={80}>
                                    <div className="tw-feature-card rounded-2xl border border-sky-100/80 p-6 sm:p-8 bg-gradient-to-br from-sky-50/30 to-white relative overflow-hidden">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <Quote className="w-8 h-8 text-sky-200 mb-3 relative z-[1]" />
                                        <blockquote className="text-[15px] sm:text-base text-gray-600 leading-relaxed italic relative z-[1]">
                                            For adults aged 18 and above who save loose coins but cannot easily tell how much they have saved, Tibuwise is an electronic coin-counting box that automatically counts every coin, shows the running total on a screen, and tracks savings goals through a mobile app. Unlike ordinary piggy banks that must be opened and counted by hand, and savings apps that cannot accept physical coins, Tibuwise lets users see their savings grow with every coin.
                                        </blockquote>
                                        <p className="mt-4 text-sm font-bold tw-gradient-text relative z-[1]">Turn Every Coin Into Progress.</p>
                                    </div>
                                </Reveal>
                            </div>
                        </div>

                        {/* Value Proposition Canvas — full width below */}
                        <Reveal delay={120}>
                            <div className="grid md:grid-cols-2 gap-4 sm:gap-5 mb-8 sm:mb-10">
                                {/* Customer Profile */}
                                <div className="tw-feature-card rounded-2xl border border-gray-100/80 p-6 bg-white relative overflow-hidden">
                                    <div className="tw-feature-card-shine" aria-hidden="true" />
                                    <h3 className="text-base font-bold text-gray-900 mb-4 relative z-[1]">Customer Profile</h3>
                                    <div className="space-y-4 relative z-[1]">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Jobs</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Save loose coins from fares and daily purchases</li>
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Save for a goal (gadget, trip, emergency fund)</li>
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Keep track of how much is saved</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Pains</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-orange-400 mt-0.5">&#x2022;</span>Can&apos;t tell the total without counting by hand</li>
                                                <li className="flex gap-2"><span className="text-orange-400 mt-0.5">&#x2022;</span>Saving feels slow and unrewarding</li>
                                                <li className="flex gap-2"><span className="text-orange-400 mt-0.5">&#x2022;</span>Hard to track progress</li>
                                                <li className="flex gap-2"><span className="text-orange-400 mt-0.5">&#x2022;</span>Savings apps can&apos;t accept coins</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Gains</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>See savings grow</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Feel motivated</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Reach a goal sooner</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Good-looking and worth its price</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>

                                {/* Value Map */}
                                <div className="tw-feature-card rounded-2xl border border-gray-100/80 p-6 bg-white relative overflow-hidden">
                                    <div className="tw-feature-card-shine" aria-hidden="true" />
                                    <h3 className="text-base font-bold text-gray-900 mb-4 relative z-[1]">Value Map</h3>
                                    <div className="space-y-4 relative z-[1]">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Products &amp; Services</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Compact savings box with electronic counter</li>
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Coin slot sensor</li>
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>LCD running total plus mobile app</li>
                                                <li className="flex gap-2"><span className="text-sky-400 mt-0.5">&#x2022;</span>Enclosed secure box</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Pain Relievers</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Total always visible</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Instant feedback after every coin</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Check goal progress any time</li>
                                                <li className="flex gap-2"><span className="text-emerald-400 mt-0.5">&#x2022;</span>Works with physical coins without a phone, account, or internet</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-1.5">Gain Creators</p>
                                            <ul className="text-sm text-gray-500 leading-relaxed space-y-1">
                                                <li className="flex gap-2"><span className="text-violet-400 mt-0.5">&#x2022;</span>Visible, game-like progress</li>
                                                <li className="flex gap-2"><span className="text-violet-400 mt-0.5">&#x2022;</span>Compact secure box</li>
                                                <li className="flex gap-2"><span className="text-violet-400 mt-0.5">&#x2022;</span>&#x20B1;1,000 price includes peso-coin counting, app, and branded design</li>
                                                <li className="flex gap-2"><span className="text-violet-400 mt-0.5">&#x2022;</span>Gift-ready packaging</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Reveal>

                        {/* Types of Value */}
                        <Reveal delay={160}>
                            <h3 className="text-xl font-bold text-gray-900 text-center mb-6">Types of Value</h3>
                        </Reveal>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                            {[
                                { icon: Zap, title: 'Functional', desc: 'Counts coins automatically and shows the total.', gradient: 'from-sky-400 to-sky-600' },
                                { icon: Heart, title: 'Emotional', desc: 'A feeling of progress every time the total goes up.', gradient: 'from-pink-400 to-pink-600' },
                                { icon: Users, title: 'Social', desc: 'Something to show friends and family, and a gift that builds good money habits.', gradient: 'from-violet-400 to-violet-600' },
                                { icon: DollarSign, title: 'Financial', desc: 'A one-time ₱1,000 purchase with no account fees.', gradient: 'from-emerald-400 to-emerald-600' },
                            ].map(({ icon: Icon, title, desc, gradient }, i) => (
                                <Reveal key={title} delay={180 + i * 60} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-5 bg-white relative overflow-hidden h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-3.5 shadow-sm relative z-[1]`}>
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <h3 className="text-[15px] font-bold text-gray-900 mb-1 relative z-[1]">{title}</h3>
                                        <p className="text-sm text-gray-400 leading-relaxed relative z-[1]">{desc}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ====== C. WHY TIBUWISE ====== */}
                <section id="why-tibuwise" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-white relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    Why Tibuwise
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em]">
                                    How we <span className="tw-gradient-text">compare</span>
                                </h2>
                            </Reveal>
                        </div>
                        <Reveal delay={80}>
                            <div className="tw-table-wrap overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6">
                                <table className="tw-comparison-table w-full text-sm border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="text-left py-3 px-4 text-xs font-bold uppercase tracking-[0.1em] text-sky-500 border-b border-gray-100">Alternative</th>
                                            <th className="text-left py-3 px-4 text-xs font-bold uppercase tracking-[0.1em] text-sky-500 border-b border-gray-100">What it offers</th>
                                            <th className="text-left py-3 px-4 text-xs font-bold uppercase tracking-[0.1em] text-sky-500 border-b border-gray-100">What Tibuwise does better</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-gray-500">
                                        <tr className="border-b border-gray-50">
                                            <td className="py-3.5 px-4 font-medium text-gray-700">Ordinary piggy bank or jar</td>
                                            <td className="py-3.5 px-4">Cheap and familiar</td>
                                            <td className="py-3.5 px-4">Shows the total without opening or counting</td>
                                        </tr>
                                        <tr className="border-b border-gray-50">
                                            <td className="py-3.5 px-4 font-medium text-gray-700">Generic electronic coin jars (~&#x20B1;299)</td>
                                            <td className="py-3.5 px-4">Same counting function</td>
                                            <td className="py-3.5 px-4">Local brand, peso-coin counting, mobile app, gift-ready design</td>
                                        </tr>
                                        <tr>
                                            <td className="py-3.5 px-4 font-medium text-gray-700">Savings apps &amp; e-wallets</td>
                                            <td className="py-3.5 px-4">Interest and convenience</td>
                                            <td className="py-3.5 px-4">Works with physical coins, no phone, account, or internet needed</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </Reveal>
                    </div>
                </section>

                {/* ====== D. CUSTOMER ====== */}
                <section id="customer" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-[#FAFBFC] relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    Customer
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em]">
                                    Meet <span className="tw-gradient-text">Andrew</span>
                                </h2>
                            </Reveal>
                        </div>

                        {/* Two-column: photo left, persona + callout right */}
                        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 items-stretch mb-8 sm:mb-10">
                            {/* Left: Andrew photo */}
                            <Reveal delay={60} className="h-full">
                                <div className="rounded-2xl overflow-hidden border border-gray-100/80 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.02)] h-full">
                                    <img
                                        src="/images/andrew-photo.png"
                                        loading="lazy"
                                        alt="Andrew Villanueva, 15, Grade 10 student from Lipa City, Batangas, using the Tibuwise coin box"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </Reveal>

                            {/* Right: Persona details + What we learned */}
                            <div className="flex flex-col gap-6">
                                <Reveal delay={80} className="flex-1">
                                    <div className="tw-feature-card rounded-2xl border border-gray-100/80 p-6 bg-white relative overflow-hidden h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <div className="relative z-[1]">
                                            <div className="flex items-center gap-3 mb-5">
                                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center shadow-sm shrink-0">
                                                    <span className="text-white text-lg font-bold">A</span>
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-bold text-gray-900">Andrew Villanueva</h3>
                                                    <p className="text-sm text-gray-400">Customer Persona</p>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Age</p>
                                                    <p className="text-gray-700 font-medium">15 years old</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Grade</p>
                                                    <p className="text-gray-700 font-medium">Grade 10</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Location</p>
                                                    <p className="text-gray-700 font-medium">Lipa City, Batangas</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Allowance</p>
                                                    <p className="text-gray-700 font-medium">&#x20B1;100&ndash;150 / day</p>
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Goal</p>
                                                    <p className="text-gray-700 font-medium">Save loose change for a new gadget without losing track of the total</p>
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-500 mb-0.5">Frustration</p>
                                                    <p className="text-gray-700 font-medium">Can&apos;t tell how much is in his jar &mdash; counting by hand is tedious and coins get spent before they add up</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Reveal>

                                <Reveal delay={120}>
                                    <div className="tw-feature-card rounded-2xl border border-amber-100/80 p-6 bg-gradient-to-br from-amber-50/30 to-white relative overflow-hidden">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <h3 className="text-base font-bold text-gray-900 mb-2 relative z-[1]">What we learned</h3>
                                        <p className="text-sm text-gray-500 leading-relaxed relative z-[1]">
                                            We surveyed 10 teenagers. Interest was strong, but 9 of 10 would pay less than &#x20B1;1,000. So the buyer is the adult: parents, guardians, gift buyers, and adults who save their own coins.
                                        </p>
                                    </div>
                                </Reveal>
                            </div>
                        </div>

                        {/* End-user cards — full width */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                            {[
                                { icon: Briefcase, title: 'Working adults', note: 'Primary' },
                                { icon: Users, title: 'Parents & guardians', note: '' },
                                { icon: GraduationCap, title: 'College students & young adults', note: '' },
                                { icon: Gift, title: 'Gift buyers', note: '' },
                                { icon: ShoppingBag, title: 'Small business owners', note: '' },
                            ].map(({ icon: Icon, title, note }, i) => (
                                <Reveal key={title} delay={160 + i * 60} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-4 bg-white relative overflow-hidden text-center h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center mx-auto mb-3 shadow-sm relative z-[1]">
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <h3 className="text-[13px] font-bold text-gray-900 leading-tight relative z-[1]">{title}</h3>
                                        {note && <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-sky-500 relative z-[1]">{note}</span>}
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ====== E. MARKET ====== */}
                <section id="market" className="tw-section-divider py-14 sm:py-20 lg:py-28 bg-white relative">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                        <div className="text-center mb-10 sm:mb-14">
                            <Reveal>
                                <div className="tw-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-sky-600 mb-4">
                                    <Sparkles className="w-3 h-3" />
                                    Market
                                </div>
                            </Reveal>
                            <Reveal delay={40}>
                                <h2 className="text-2xl sm:text-3xl md:text-[2.8rem] font-extrabold text-gray-900 tracking-[-0.02em]">
                                    Market <span className="tw-gradient-text">opportunity</span>
                                </h2>
                            </Reveal>
                        </div>

                        {/* TAM / SAM / SOM */}
                        <div className="grid sm:grid-cols-3 gap-4 sm:gap-5 mb-8 sm:mb-10">
                            {[
                                { label: 'TAM', number: 69, suffix: ' million', sub: 'Filipino adults aged 18+', money: '₱34.4 billion' },
                                { label: 'SAM', number: 17.3, suffix: ' million', sub: 'Adults who save and keep savings at home', money: '₱8.6 billion' },
                                { label: 'SOM', number: 865, suffix: '–1,730', sub: 'Units in year one', money: '₱432,000–₱863,000' },
                            ].map(({ label, number, suffix, sub, money }, i) => (
                                <Reveal key={label} delay={60 + i * 80} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-6 bg-white relative overflow-hidden text-center h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <p className="text-xs font-bold uppercase tracking-[0.15em] text-sky-500 mb-2 relative z-[1]">{label}</p>
                                        <p className="text-3xl md:text-4xl font-extrabold text-gray-900 relative z-[1]">
                                            <AnimatedNumber target={number} suffix={suffix} />
                                        </p>
                                        <p className="text-sm text-gray-500 mt-1 relative z-[1]">{sub}</p>
                                        <p className="text-xs text-gray-300 mt-1 relative z-[1]">{money}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                        <Reveal delay={100}>
                            <p className="text-xs text-gray-300 text-center mb-10">Estimates based on PSA and BSP statistics, at &#x20B1;1,000 per unit.</p>
                        </Reveal>

                        {/* Industry trends */}
                        <Reveal delay={120}>
                            <h3 className="text-xl font-bold text-gray-900 text-center mb-6">Industry Trends</h3>
                        </Reveal>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8 sm:mb-10">
                            {[
                                'Most Filipinos still save at home.',
                                'Growing push for youth financial literacy (BSP Youth Financial Inclusion Initiative, January 2025).',
                                'Digital savings are growing but not built for coins.',
                                'Online selling is easy to access.',
                            ].map((text, i) => (
                                <Reveal key={i} delay={140 + i * 60} className="h-full">
                                    <div className="tw-feature-card group rounded-2xl border border-gray-100/80 p-5 bg-white relative overflow-hidden h-full">
                                        <div className="tw-feature-card-shine" aria-hidden="true" />
                                        <p className="text-sm text-gray-500 leading-relaxed relative z-[1]">{text}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>

                        {/* Expandable panels */}
                        <div className="space-y-4">
                            <Reveal delay={200}>
                                <ExpandablePanel title="Competitive Forces">
                                    <div className="space-y-2">
                                        <p><strong>New entrants:</strong> High. <strong>Supplier power:</strong> Moderate. <strong>Buyer power:</strong> High. <strong>Substitutes:</strong> High. <strong>Rivalry:</strong> High.</p>
                                        <p className="text-gray-700 font-medium">So we compete on brand, design, peso-coin accuracy, gift-ready packaging, and local service, not on price alone.</p>
                                    </div>
                                </ExpandablePanel>
                            </Reveal>
                            <Reveal delay={240}>
                                <ExpandablePanel title="Market Boundaries">
                                    <ul className="space-y-1.5">
                                        <li><strong>Product:</strong> Electronic coin-counting savings boxes for personal use.</li>
                                        <li><strong>Customer:</strong> Adults 18 and above.</li>
                                        <li><strong>Geography:</strong> Philippines, starting with our local community and campuses.</li>
                                        <li><strong>Price:</strong> &#x20B1;1,000.</li>
                                        <li><strong>Channels:</strong> Social media, online marketplaces, local and campus sellers.</li>
                                    </ul>
                                </ExpandablePanel>
                            </Reveal>
                        </div>
                    </div>
                </section>

                {/* ====== FOOTER ====== */}
                <footer className="relative overflow-hidden">
                    {/* Gradient top border */}
                    <div className="h-px bg-gradient-to-r from-transparent via-sky-200/40 to-transparent" />

                    <div className="bg-gray-950 py-10 sm:py-14">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
                            {/* Top row: branding + nav links */}
                            <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-8 mb-10">
                                {/* Brand */}
                                <div className="flex flex-col items-center sm:items-start gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <img src="/tibuwise-icon.png" alt="Tibuwise" className="w-8 h-8 rounded-xl shadow-sm" />
                                        <span className="text-[15px] font-semibold tracking-tight text-white">Tibuwise</span>
                                    </div>
                                    <p className="text-sm text-gray-500 max-w-xs text-center sm:text-left leading-relaxed">
                                        The smart coin-counting box that makes saving visible, fun, and rewarding.
                                    </p>
                                </div>

                                {/* Quick links */}
                                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
                                    {[
                                        { label: 'Problem', id: 'problem' },
                                        { label: 'Product', id: 'value-proposition' },
                                        { label: 'Customer', id: 'customer' },
                                        { label: 'Market', id: 'market' },
                                    ].map(({ label, id }) => (
                                        <a
                                            key={id}
                                            href={`#${id}`}
                                            onClick={(e) => { e.preventDefault(); smoothScrollTo(id); }}
                                            className="text-gray-500 hover:text-white transition-colors font-medium"
                                        >
                                            {label}
                                        </a>
                                    ))}
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-gradient-to-r from-transparent via-gray-800 to-transparent mb-6" />

                            {/* Bottom row */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                                <p className="text-xs text-gray-600 font-medium">&copy; 2026 Tibuwise. All rights reserved.</p>
                                <p className="text-xs text-gray-700 font-medium">Made with <span className="tw-gradient-text">&#x2764;</span> in the Philippines</p>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>

            <style>{motionCSSVars}</style>
            <style>{`
                /* ══ Premium Landing Base ══ */
                .tw-landing {
                    background: linear-gradient(180deg, #FAFBFC 0%, #F7F9FB 40%, #F5F8FA 100%);
                    position: relative;
                }

                /* Ambient background - subtle noise/grain */
                .tw-ambient-bg {
                    position: fixed;
                    inset: 0;
                    pointer-events: none;
                    z-index: 0;
                    opacity: 0.4;
                    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
                }

                /* ══ Hero glow orbs ══ */
                .tw-hero-glow {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    overflow: hidden;
                }
                .tw-glow-orb {
                    position: absolute;
                    border-radius: 50%;
                    filter: blur(80px);
                    opacity: 0.35;
                }
                .tw-glow-orb-1 {
                    width: 400px; height: 400px;
                    background: radial-gradient(circle, rgba(14,165,233,0.2), transparent 70%);
                    top: -10%; left: 20%;
                    animation: tw-orb-drift-1 12s ease-in-out infinite;
                }
                .tw-glow-orb-2 {
                    width: 300px; height: 300px;
                    background: radial-gradient(circle, rgba(56,189,248,0.15), transparent 70%);
                    top: 30%; right: 10%;
                    animation: tw-orb-drift-2 15s ease-in-out infinite;
                }
                .tw-glow-orb-3 {
                    width: 250px; height: 250px;
                    background: radial-gradient(circle, rgba(125,211,252,0.12), transparent 70%);
                    bottom: 10%; left: 35%;
                    animation: tw-orb-drift-3 10s ease-in-out infinite;
                }

                @keyframes tw-orb-drift-1 {
                    0%, 100% { transform: translate(0, 0) scale(1); }
                    33% { transform: translate(30px, 20px) scale(1.05); }
                    66% { transform: translate(-20px, 10px) scale(0.95); }
                }
                @keyframes tw-orb-drift-2 {
                    0%, 100% { transform: translate(0, 0) scale(1); }
                    33% { transform: translate(-25px, -15px) scale(1.08); }
                    66% { transform: translate(15px, -25px) scale(0.96); }
                }
                @keyframes tw-orb-drift-3 {
                    0%, 100% { transform: translate(0, 0) scale(1); }
                    50% { transform: translate(20px, -20px) scale(1.04); }
                }

                /* ══ Phone glow ring ══ */
                .tw-phone-glow {
                    position: absolute;
                    inset: -20%;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(14,165,233,0.12) 0%, rgba(14,165,233,0.04) 40%, transparent 70%);
                    z-index: -1;
                    animation: tw-phone-pulse 4s ease-in-out infinite;
                }
                @keyframes tw-phone-pulse {
                    0%, 100% { transform: scale(1); opacity: 0.8; }
                    50% { transform: scale(1.06); opacity: 1; }
                }

                /* ══ Gradient text with shimmer ══ */
                .tw-gradient-text {
                    background: linear-gradient(135deg, #0ea5e9 0%, #38bdf8 40%, #7dd3fc 60%, #0ea5e9 100%);
                    background-size: 200% auto;
                    -webkit-background-clip: text;
                    background-clip: text;
                    -webkit-text-fill-color: transparent;
                    animation: tw-shimmer 4s ease-in-out infinite;
                }
                @keyframes tw-shimmer {
                    0%, 100% { background-position: 0% center; }
                    50% { background-position: 100% center; }
                }

                /* ══ Section badge pill ══ */
                .tw-badge {
                    background: linear-gradient(135deg, rgba(14,165,233,0.06), rgba(56,189,248,0.08));
                    border: 1px solid rgba(14,165,233,0.1);
                }

                /* ══ Section divider ══ */
                .tw-section-divider::before {
                    content: '';
                    position: absolute;
                    top: 0; left: 10%; right: 10%;
                    height: 1px;
                    background: linear-gradient(90deg, transparent, rgba(14,165,233,0.1) 30%, rgba(14,165,233,0.1) 70%, transparent);
                }

                /* ══ Feature card premium hover ══ */
                .tw-feature-card {
                    transition: transform 350ms cubic-bezier(0.22,1,0.36,1),
                                box-shadow 350ms cubic-bezier(0.22,1,0.36,1),
                                border-color 350ms ease-out;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.02), 0 4px 12px rgba(0,0,0,0.02);
                }
                .tw-feature-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 30px rgba(14,165,233,0.08), 0 2px 8px rgba(0,0,0,0.04);
                    border-color: rgba(14,165,233,0.12);
                }

                /* Shine sweep on hover */
                .tw-feature-card-shine {
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(
                        105deg,
                        transparent 40%,
                        rgba(14,165,233,0.03) 45%,
                        rgba(14,165,233,0.05) 50%,
                        rgba(14,165,233,0.03) 55%,
                        transparent 60%
                    );
                    background-size: 250% 100%;
                    background-position: 200% 0;
                    transition: background-position 600ms ease-out;
                }
                .tw-feature-card:hover .tw-feature-card-shine {
                    background-position: -50% 0;
                }

                /* ══ 360° Product Viewer ══ */
                .tw-viewer-wrapper {
                    perspective: 1200px;
                }
                .tw-viewer-glow {
                    position: absolute;
                    inset: -15%;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(14,165,233,0.06) 0%, rgba(56,189,248,0.03) 40%, transparent 70%);
                    filter: blur(40px);
                    z-index: 0;
                    animation: tw-viewer-glow-pulse 5s ease-in-out infinite;
                    pointer-events: none;
                }
                @keyframes tw-viewer-glow-pulse {
                    0%, 100% { transform: scale(1); opacity: 0.6; }
                    50% { transform: scale(1.08); opacity: 1; }
                }
                .tw-viewer-card {
                    position: relative;
                    z-index: 1;
                    background: white;
                    border: 1px solid rgba(0,0,0,0.04);
                    box-shadow:
                        0 1px 2px rgba(0,0,0,0.03),
                        0 4px 16px rgba(0,0,0,0.04),
                        0 12px 40px rgba(14,165,233,0.06);
                    transition: box-shadow 400ms cubic-bezier(0.22,1,0.36,1),
                                transform 400ms cubic-bezier(0.22,1,0.36,1);
                }
                .tw-viewer-card:hover {
                    box-shadow:
                        0 1px 2px rgba(0,0,0,0.03),
                        0 8px 24px rgba(0,0,0,0.06),
                        0 20px 60px rgba(14,165,233,0.1);
                }
                .tw-viewer-card:active {
                    box-shadow:
                        0 1px 2px rgba(0,0,0,0.03),
                        0 4px 12px rgba(0,0,0,0.04),
                        0 8px 30px rgba(14,165,233,0.06);
                }
                .tw-viewer-inner-border {
                    border: 1px solid rgba(255,255,255,0.6);
                    box-shadow: inset 0 1px 0 rgba(255,255,255,0.8);
                }
                .tw-viewer-btn {
                    transition: all 300ms cubic-bezier(0.22,1,0.36,1);
                }
                .tw-viewer-btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                }
                .tw-viewer-btn:active:not(:disabled) {
                    transform: translateY(0) scale(0.98);
                }

                /* Loader ring animation */
                .tw-loader-ring {
                    width: 40px; height: 40px;
                    display: flex; align-items: center; justify-content: center;
                    position: relative;
                }
                .tw-loader-ring::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    border-radius: 50%;
                    border: 2px solid rgba(14,165,233,0.1);
                    border-top-color: #0ea5e9;
                    animation: tw-ring-spin 0.8s linear infinite;
                }
                @keyframes tw-ring-spin {
                    to { transform: rotate(360deg); }
                }

                /* Hint icon gentle spin */
                .tw-hint-spin {
                    animation: tw-hint-rotate 2s ease-in-out infinite;
                }
                @keyframes tw-hint-rotate {
                    0%, 100% { transform: rotate(0deg); }
                    50% { transform: rotate(180deg); }
                }

                /* ══ Comparison table ══ */
                .tw-comparison-table {
                    min-width: 480px;
                }
                .tw-comparison-table th {
                    white-space: nowrap;
                    font-size: 10px;
                }
                .tw-comparison-table td {
                    font-size: 13px;
                }
                .tw-table-wrap {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(14,165,233,0.2) transparent;
                }
                .tw-table-wrap::-webkit-scrollbar {
                    height: 4px;
                }
                .tw-table-wrap::-webkit-scrollbar-track {
                    background: transparent;
                }
                .tw-table-wrap::-webkit-scrollbar-thumb {
                    background: rgba(14,165,233,0.2);
                    border-radius: 2px;
                }

                /* ══ CTA glow ══ */
                .tw-cta-glow {
                    position: absolute;
                    top: 50%; left: 50%;
                    transform: translate(-50%, -50%);
                    width: 500px; height: 500px;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(14,165,233,0.08) 0%, transparent 70%);
                    filter: blur(60px);
                    animation: tw-cta-pulse 6s ease-in-out infinite;
                }
                @keyframes tw-cta-pulse {
                    0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
                    50% { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
                }

                /* ══ Nav link animated underline ══ */
                .nav-link-underline {
                    position: relative;
                }
                .nav-link-underline::after {
                    content: '';
                    position: absolute;
                    left: 0;
                    bottom: -2px;
                    width: 100%;
                    height: 1.5px;
                    background: linear-gradient(90deg, #0ea5e9, #38bdf8);
                    transform: scaleX(0);
                    transform-origin: left center;
                    transition: transform var(--motion-dur-fast) var(--motion-ease-out);
                }
                .nav-link-underline:hover::after {
                    transform: scaleX(1);
                }

                /* ══ Download button micro-interaction ══ */
                .download-btn {
                    transition: transform var(--motion-dur-fast) var(--motion-ease-out),
                                background-color 150ms,
                                box-shadow 300ms ease-out;
                }
                .download-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 28px rgba(0,0,0,0.15), 0 2px_8px_rgba(0,0,0,0.08);
                }
                .download-btn:hover .download-btn-icon {
                    transform: translateY(2px);
                }

                /* ══ Floating animations ══ */
                @keyframes float-slow {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-10px) rotate(2deg); }
                }
                @keyframes float-medium {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-8px) rotate(-2deg); }
                }
                @keyframes float-fast {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-6px) rotate(3deg); }
                }
                .animate-float-slow { animation: float-slow 6s ease-in-out infinite; }
                .animate-float-medium { animation: float-medium 5s ease-in-out infinite 0.5s; }
                .animate-float-fast { animation: float-fast 4.5s ease-in-out infinite 1s; }

                /* ══ Reduced motion ══ */
                @media (prefers-reduced-motion: reduce) {
                    .nav-link-underline::after { transition: none; }
                    .download-btn, .download-btn:hover { transform: none; transition: background-color 150ms; }
                    .download-btn:hover .download-btn-icon { transform: none; }
                    .animate-float-slow, .animate-float-medium, .animate-float-fast { animation: none; }
                    .tw-glow-orb-1, .tw-glow-orb-2, .tw-glow-orb-3 { animation: none; }
                    .tw-phone-glow { animation: none; }
                    .tw-gradient-text { animation: none; }
                    .tw-cta-glow { animation: none; }
                    .tw-viewer-glow { animation: none; }
                    .tw-hint-spin { animation: none; }
                    .tw-viewer-btn, .tw-viewer-btn:hover { transform: none; }
                }

                /* ══ Mobile responsive ══ */
                @media (max-width: 639px) {
                    .tw-glow-orb-1, .tw-glow-orb-2, .tw-glow-orb-3 {
                        opacity: 0.2;
                        filter: blur(60px);
                    }
                    .tw-cta-glow {
                        width: 300px; height: 300px;
                    }
                    .tw-viewer-card {
                        border-radius: 0.75rem;
                    }
                    .tw-comparison-table {
                        min-width: 420px;
                    }
                    .tw-comparison-table td,
                    .tw-comparison-table th {
                        padding: 8px 10px;
                    }
                    .tw-table-wrap {
                        position: relative;
                    }
                    .tw-table-wrap::after {
                        content: '';
                        position: absolute;
                        top: 0; bottom: 0; right: 0;
                        width: 24px;
                        background: linear-gradient(to right, transparent, rgba(255,255,255,0.8));
                        pointer-events: none;
                        z-index: 1;
                    }
                }
            `}</style>
        </>
    );
}
