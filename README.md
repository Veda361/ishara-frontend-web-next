# ISHAARA — Campus Commute Web Frontend

> **Your Campus Commute, Simplified** — Production-oriented Next.js App Router, TypeScript, and React foundation for the ISHAARA campus transit platform.

## Overview

This repository implements the ISHAARA web frontend foundation, shared authentication & onboarding flow, and Driver-first entry architecture translated from the ISHAARA Figma design (`ummTZojuL2lxBpBKMGX1KU`):

1. **Welcome Landing Page (`/`)** — Responsive desktop and mobile welcome experience featuring ISHAARA branding and campus shuttle illustration (`17:2`).
2. **Account Selection (`/auth/select-account`)** — Multi-role Google-linked account picker (`29:121`) supporting `DRIVER_CONDUCTOR` and `PASSENGER` profiles, dynamic role-based CTA labels, and empty/loading/error states.
3. **Shared Authentication Pipeline:**
   - **Welcome Back / Login (`/login`, Figma `17:8`)** — Continue with Google (explicit mock adapter) or Continue with Phone (`+91` mobile input + validation).
   - **OTP Verification (`/verify-otp`, Figma `17:12`)** — Managed 6-digit `OtpInput` with auto-advance, backspace, arrow navigation, paste support, resend countdown (`24s`), and deterministic mock QA handling (`000000` rejects).
   - **Profile Setup (`/setup-profile`, Figma `17:17`)** — Step 4 of 4 profile form with reusable `RoleSelector` (`Student / Passenger` vs `Driver / Conductor`), verified phone lock, and role-dependent validation (Drivers are never forced to provide Student IDs).
4. **Role-Guarded Destinations:**
   - **Driver Onboarding Entry (`/driver/onboarding`)** & **Driver Dashboard (`/driver/dashboard`, `/driver`)** — Guarded by `useAuthGuard` requiring completed profile + `DRIVER_CONDUCTOR` role.
   - **Passenger Dashboard (`/passenger/dashboard`, `/passenger`)** — Guarded by `useAuthGuard` requiring completed profile + `PASSENGER` role.

See [`docs/USER_FLOWS.md`](docs/USER_FLOWS.md) for the complete Figma analysis, passenger and driver journey flowcharts, role selection logic, and future roadmap.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components by default)
- **Language:** TypeScript (strict mode + `noUncheckedIndexedAccess` + `noImplicitOverride`)
- **UI & Styling:** CSS Modules + centralized design tokens (`src/styles/tokens.css`)
- **Icons:** `lucide-react`
- **Imagery:** `next/image` with local Figma-extracted assets under `public/images/`

---

## Getting Started

### Prerequisites

- Node.js 20+ (verified with `v24.13.0`)
- npm 10+ (verified with `11.6.2`)

### Installation & Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` in your browser.

### Quality Checks

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Project Structure

```text
src/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                         # Welcome screen (/)
│   │   └── auth/select-account/page.tsx     # Account Selection (/auth/select-account)
│   ├── (auth)/
│   │   ├── login/page.tsx                   # Welcome Back / Login (/login)
│   │   ├── verify-otp/page.tsx              # OTP Verification (/verify-otp)
│   │   └── setup-profile/page.tsx           # Profile Setup (/setup-profile)
│   ├── (driver)/driver/
│   │   ├── page.tsx                         # Role-guarded Driver portal (/driver)
│   │   ├── onboarding/page.tsx              # Driver Onboarding entry (/driver/onboarding)
│   │   └── dashboard/page.tsx               # Driver Dashboard placeholder (/driver/dashboard)
│   ├── (passenger)/passenger/
│   │   ├── page.tsx                         # Role-guarded Passenger portal (/passenger)
│   │   └── dashboard/page.tsx               # Passenger Dashboard placeholder (/passenger/dashboard)
│   ├── layout.tsx
│   ├── globals.css
│   └── not-found.tsx
├── components/
│   ├── common/                              # AppProviders, BrandLogo, PageContainer, PrimaryButton, SecondaryButton, RolePortalPlaceholder
│   ├── ui/                                  # FormField, StepIndicator, LoadingState, ErrorMessage
│   ├── welcome/                             # WelcomeHeader, WelcomeHero
│   └── auth/                                # AuthLayout, AuthHeader, AuthRouteGate, OtpInput, RoleSelector, ProfileFieldCard, AccountSelection, AccountList, AccountCard, RoleBadge
├── features/
│   ├── auth/                                # Shared LoginView, VerifyOtpView, SetupProfileView, hooks, schemas, mockAuthAdapter
│   ├── authentication/                      # Mock linked account data & account selection routing helpers
│   ├── driver/                              # DriverOnboardingEntry & DriverDashboardView
│   └── passenger/                           # PassengerDashboardView
├── config/                                  # Centralized APP_ROUTES and APP_CONFIG
├── styles/                                  # tokens.css design system variables
├── types/                                   # Shared TypeScript interfaces
└── lib/                                     # Constants and utilities
```

---

## Integration Boundaries & Mock Mode

- No real Google OAuth, SMS OTP delivery, or database persistence is active yet.
- `src/features/auth/services/authService.ts` exposes a provider-agnostic `AuthService` interface backed by `mockAuthAdapter`. Swapping to production API endpoints does not require rewriting any UI screen.
- Client-side session progress is held in `AuthSessionProvider` (`sessionStorage`) and enforced by `useAuthGuard` so manual URL navigation cannot bypass OTP verification, profile completion, or role checks.
