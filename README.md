# 6G Studio — Interactive 3D WebGL Homepage

An interactive 3D portfolio homepage inspired by **6G Studio**, built with **Vite + React + TypeScript + Three.js + GSAP** and ready for one-click deployment on **Vercel**.

## Features

- **Free-Fall 3D Designer Centerpiece (`src/three/CharacterRig.ts`)**
  - Custom sculpted streetwear figure (black beret, wraparound sunglasses, multi-baffle puffer jacket, floating drawstrings, baggy cargo pants, and chunky `#ff295e` pink sneakers).
  - **Custom GLSL Cloth-Billowing Vertex Shader:** Multi-octave wind waves and fabric fold ripples animate continuously across the jacket, sleeves, and pants—intensifying with scroll velocity and Zero Gravity mode.
  - **Passing Artwork Reflection Shader:** Dynamically blends the accent colors of the closest orbiting portfolio cards across the front of the jacket fabric.
  - **Hierarchical Limb Inertia:** Arms, forearms, legs, head, beret, and hoodie cords react organically to upward airflow and mouse parallax.
- **Spiraling 3D Helix & Zero Gravity Physics (`src/three/HelixGallery.ts`)**
  - Smooth inertial wheel/drag scrolling winds curved 3D portfolio cards in a continuous helix around the central figure.
  - **Zero Gravity Switch:** Detaches every card from the helix into 3D drifting physics with angular tumble, soft viewport boundary bounces, mouse-cursor repulsion, and a dark architectural grid theme shift (plus luminous white/cyan outfit inversion).
  - **Category Filtering:** Smooth GSAP filter transitions across `ALL WORKS`, `SOCIAL MEDIA`, `THUMBNAILS`, `MUSIC`, `CORPORATE`, and `LOGOS`.
- **Editorial HUD & Easter Eggs**
  - Live **Paris (FR)** and **Seoul (SK)** clocks in the top navigation bar.
  - Zero-dependency **Web Audio API** sound synthesizer (`SOUND ON / OFF`) for ambient free-fall hum, hover ticks, and gravity-shift sweeps.
  - Hidden **`®` coin easter egg** next to the logo that launches a playable free-fall pixel mini-game.

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to Vercel

```bash
npm run build
```

Connect this GitHub repository directly in [Vercel](https://vercel.com/) — Vite is auto-detected and `vercel.json` is preconfigured.
