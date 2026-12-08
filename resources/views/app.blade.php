<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }

            /* Phase 0: splash screen - premium */
            #tw-splash {
                position: fixed; inset: 0; z-index: 9999;
                background: linear-gradient(160deg, #f0f9ff 0%, #e8f4fe 40%, #f0f9ff 100%);
                display: flex; align-items: center; justify-content: center; flex-direction: column;
                font-family: system-ui, -apple-system, sans-serif;
            }
            #tw-splash::before {
                content: '';
                position: absolute;
                top: 50%; left: 50%;
                transform: translate(-50%, -50%);
                width: 400px; height: 400px;
                border-radius: 50%;
                background: radial-gradient(circle, rgba(14,165,233,0.08) 0%, transparent 70%);
                filter: blur(40px);
                animation: tw-splash-glow 3s ease-in-out infinite;
            }
            @keyframes tw-splash-glow {
                0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
                50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
            }
            #tw-splash.is-exiting {
                opacity: 0; transform: scale(0.98);
                transition: opacity 400ms cubic-bezier(0.22,1,0.36,1), transform 400ms cubic-bezier(0.22,1,0.36,1);
            }
            #tw-splash.is-hidden { display: none; }

            #tw-splash-center {
                position: relative;
                display: flex; flex-direction: column; align-items: center;
                z-index: 1;
            }
            #tw-splash-icon-wrap {
                position: relative;
                display: flex; align-items: center; justify-content: center;
                margin-bottom: 28px;
            }
            #tw-splash-icon {
                width: 80px; height: 80px; border-radius: 22px;
                animation: tw-breathe 2.2s ease-in-out infinite;
                box-shadow: 0 16px 48px rgba(14,165,233,0.14), 0 4px 16px rgba(14,165,233,0.08), 0 0 0 1px rgba(14,165,233,0.04);
                opacity: 0; transform: scale(0.88) translateY(8px);
                transition: opacity 400ms cubic-bezier(0.22,1,0.36,1), transform 500ms cubic-bezier(0.22,1,0.36,1);
            }
            #tw-splash-icon.show { opacity: 1; transform: scale(1) translateY(0); }
            #tw-splash-corners {
                position: absolute;
                width: 120px; height: 120px;
                opacity: 0; transform: scale(1.15) rotate(8deg);
                transition: opacity 350ms ease-out, transform 450ms cubic-bezier(0.22,1,0.36,1);
            }
            #tw-splash-corners.show { opacity: 0.5; transform: scale(1) rotate(0deg); }
            #tw-splash-corners svg { width: 100%; height: 100%; }

            #tw-splash-word {
                font-size: 20px; font-weight: 700; letter-spacing: -0.025em;
                color: #0c4a6e; display: flex; gap: 1px;
                margin-bottom: 10px;
            }
            #tw-splash-word span {
                opacity: 0; transform: translateY(6px);
                filter: blur(2px);
                transition: opacity 100ms ease-out, transform 100ms cubic-bezier(0.22,1,0.36,1), filter 100ms ease-out;
            }
            #tw-splash-word span.show { opacity: 1; transform: translateY(0); filter: blur(0px); }

            #tw-splash-sub {
                font-size: 13px; color: #7dd3fc; opacity: 0;
                letter-spacing: 0.02em;
                transform: translateY(4px);
                transition: opacity 400ms ease-out, transform 400ms cubic-bezier(0.22,1,0.36,1);
            }
            #tw-splash-sub.show { opacity: 1; transform: translateY(0); }

            /* Splash loading bar */
            #tw-splash-bar {
                width: 120px; height: 2px;
                background: rgba(14,165,233,0.1);
                border-radius: 2px;
                margin-top: 20px;
                overflow: hidden;
                opacity: 0;
                transition: opacity 300ms ease-out;
            }
            #tw-splash-bar.show { opacity: 1; }
            #tw-splash-bar::after {
                content: '';
                display: block;
                width: 40%; height: 100%;
                background: linear-gradient(90deg, #38bdf8, #0ea5e9);
                border-radius: 2px;
                animation: tw-bar-slide 1.4s ease-in-out infinite;
            }
            @keyframes tw-bar-slide {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(350%); }
            }

            #tw-splash-skip {
                position: absolute; bottom: 48px;
                font-size: 13px; color: #7dd3fc; opacity: 0;
                cursor: pointer; border: none; background: none;
                letter-spacing: 0.02em;
                transition: opacity 400ms ease-out, color 200ms ease;
            }
            #tw-splash-skip.show { opacity: 1; }
            #tw-splash-skip:hover { color: #0ea5e9; }

            @keyframes tw-breathe {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.04); }
            }
            @media (prefers-reduced-motion: reduce) {
                #tw-splash-icon { animation: none; }
                #tw-splash-corners { transition: none; }
                #tw-splash::before { animation: none; }
                #tw-splash-bar::after { animation: none; width: 100%; }
            }
        </style>

        <link rel="icon" href="/tibuwise-icon.png" type="image/png">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        {{-- Phase 0 splash: visible before JS --}}
        <div id="tw-splash" role="status" aria-live="polite" aria-label="Loading Tibuwise">
            <div id="tw-splash-center">
                <div id="tw-splash-icon-wrap">
                    <img id="tw-splash-icon" src="/tibuwise-icon.png" alt="" />
                    <div id="tw-splash-corners">
                        <svg viewBox="0 0 120 120" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round">
                            <polyline points="1,18 1,1 18,1" /><polyline points="102,1 119,1 119,18" />
                            <polyline points="119,102 119,119 102,119" /><polyline points="18,119 1,119 1,102" />
                        </svg>
                    </div>
                </div>
                <div id="tw-splash-word"></div>
                <div id="tw-splash-sub">Loading Tibuwise&hellip;</div>
                <div id="tw-splash-bar"></div>
            </div>
            <button id="tw-splash-skip" onclick="document.getElementById('tw-splash').classList.add('is-exiting');setTimeout(function(){document.getElementById('tw-splash').classList.add('is-hidden');},400);">Tap to skip</button>
        </div>
        <script>
        (function(){
            // Icon fades in first
            setTimeout(function(){document.getElementById('tw-splash-icon').classList.add('show');},100);
            // Corner brackets slide in
            setTimeout(function(){document.getElementById('tw-splash-corners').classList.add('show');},400);
            // Letter-by-letter wordmark
            var w=document.getElementById('tw-splash-word'),name='Tibuwise';
            for(var i=0;i<name.length;i++){var s=document.createElement('span');s.textContent=name[i];w.appendChild(s);}
            var letters=w.querySelectorAll('span');
            for(var j=0;j<letters.length;j++){(function(el,d){setTimeout(function(){el.classList.add('show');},d);})(letters[j],550+j*40);}
            // Subtitle + bar
            setTimeout(function(){document.getElementById('tw-splash-sub').classList.add('show');},950);
            setTimeout(function(){document.getElementById('tw-splash-bar').classList.add('show');},1050);
            // Skip button
            setTimeout(function(){var sk=document.getElementById('tw-splash-skip');if(sk)sk.classList.add('show');},1200);
        })();
        </script>
        <x-inertia::app />
    </body>
</html>
