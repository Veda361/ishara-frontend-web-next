# ISHAARA — Complete User Journeys & Architecture Analysis

> **Source of truth:** Figma file `ummTZojuL2lxBpBKMGX1KU` (*Page 1*, node `0:1`).
> Analysis verified directly via Figma Plugin API inspection of all **56 screen/frame nodes**, **141 canvas connector lines**, **3 canvas annotations**, and **prototype metadata** (`flowStartingPoints: []`, `nodesWithReactions: []`).

---

## 1. Executive Summary of Figma Findings

1. **Connector-Driven Flow (No Prototype Noodles):** The Figma file contains no native Figma Prototype `reactions` or `flowStartingPoints`. Instead, all navigation transitions are explicitly drawn on the canvas using color-coded connector lines:
   - **Red connectors** (`Line 14`–`Line 93`, `Line 96`): Entry + Passenger journey.
   - **Green connector** (`Line 76`–`Line 77`): Passenger scroll-down reveal (`"on user scroll down"`) to the Safety Panel.
   - **Purple/Magenta connectors** (`Line 94`–`Line 95`, `Line 97`–`Line 155`): Driver / Conductor journey.
2. **Entry & Role Branching Difference vs. Initial Hypothesis:**
   - The Figma canvas links **Welcome (`17:2`)** directly to **Account Selection (`29:121`)** via `Line 96` (`29:125`). Screen `29:121` assumes an active Google session with one or more linked ISHAARA accounts and offers a secondary **"Use a different Google account"** action.
   - From **Account Selection (`29:121`)**, the canvas branches into two distinct authentication & onboarding paths:
     - **Passenger branch** → `17:8` (*Welcome Back_ Campus Commute Login 1*)
     - **Driver / Conductor branch** → `29:120` (*ISHAARA Driver Login Screen 1*)
   - Additionally, Passenger onboarding step 4 (`17:17`, *Set Up Your Ride Profile 1*) includes a role selector (`Student / Passenger` vs `Driver / Conductor`) for first-time profile setup.
3. **Current Web Milestone Scope vs. Full Roadmap:**
   - **Current Milestone (Foundation + First Two Screens):** `/` (Welcome) → `/auth/select-account` (Account Selection with typed mock linked accounts) → role-routed dashboard placeholders (`/passenger` and `/driver`).
   - Full authentication (Google OAuth, phone OTP, driver verification, ride finder, trip management) is deferred to subsequent milestones and documented in the roadmap below.

---

## 2. Passenger Journey Diagram

```mermaid
flowchart TD
    W["17:2 Welcome Screen<br/>Get Started →"] --> AS["29:121 Account Selection<br/>Linked Google Accounts"]
    AS -- "Passenger selected (Red)" --> PL["17:8 Welcome Back Login<br/>Google or Phone"]
    PL --> OTP["17:12 OTP Verification<br/>6-digit code + resend timer"]
    OTP --> PROF_SETUP["17:17 Set Up Your Ride Profile<br/>Step 4 of 4: Name, Phone, Role, Campus, ID"]
    PROF_SETUP --> RF["18:22 Campus Commute Ride Finder<br/>Live map, quick chips, available rides"]

    RF <--> RS_UI["18:26 Modern Ride Search UI"]
    RS_UI --> PASTEL["18:34 Pastel Campus Ride Search"]
    RS_UI -- "Search submitted" --> FINDING["22:111 Finding Available Rides<br/>(Loading state)"]
    RS_UI -- "No matches" --> NO_RIDES["22:119 No Rides Available<br/>Try Again (Empty/Error state)"]

    FINDING --> RESULTS["18:30 Modern Ride Search Results"]
    RESULTS --> CARD["18:37 SRGI Shuttle Ride Card"]
    CARD --> ROUTE["18:39 Route & Stops Interface"]
    ROUTE --> REQ["18:48 Requesting Your Shuttle Ride<br/>(Pending state)"]

    REQ -- "Accepted" --> CONF["18:52 Ride Request Confirmed<br/>(Success state)"]
    REQ -- "Declined / Timeout" --> FAIL["18:55 Ride Request Failed<br/>(Failure state)"]

    CONF --> MY_RIDES["20:63 My Rides Payment Dashboard"]

    MY_RIDES --> FARE["20:66 Modern Fare Details"]
    FARE --> PAY_METHOD["20:70 Payment Method Selection"]
    PAY_METHOD --> PAY_OK["20:74 Successful Shuttle Payment"]
    PAY_OK --> MY_RIDES

    MY_RIDES --> REVIEW["21:80 Ride Review for Driver"]
    MY_RIDES -- "on user scroll down (Green)" --> SAFETY["22:98 My Rides Safety Panel"]
    SAFETY --> SOS_ACT["22:101 SOS Active: Live Tracking"]
    SOS_ACT --> SOS_RES["22:105 SOS Resolved"]

    MY_RIDES --> PROFILE["21:84 Transit Profile Screen"]
    PROFILE <--> RF
    RF --> NOTIF["21:88 Transit Notifications"]
    PROFILE --> NOTIF
    PROFILE --> HISTORY["21:93 Ride History"]
```

