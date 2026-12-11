# Accessibility

Target: **WCAG 2.2 AA** / Section 508. Accessibility is tested automatically (axe-core in Playwright) and built into the shared components.

## Automated checks

`frontend/e2e/accessibility.spec.ts` runs axe with the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` rule sets against the login page, nine main pages (dashboard, employees, leave, leave request, approvals, documents, benefits, organization chart, onboarding) and dark mode. The build fails on any *serious* or *critical* violation.

Issues found and fixed by these tests during development: focusable SVG inside `aria-hidden` chart containers, list markup in the sidebar, accessible names that did not include visible text, and avatar text contrast in dark mode.

## Built-in patterns

| Requirement | Implementation |
| --- | --- |
| Bypass blocks (2.4.1) | "Skip to main content" link, `<main id="main-content">` |
| Page titled (2.4.2) | `PageHeader` sets `document.title` per page |
| Headings & landmarks | One `h1` per page, `nav[aria-label="Main navigation"]`, `role="search"` on filter bars |
| Focus visible (2.4.7, 2.4.11) | Global 3 px `:focus-visible` outline in the theme |
| Keyboard | All actions are buttons/links; the Kanban board has a "Move to…" menu in addition to drag and drop; org chart nodes expand with buttons; dialogs trap focus (MUI) |
| Labels & errors (3.3.1, 3.3.2) | Every input has a visible label; errors are rendered as helper text linked via `aria-describedby`; server errors map to the same fields; form-level alerts use `role="alert"` |
| Status messages (4.1.3) | Autosave state, working-day calculation and toasts use `role="status"` / live regions |
| Color is not the only cue (1.4.1) | Status chips always show text; unread notifications are labelled "Unread" |
| Contrast (1.4.3, 1.4.11) | Navy/gray palette checked in light and dark mode by axe |
| Charts (1.1.1) | Chart graphics are `aria-hidden`; the same data is in a visually hidden `<table>` with caption |
| Tables | `<caption>`, `scope="col"`, `aria-sort` on sortable headers |
| Reflow (1.4.10) | Responsive layout down to 320 px; mobile E2E verifies no horizontal scrolling |
| Target size (2.5.8) | MUI default 40 px+ targets for icon buttons |
| Reduced motion | Only subtle opacity/width transitions |

## Manual testing checklist

* Navigate every page with the keyboard only (Tab, Shift+Tab, Enter, Space, Esc).
* VoiceOver (macOS: Cmd+F5) on the dashboard, employee form, onboarding wizard and approvals.
* Zoom to 200% and 400%; check reflow.
* Windows High Contrast / forced colors.
