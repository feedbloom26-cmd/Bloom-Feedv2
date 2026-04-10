# Bloom Feed Web Architecture & Replication Plan

## Goal
Build the current WebApp (`bloomfeed-main`) to correctly mirror the aesthetics, layout, and functionality of the live `https://bloom-feed.com/` site. 
Ensure the application is 100% mobile responsive in preparation for porting the core code and layout logic into React Native or Flutter for future App Store and Play Store releases.

## Phase 1: Local Baseline Assessment
- [x] Download project files.
- [x] Run `npm install` to prepare dependencies.
- [x] Spin up the local development server (Vite) and verify routing.
- [x] Cross-match existing components in the downloaded repo against the live site structure (e.g., NFT Marketplace, Social Feed, Neon Racing).

## Phase 2: High-Fidelity UI Match (Desktop & Web)
- [x] Standardize the **Neon/Web3 Design System** using the existing `tailwind.config.js`.
- [x] Implement premium UI effects: glassmorphism, glowing micro-animations, and responsive hero sections.
- [x] Use `shadcn/ui` components consistently to reduce tech debt.

## Phase 3: Mobile-First & Responsive Refactoring
- [x] Overhaul existing CSS structure utilizing Tailwind breakpoints (`sm:`, `md:`, `lg:`).
- [x] Refactor Navigation: Create a bottom-tab style menu for mobile viewports, or a slide-in offcanvas drawer, to make it feel like a Native app.
- [x] Clean up 3D Canvas elements (`@react-three/fiber`) to ensure performance does not throttle or overflow on mobile browser constraints.

## Phase 4: Future-proofing for App Stores (Play Store/App Store)
- [x] Keep state management strictly decoupled from pure UI components.
- [x] Ensure all API calls (Solana Web3, Vercel Serverless APIs) are isolated into service hooks making the eventual transition to React Native or Flutter clean and modular.
- [x] Remove `base44Client` completely and replace backend logic to point to standard Vercel API routes.
