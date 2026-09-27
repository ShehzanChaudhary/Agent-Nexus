# AgentHub — Frontend

A redesigned AgentHub console: React 18 + TypeScript + Tailwind, with a dark,
3D-styled interface (perspective tilt cards, glass panels, spring motion)
replacing the flat admin-panel look, plus real auth pages.

## Getting started

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. On first run there's no backend configured, so
`/auth/signup` and `/auth/login` use a local fallback store (`localStorage`)
so you can create an account and explore immediately.

To point at your real backend, create `frontend/.env`:

```
VITE_API_URL=https://your-api.example.com
```

The app will then call:
- `POST {VITE_API_URL}/auth/signup` — `{ name, email, password }` → `{ user, token }`
- `POST {VITE_API_URL}/auth/login` — `{ email, password }` → `{ user, token }`
- `GET {VITE_API_URL}/auth/me` — `Authorization: Bearer <token>` → `user`

## Routes

| Path          | Page                                             |
|---------------|---------------------------------------------------|
| `/auth/login` | Sign in                                            |
| `/auth/signup`| Create account                                     |
| `/`           | Agent Chat (protected)                             |
| `/skills`     | Skills registry with Add Skill modal (protected)   |
| `/tools`      | MCP Tool Registry with Register Server modal (protected) |
| `/agents`     | Connected agents with Connect Agent modal (protected) |
| `/auth/me`    | Current account / session details (protected)      |

All protected routes redirect to `/auth/login` when there's no active session.

## Structure

```
src/
  components/
    layout/     Sidebar, AppLayout, AuthShell, ProtectedRoute
    ui/         Button, Toggle, Badge, StatusDot, Modal, TiltCard
    modals/     AddSkillModal, RegisterServerModal, ConnectAgentModal
  pages/
    ChatPage.tsx, SkillsPage.tsx, ToolRegistryPage.tsx, AgentsPage.tsx
    auth/       LoginPage.tsx, SignupPage.tsx, MePage.tsx
  store/        authStore.ts (zustand)
  lib/          api.ts, utils.ts
```

## Design notes

- Palette: near-black `base` scale (`#0a0a0c` → `#26262d`) with a single
  Electric Blue accent (`signal-500`). No purple, no neon glow.
- Type: Outfit for display and body text, JetBrains Mono for data/endpoints.
- The "3D" feel comes from `TiltCard` (cursor-tracked perspective rotation
  via Framer Motion motion values — no re-renders on mouse move), glass
  panels with inner-edge highlights, and a perspective grid on the auth
  screens.
- All interactive elements have loading, empty, and error states (see the
  Skills empty state and the auth form error banners).
