# Moodi Project Structure

This is how the repo is organized. Follow it so we can all work in parallel without breaking each other's code.

**The one rule that matters most:** Expo Router decides what is a screen by WHERE the file lives. Files in `src/app/` are routes. Moving a route file out of `src/app/` deletes that screen from the app. Everything else can live anywhere.

---

## The tree

Key: `Route: /x → features/y` means the file in `src/app/` is a one-line pointer (it creates the URL `/x`), and the real screen code lives in `features/y`. Not two copies, two jobs: address vs. screen. See Rule 1.

```
2611_Team03/
├── assets/
│   ├── fonts/
│   └── images/
│       ├── shared/              app icon, splash, anything used by more than one feature
│       ├── pet-oasis/           backdrop, hud/ icons, Mochi art
│       ├── today/
│       ├── tasks/
│       └── progress/
│
├── src/
│   ├── app/                     ROUTES ONLY. Every file here is a screen or a layout.
│   │   ├── _layout.tsx          Root layout (SHARED). App-wide providers live here.
│   │   ├── onboarding.tsx       Route: /onboarding    → 1-line pointer to features/onboarding/OnboardingScreen.tsx
│   │   └── (tabs)/
│   │       ├── _layout.tsx      Tab bar (SHARED). Today / Tasks / Progress / Pet
│   │       ├── index.tsx        Route: /  (first tab: Today)  → features/today
│   │       ├── tasks.tsx        Route: /tasks                 → features/tasks
│   │       ├── progress.tsx     Route: /progress              → features/progress
│   │       └── pet.tsx          Route: /pet                   → features/pet-oasis
│   │
│   ├── features/                ONE FOLDER PER FEATURE. Each person works in their own.
│   │   ├── onboarding/
│   │   │   └── OnboardingScreen.tsx
│   │   ├── pet-oasis/
│   │   │   ├── OasisScreen.tsx
│   │   │   ├── art.ts           image registry for the Oasis
│   │   │   ├── tutorialSteps.ts
│   │   │   └── components/      HudFrame, VitalBar, RingGauge, MochiStage, InventoryPanel, ...
│   │   ├── today/
│   │   │   ├── TodayScreen.tsx
│   │   │   └── components/
│   │   ├── tasks/
│   │   │   ├── TasksScreen.tsx
│   │   │   └── components/
│   │   └── progress/
│   │       ├── ProgressScreen.tsx
│   │       └── components/
│   │
│   ├── game/                    SHARED pure logic. No React, no UI, no Supabase.
│   │   ├── stats.ts             PetStats, PetEvent, applyEvent
│   │   ├── mood.ts              getMochiMood
│   │   ├── moodiBrain/
│   │   ├── dataPoints/
│   │   └── __tests__/
│   │
│   └── shared/                  SHARED code used by more than one feature
│       ├── theme/theme.ts       colors, fonts, LAYOUT (app-wide look)
│       ├── tutorial/            SpotlightProvider, SpotlightOverlay (the spotlight engine)
│       ├── components/          UI pieces used by 2+ features
│       └── lib/                 supabase.ts, onboarding storage, other helpers
│
├── STRUCTURE.md                 this file
└── package.json
```

---

## Rules

### 1. Route files are one line
A file in `src/app/` only points at a screen in `features/`. No real code in route files.

```tsx
// src/app/(tabs)/pet.tsx
export { default } from '../../features/pet-oasis/OasisScreen';
```

This keeps `src/app/` a clean table of contents, and lets each feature be moved or renamed without touching routing.

### 2. Each feature owns its folder
You can change anything inside your own `features/<name>/` folder without asking.

### 3. Features never import from each other
`features/tasks/` must not import from `features/pet-oasis/`, and the reverse. If two features need the same thing, move it to `shared/` (UI or helpers) or `game/` (logic). This stops one person's change from silently breaking another person's screen.

| From | Can import from |
|---|---|
| `src/app/` | `features/`, `shared/` |
| `features/<name>/` | its own folder, `shared/`, `game/` |
| `shared/` | `shared/`, `game/` |
| `game/` | `game/` only. Pure TypeScript, no React. |

### 4. Shared files need a heads-up
These files affect everyone. Edits to them cause merge conflicts. Each has ONE owner; ask the owner, or announce the change in the team chat BEFORE opening your PR.

| Shared file | Owner |
|---|---|
| `src/app/_layout.tsx` | ______ |
| `src/app/(tabs)/_layout.tsx` | ______ |
| `src/shared/theme/theme.ts` | ______ |
| `src/game/stats.ts` | ______ |
| `package.json` (new dependencies) | ______ |

### 5. Naming
- Screens: `PascalCase` + `Screen` (`TasksScreen.tsx`)
- Components: `PascalCase` (`VitalBar.tsx`)
- Logic and helpers: `camelCase` (`stats.ts`, `moodiData.ts`)
- Folders: `kebab-case` (`pet-oasis`)
- **Match capitalization exactly in imports.** macOS ignores case, so `moodidata` will work on your Mac and then fail for a teammate or the build server.

### 6. Tests live next to the logic
`src/game/__tests__/stats.test.ts` tests `src/game/stats.ts`. Run `npm test` and `npx tsc --noEmit` before every PR.

---

## Where does my file go?

| I'm making... | Put it in |
|---|---|
| A new screen | `features/<name>/<Name>Screen.tsx` + a one-line route in `src/app/` |
| A component only my screen uses | `features/<name>/components/` |
| A component 2+ screens use | `shared/components/` |
| Colors, fonts, spacing | `shared/theme/theme.ts` (ask the owner) |
| Game rules, stat math, mood logic | `game/` (no React allowed) |
| Supabase, storage, helpers | `shared/lib/` |
| Images | `assets/images/<feature>/` |

---

## Adding a new screen (example: Tasks)

1. Create `src/features/tasks/TasksScreen.tsx` with `export default function TasksScreen() { ... }`
2. Create `src/app/(tabs)/tasks.tsx`:
   ```tsx
   export { default } from '../../features/tasks/TasksScreen';
   ```
3. Ask the owner of `(tabs)/_layout.tsx` to add the tab, if it's a new tab.

---

## Moving files

- **Use `git mv`, not Finder or plain `mv`.** Git then records it as a move, and teammates see a clean diff instead of "deleted + new file".
- **Close the file's editor tabs first.** A stale tab saved after a move writes the old version back.
- **After moving, update every import that pointed at the file**, then run `npx tsc --noEmit`. It lists every broken import.
- `require()` paths for images are relative too. A file that moves one folder deeper needs one more `../`.

---

## Git workflow

1. Branch from `dev`: `git checkout dev && git pull && git checkout -b feature/<name>`
2. Commit small, with messages that say what changed (`add bond chain meter`, not `updates`)
3. Before opening a PR: `npx tsc --noEmit` shows 0 errors, `npm test` passes, the app runs
4. PR into `dev`. Someone else reviews and merges. Nobody pushes straight to `dev` or `main`.