---

## 3. Driver / Conductor Journey Diagram

```mermaid
flowchart TD
    AS["29:121 Account Selection<br/>Linked Google Accounts"] -- "Driver / Conductor selected (Purple)" --> DL["29:120 Driver & Conductor Login<br/>Google or Mobile (+91) / Email"]
    DL --> D_BASIC["29:132 Driver Onboarding: Basic Details"]
    D_BASIC --> D_EXTRA["29:136 Driver Onboarding: Additional Details"]
    D_EXTRA --> D_REV["29:140 Driver Details Review"]
    D_REV --> D_LOAD["29:127 Driver App Loading<br/>Restoring session & setup progress"]
    D_LOAD --> D_SUB["29:145 Application Successfully Submitted"]
    D_SUB --> D_UNDER["29:147 Application Under Review<br/>1-2 working days + Timeline"]

    D_SUB -. "This section for agency driver" .-> AGENCY["29:154 Join Your Bus Agency<br/>Step 5 of 5: Search & Select Agency"]
    D_UNDER -. "This section for agency driver" .-> AGENCY

    AGENCY --> AG_PEND["29:158 Agency Membership Pending<br/>in 2-3 working days"]
    AG_PEND --> READY["29:162 Driver Readiness: Ready to Drive"]

    READY --> VOICE["31:19 Voice-Powered Trip Creation"]
    VOICE -- "SOS triggered" --> D_SOS["31:15 Driver SOS Emergency Assistance"]
    VOICE --> NAV1["29:172 Trip Ready: Route Navigation 1"]
    NAV1 --> NAV2["29:177 Trip Ready: Route Navigation 2"]
    NAV2 --> D_DASH["30:4 Passenger Requests Driver Dashboard"]
    D_DASH --> REQ_DET["30:6 Ride Request Details"]

    VOICE --> D_PROF["31:21 Driver Profile Dashboard"]
    D_DASH --> D_PROF
    D_PROF --> D_NOTIF["31:27 Driver App Notifications"]
    D_PROF --> D_HIST["31:29 Driver Ride History"]
    D_PROF --> D_EARN["33:34 Driver Earnings Dashboard"]
```

---

## 4. Authentication Decision Flow & Role Selection Logic

```mermaid
flowchart TD
    START(["User visits / (17:2)"]) --> CTA["Click 'Get Started →'"]
    CTA --> SELECT["/auth/select-account (29:121)"]

    SELECT --> HAS_ACCTS{"Linked accounts<br/>loaded?"}
    HAS_ACCTS -- "Loading" --> STATE_LOAD["Show skeleton loading state"]
    HAS_ACCTS -- "Error" --> STATE_ERR["Show recoverable error + retry"]
    HAS_ACCTS -- "0 accounts" --> STATE_EMPTY["Show empty state + Google OAuth placeholder"]
    HAS_ACCTS -- ">= 1 account" --> RADIO["Single-select radio list<br/>Exactly 1 account active"]

    RADIO --> DIFF["Secondary action:<br/>'Use a different Google account'<br/>(OAuth integration boundary)"]
    RADIO --> ROLE_CHECK{"Selected account role"}

    ROLE_CHECK -- "DRIVER_CONDUCTOR" --> BTN_D["CTA: 'Continue as Driver →'"]
    ROLE_CHECK -- "PASSENGER" --> BTN_P["CTA: 'Continue as Passenger →'"]

    BTN_D --> DEST_D["Current milestone: /driver<br/>(Future: /driver/login or /driver/onboarding if unverified)"]
    BTN_P --> DEST_P["Current milestone: /passenger<br/>(Future: /auth/login or /passenger if session active)"]
```

