# Post-Planning Analysis: Homepage Layout Upgrade

## Questions Asked
- "Make the diff panel collapsible and collapsed by default" (User provided this request as feedback on the implementation plan).

## User Decisions
- The diff panel on the right side must be collapsible.
- The default state of the diff panel when loading the homepage must be closed/collapsed.
- Provide a toggle control in the UI so the user can easily open it.

## Assumptions Made
- The diff panel should automatically collect and aggregate file changes across all tool calls in the active chat session (e.g. `replace_file_content`, `multi_replace_file_content`, `write_to_file`).
- When the diff panel is opened, it should render high-fidelity, color-coded lines indicating line additions (green) and deletions (red).
- When the diff panel is closed/collapsed, the layout will hide the panel and stretch the chat feed area to use the remaining space.

## Permissions
- Modifying `c:\Web\parallax-desktop\web\src\app\page.tsx`.
- Adding css variable declarations matching the branded dark layout.

## Out of Scope
- Modifying backend server logic or endpoints (only client-side adjustments are required).
- Changing styling or behavior of other pages (e.g., `/codex-page` should remain untouched).

## Execution Roadmap
1. Parse unified git diff patches and write-file outputs dynamically inside `page.tsx`.
2. Add state hooks for `diffPanelOpen` and `expandedFolders` (for sidebar path toggles).
3. Inject Codex custom theme style overrides into the page styling.
4. Replace the old sidebar, header, chat container, and page wrapper with the updated three-column layout.
5. Implement the collapsible right-side diff panel.
6. Verify typescript compilation and run manual browser validation.

## Approval Timestamp
- **Date/Time**: May 20, 2026, 21:46:31 UTC (Local: 2026-05-20T21:46:31+02:00)
