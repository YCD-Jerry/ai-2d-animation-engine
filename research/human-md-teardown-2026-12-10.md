# human-md.ai teardown (2026-12-10)

Site: https://www.human-md.ai/  — "HUMAN.md — Briana (Mazzio) May", a scroll-driven personal manifesto ("a working manifesto, mostly").

## Stack (from the shipped bundle, 938 KB JS + 52 KB CSS, Vite)
- React app; GSAP + ScrollTrigger (pins with per-element offsets, some seeded-random ±200-460 px); Lenis smooth scroll
  (duration 1.7, easing 1.001-2^(-10t) = expo-out, custom virtualScroll with "flick" and "brake" so scenes settle).
- Custom WebGL2 2D compositor (#version 300 es): textured quads in camera units, camera (scale + x/y), rotation about a
  pivot, alpha masks (texelFetch mask), soft shadows from a blurred mip level, radial glow quads with two alpha stops,
  SDF edge rendering (smoothstep on fwidth) for crisp shapes/letters, circle reveal. Shader comments are plain English.
- Matter.js 2D physics: bodies with restitution 0 / .1 / .2 / .25 / .45 / .85 / 1, frictionAir .006 (things drop, bounce, settle).
- Canvas 2D in places; SVG feTurbulence noise; clip-path / mask reveals.
- 1,244 painted image parts (webp): e.g. c1s-her-step1..5 + her-walk1/2 (walk as replacement drawings), armlx1..6 (arm pose
  sequence), avg-hat1..5, tuft1..10 (grass), window-up/down, blind-snap, camcloth + camcloth-jolt, train boxcar + wheel hubs + rims
  (rotating cutout parts), bulb + bulb-lit, pd-smile/pd-worry/pd-cubist (expression swaps).

## Motion numbers
- UI/transition durations cluster at 0.25-0.9 s (most common .5, .25, .7, .6, .8); nothing long.
- Ease-out-expo cubic-bezier(.16,1,.3,1) for nearly every CSS transition; hint uses ease-in-out-cubic (.65,0,.35,1).
- Micro-life in CSS: breathe = scale 1 -> 1.035 -> 1 over 4.6 s ease-in-out; fidget = small rotate/translate .42 s alternate with
  per-element delay var(--d); drift = 14 px over 7 s in steps(10) (stop-motion stepping); steam = SVG stroke-dashoffset 2.6 s linear;
  grain = 0.9 s steps(6) jitter of a noise layer (film grain on "sixes"); caret blink 1.05 s step-end.
- A spring follower with stiffness .18 / damping .08 (per-frame lerp-style).

## Why it feels good (what to learn)
1. Scroll is the timeline: every frame is a function of scroll position (the same idea as motion-lab's "every frame is a pure
   function of t"). Swap scroll for time and it is a film.
2. One art direction, carried everywhere: flat colour fields (cobalt blue, pink, green felt, sand floor), classical-portrait painted
   cut-out people and props, big grotesk display words, small typewriter notes. Literal visual puns ("bring to the table" -> a tablecloth;
   "machines" -> rows of wooden mannequins).
3. One motif travels through the whole piece: the red dot from "HUMAN.md" hops across the words as they are written (shape rhyme).
4. Restraint: micro-motions are tiny (3.5 % breathing), slow, and stepped (steps(10), steps(6)) so they read as handmade/stop-motion
   instead of digital smoothness.
5. Cutout + replacement animation: consistency comes from drawing each part once and reusing it; code supplies timing, physics,
   camera and life. This is the most AI-friendly 2D technique and the closest proof of the user's idea.