### Role Selection Rules (Observed in Figma `29:121`)

- **Multiple Linked Accounts per Google Identity:** A single Google identity (same name, phone, and email) can hold both a `DRIVER_CONDUCTOR` profile and a `PASSENGER` profile, distinguished visually by role badge, role icon, avatar context, and radio indicator.
- **Single Active Selection:** Radio-group semantics (`role="radiogroup"`) enforce that at most one account is selected before continuing.
- **Dynamic Primary CTA:**
  - When a `DRIVER_CONDUCTOR` account is selected → `"Continue as Driver"`
  - When a `PASSENGER` account is selected → `"Continue as Passenger"`
  - When no account is selected (e.g., empty list) → Continue button is disabled with accessible guidance.
- **Contextual Help Panel:** *"Using the wrong account? If you don't see the driver account or want to use a different Google account, you can sign out and try again."*
- **Auth Boundary (Current Milestone):** Real Google OAuth and phone OTP are intentionally **not** wired yet. Clicking *"Use a different Google account"* opens/displays an explicit integration placeholder explaining the future OAuth boundary.

---

## 5. Screen-to-Screen Connections & States Matrix

| Journey | State Type | Figma Node | Screen Name | Purpose / Condition |
| :--- | :--- | :--- | :--- | :--- |
| Entry | Landing | `17:2` | Ishaara Campus Commute Welcome Screen 1 | Brand introduction and primary CTA (`Get Started →`) |
| Shared | Selection | `29:121` | ISHAARA Account Selection Screen 1 | Choose between Google-linked Passenger & Driver accounts |
| Passenger | Auth | `17:8` | Welcome Back_ Campus Commute Login 1 | Continue with Google or Phone |
| Passenger | Verification | `17:12` | Modern OTP Verification Screen 1 | 6-digit OTP verification with countdown resend |
| Passenger | Onboarding | `17:17` | Set Up Your Ride Profile 1 | Step 4 of 4 profile & role confirmation |
| Passenger | Loading | `22:111` | Finding Available Rides 1 | Searching active shuttles/autos |
| Passenger | Empty / Error | `22:119` | No Rides Available_ Try Again 1 | No rides matched query; retry prompt |
| Passenger | Pending | `18:48` | Requesting Your Shuttle Ride 1 | Waiting for driver/system confirmation |
| Passenger | Success | `18:52`, `20:74` | Ride Request Confirmed 1 / Payment Confirmation | Confirmed seat & completed fare payment |
| Passenger | Error / Failure | `18:55` | Ride Request Failed Screen 1 | Booking failed or timed out |
| Passenger | Emergency | `22:98`, `22:101`, `22:105` | Safety Panel / SOS Active / SOS Resolved | Live emergency tracking & resolution |
| Driver | Auth | `29:120` | ISHAARA Driver Login Screen 1 | Google OAuth or Mobile (`+91`) / Email tabs |
| Driver | Loading | `29:127` | ISHAARA Driver App Loading Screen 1 | Multi-step session & profile hydration checklist |
| Driver | Onboarding | `29:132`, `29:136`, `29:140` | Basic Details / Details / Review | Document & vehicle onboarding steps |
| Driver | Submitted / Pending | `29:145`, `29:147` | Application Submitted / Under Review | 1–2 working day document verification timeline |
| Driver | Conditional Pending | `29:154`, `29:158` | Join Your Bus Agency / Membership Pending | Only for agency drivers; 2–3 working day approval |
| Driver | Ready | `29:162` | Driver Readiness: Ready to Drive | Approved state enabling trip creation & dispatch |
| Driver | Emergency | `31:15` | Driver SOS Emergency Assistance | Emergency escalation from active trip creation |

