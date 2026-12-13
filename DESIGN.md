# DESIGN.md — One Quick Check

## Three Deliberate Visual Worlds

### Act I — Innocent Modern Security Gate
- **Surface:** `#F8FAFC` page canvas, `#FFFFFF` widget card, `#CBD5E1` 1px crisp border, subtle realistic elevation (`0 2px 8px rgba(15, 23, 42, 0.06)`).
- **Text:** `#0F172A` primary ink, `#475569` secondary ink (contrast >= 4.5:1).
- **Accent:** `#2563EB` focus/active security blue, `#16A34A` verified green, `#DC2626` bot rejection red.
- **Typography:** `IBM Plex Sans` for neutral UI copy; `IBM Plex Mono` strictly for telemetry measurements and IDs.
- **Rules:** Instant paint, zero kicker/eyebrow labels above headings, zero decorative clutter.

### Act II — Department of Cursor Affairs (Federal Bureaucracy Console)
- **Surface:** `#0B1120` deep slate navy base, `#111827` primary dossier panel, `#1E293B` elevated evidence surface, `1px solid #263348` structural borders (declare elevation once—border without conflicting heavy shadow).
- **Text:** `#F1F5F9` primary ink, `#B6C3D6` hue-tinted slate secondary ink (contrast >= 7:1 on `#111827`), `#94A3B8` data captions.
- **Accents:**
  - `#D4A54A` Federal Brass / Seal Gold (official crests, case numbers, Bartholomew honor badge)
  - `#38BDF8` Telemetry Cyan (live cursor path replay, active executing step)
  - `#34D399` Verified Emerald (completed primitives, valid checks)
  - `#F59E0B` Active Processing Amber (in-flight durable step / notary retry)
  - `#EF4444` Compliance Red (advisory-only rubber stamp, fax fail-fast, self-confessed robot cancel)
- **Typography:**
  - Display / Official Agency Headings: `Instrument Serif` (solemn institutional authority)
  - Body / Controls: `IBM Plex Sans` (`tabular-nums` for counters and timers)
  - Forensics / Telemetry / Case IDs: `IBM Plex Mono`
- **Radii & Spacing:** `12px` cards, `9999px` status pills, strict WCAG 2.2 AA contrast, visible `#38BDF8` 2px focus rings (`outline-offset: 2px`), zero one-sided accent bars, zero gradient text, zero nested cards, zero kicker labels above headings, crisp `lucide-react` icons only.

### Act III — Procedural 3D "Ultra-HD" Vault → 1997 GeoCities Shrine
- **Transition Vault (3s):** Lightweight procedural Three.js metallic geometric vault + rotating chrome checkbox on `#050810`, rim-lit in `#38BDF8` and `#D4A54A`, with automatic CSS 3D fallback when WebGL is unavailable.
- **1997 GeoCities Reveal (Pinned Brief Aesthetic):** Deep `#000033` tiled starfield, `#FFFF00` / `#00FFFF` / `#00FF00` classic web-safe accents on dark `#000022` high-contrast bordered tables (`border: 2px ridge #C0C0C0`), green-on-black `#00FF41` LED visitor counter (`tabular-nums`), classic Windows 95 beveled `#C0C0C0` button (`#000000` ink, contrast > 11:1), plus a clean readable collapsible Judge's 12-Primitive Proof Receipt and printable Notarized Human Certificate.
