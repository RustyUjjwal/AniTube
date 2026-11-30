# AniTube Scrobbler — Design System Master Specification

Generated using `ui-ux-pro-max-skill` methodology tailored for a **Cinema Video Streaming × Browser Extension Developer Workbench**.

## 1. Visual Direction & Pattern
- **Archetype:** Precision Developer Console with native light and dark modes (theme borrowed from AniManga Exporter).
- **Layout Pattern:** Fixed 256px desktop sidebar navigation (collapsible drawer on mobile) + sticky single-row contextual header (breadcrumb, theme toggle, 1 primary CTA) + responsive content viewport (`max-w-[1360px]`) + global footer.
- **Elevation Model:** Single-elevation flat surfaces with hairline borders (`border-app-border`) and hairline internal dividers (`divide-app-border`). The header and footer use `border-app-border-strong`. Never nest bordered cards inside cards.

## 2. Color System (design tokens)
All colours come from CSS variables in `src/index.css`; components use only the `app-*` utilities (`bg-app-surface`, `text-app-text-muted`, ...). The `dark` class on `<html>` is toggled by `useTheme()` and the choice is stored in `chrome.storage.local` (`anitube_theme`), so the dashboard and popup stay in sync. Never hardcode hex, `slate-*` or `white/*` colours.

| Token | Light (PaperColor Light) | Dark (GitHub Dark) |
| --- | --- | --- |
| `app-bg` | `#eeeeee` | `#0d1117` |
| `app-surface` / `app-surface-hover` | `#ffffff` / `#f5f5f5` | `#161b22` / `#21262d` |
| `app-border` / `app-border-strong` | `#d0d0d0` / `#b0b0b0` | `#30363d` / `#8b949e` |
| `app-heading` / `app-text` | `#111111` / `#444444` | `#f0f6fc` / `#c9d1d9` |
| `app-text-muted` / `app-text-faint` | `#666666` / `#a0a0a0` | `#8b949e` / `#6e7681` |
| `app-accent` / `app-accent-hover` | `#005f87` / `#004d73` | `#58a6ff` / `#388bfd` |
| `app-on-accent` (text on accent fills) | `#ffffff` | `#0d1117` |
| `app-success` / `app-warning` / `app-error` | `#177232` / `#8a5d00` / `#d7005f` | `#3fb950` / `#d29922` / `#f85149` |

Deviations from the AniManga Exporter palette, made for WCAG AA: light `text-muted` is darkened from `#878787` (3.1:1) to `#666666` (4.9:1); `success`, `warning` and `on-accent` are additions (white text on the dark accent would be 2.5:1). `text-faint` is for decorative text only. Status colours are always paired with explicit text or an icon.

## 3. Typography Pairing (2+1 Rule)
- **Display & Section Headings:** `Bricolage Grotesque` (600, 700) with `text-wrap: balance`
- **UI Body & Interactive Controls:** `Plus Jakarta Sans` (400, 500, 600, 700), 14–15px base, optical tracking on dark surfaces
- **Data, Timecodes, Channel IDs & Code:** `JetBrains Mono` (400, 500, 600) with mandatory `font-variant-numeric: tabular-nums`

## 4. Accessibility & Interaction Standards (Priority 1–3)
- **WCAG AA Contrast:** Body, muted, accent and status text meet 4.5:1 on `app-bg`, `app-surface` and `app-surface-hover` in both themes.
- **Focus Visibility:** Global a 2px `outline` in `var(--theme-accent)` with 2px offset.
- **Touch Targets:** Minimum `40px` desktop / `44px` mobile hit areas with `>= 8px` spacing between controls.
- **Motion Budget:** Compositor-only (`transform`, `opacity`) transitions via `motion/react` settling in `160–220ms` (`cubic-bezier(0.16, 1, 0.3, 1)`), with full `prefers-reduced-motion` compliance.
- **Iconography:** Cohesive Lucide SVG set exclusively; zero raw emoji UI icons.