---

## 6. Shared vs. Role-Specific Components

### Shared Across Both Roles
- **Design Tokens & Theme:** Primary indigo/blue (`#1A4BFF` / `#2838F5`), purple accent gradient, dark navy ink (`#0B122B`), slate muted ink (`#5A6482`), cool ice-blue page canvas (`#F4F7FC`–`#EEF3FB`), crisp white elevated cards.
- **Brand Identity:**
  - `BrandLogo` (supports both the 3D ribbon wordmark from `17:2` / `18:22` and the map-pin shuttle emblem from `29:121` / `29:120` / `29:127`).
- **Core UI Primitives:** `PageContainer`, `PrimaryButton` / `SecondaryButton`, `RoleBadge`, `StatusBanner` (info/warning/error/empty), `Avatar`, `RadioCard`.
- **Future Shared Modules:** Notification feed (`21:88` & `31:27`), Ride History list (`21:93` & `31:29`), Profile settings (`21:84` & `31:21`), SOS Emergency workflow (`22:101` & `31:15`), Secure/Privacy assurance callouts (`29:120` & `29:127`).

### Role-Specific Modules
- **Passenger-Specific:**
  - Ride Finder & live campus map (`18:22`, `18:26`), quick destination chips, shuttle route & stop timeline (`18:39`), fare breakdown (`20:66`), payment method selector (`20:70`), driver review (`21:80`).
- **Driver / Conductor-Specific:**
  - Multi-step KYC & license verification (`29:132`–`29:147`), Bus Agency directory & membership status (`29:154`–`29:158`), Voice-powered trip creation (`31:19`), Route navigation (`29:172`–`29:177`), Incoming passenger request queue (`30:4`–`30:6`), Earnings ledger (`33:34`).

---

## 7. Figma Asset Extraction Notes

In the Figma document (`ummTZojuL2lxBpBKMGX1KU`), each screen node (`17:2`, `29:121`, `29:120`, etc.) is stored as a single flattened `RECTANGLE` with an `IMAGE` fill rather than separated vector layers. To preserve the original ISHAARA artwork without using a full mobile screenshot as a page background or substituting random stock photography:
- High-resolution crops of the **campus bus + skyline illustration** and **brand artwork** were extracted from the `17:2` (`1349×2918`) and `29:121` (`1349×2024`) Figma PNG renders and stored locally in `public/images/`.
- The brand marks (`BrandLogo`) pair clean scalable vector geometry matching the Figma proportions with the extracted local raster assets, and all temporary Figma CDN URLs have been removed.
- Separate layered vector exports (e.g., isolated transparent bus PNG/SVG without sky backdrop, individual campus buildings) are not present in the source Figma file and are documented as a design-handoff follow-up if isolated vector layers are needed later.

---

## 8. Future Implementation Roadmap

1. **Phase 1 (Current):** Web foundation, centralized design tokens, Welcome (`/`), Account Selection (`/auth/select-account`) with mock linked accounts, and `/passenger` & `/driver` route placeholders.
2. **Phase 2 — Authentication & Session Boundary:** Google OAuth integration, Phone + OTP verification (`17:12`), Driver Login (`29:120`), session restoration screen (`29:127`), and role-guarded route middleware.
3. **Phase 3 — Onboarding & Verification:** Passenger profile setup (`17:17`) and Driver 4-step document onboarding + agency membership (`29:132`–`29:162`).
4. **Phase 4 — Passenger Core Commute:** Ride Finder (`18:22`), search/empty/loading states (`18:26`, `22:111`, `22:119`), route stops (`18:39`), booking request & confirmation (`18:48`–`18:55`), fare/payment (`20:63`–`20:74`).
5. **Phase 5 — Driver Operations & Safety:** Voice-powered trip creation (`31:19`), route navigation (`29:172`–`29:177`), passenger request dispatch (`30:4`–`30:6`), earnings (`33:34`), and shared SOS emergency module (`22:101`, `31:15`).

