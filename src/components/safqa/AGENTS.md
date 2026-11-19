# Presentation rules
- Admin navigation comes from one SECTIONS config: the sidebar/mobile bar list sections and each page shows its sibling pages as tabs, keeping the dashboard to a few entries.
- Translate component-owned copy and children without executing React components; preserve explicit option values and user-authored content.
- Use shared card styling and decorative architecture imagery for admin/office views; label decorative office images so they cannot be mistaken for listings.
- Buttons get the flow hover (circle fill, tighter corners, sliding arrow) from `Btn`/`LinkBtn` via `.flow-btn` CSS, so every button matches without per-screen markup; standalone `FlowButton` lives in components/ui.
- `MobileFrame` paints the single app background photo from `backdropFor` (welcome reuses it; opt out with `backdrop={false}`) and `Logo` always renders the single transparent HD original, so screens never pick logo files or backgrounds themselves.
- Bottom tabs swipe with the finger via `useTabSwipe` (`screen-motion.ts`: transform/opacity only, one rAF write, pan-y touch-action); screens enter from the side of the previous tab via `data-enter` on `MobileFrame`, and entrance animations use backwards fill so drag transforms can override them. App glass comes from `.safqa-app` CSS tokens (blur only on top-level surfaces/bars).
