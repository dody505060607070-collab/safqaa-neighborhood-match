# Presentation rules
- Admin navigation comes from one SECTIONS config: the sidebar/mobile bar list sections and each page shows its sibling pages as tabs, keeping the dashboard to a few entries.
- Translate component-owned copy and children without executing React components; preserve explicit option values and user-authored content.
- Use shared card styling and decorative architecture imagery for admin/office views; label decorative office images so they cannot be mistaken for listings.
- Buttons get the flow hover (circle fill, tighter corners, sliding arrow) from `Btn`/`LinkBtn` via `.flow-btn` CSS, so every button matches without per-screen markup; standalone `FlowButton` lives in components/ui.
- `MobileFrame` paints a per-section night photo backdrop (`backdropFor`, opt out with `backdrop={false}`) and `Logo` always renders the single transparent HD original, so screens never pick logo files or backgrounds themselves.
