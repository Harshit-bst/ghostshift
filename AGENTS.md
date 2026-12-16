# GhostShift contributor guide

Build for people doing repeated data entry on forms they own or have permission to fill. There are two boundaries. The standalone practice form can run a whole synthetic batch. A connected page receives one reviewed row per explicit confirmation, never a click or a submission.

- app/ ships verbatim as a static site and unpacked MV3 extension. Use plain JS, HTML, SVG and CSS. No build step or runtime dependencies. Keep assets local and compatible with extension CSP.
- page.js runs both on the practice form and in Chrome's isolated world. Preserve field exclusions, scope and fail-closed matching. Do not record keystrokes, input values, cookies, page HTML or URLs in recipes. Treat CSV, workflow files and page text as untrusted data.
- core.js contains pure parsing and workflow rules. main.js owns the editor, run state and review boundary. Keep standalone and attached behavior explicit.
- Test with npm test, then npm run test:browser after npm ci and npx playwright install chromium. Use only local fixtures and synthetic records. Add coverage when changing guards or matching. Check keyboard focus, narrow widths and failure recovery.
- Update docs for changed behavior. Run npm run package, inspect the ZIP, and never ship private data or evidence files in app/. Tag releases as vX.Y.Z.
