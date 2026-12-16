# Why GhostShift

## Understand
An operations coordinator has an approved spreadsheet and an internal form without bulk import. Copying the same five fields over and over creates a subtle failure: after a redesign, a value can land in the wrong field without an obvious error. Position-only replay is brittle. Asking for permanent access to every website is a poor trade for occasional data entry.

This is a design scenario, not an interview or a claim of measured savings. The target is ordinary, authorized data entry. Payment, authentication, hidden controls, rich widgets, menu navigation, multi-page scripts and automatic submissions are out of scope.

## Plan
- Demonstrate once. Capture the identity of each changed control, coalesce repeat edits, and discard values. Map each step to a CSV header. Export a recipe separately from the input table.
- Rehearse. Evaluate a whole batch against live field constraints without writing. Prefer stable identifiers, recover from a changed ID with a unique label, and stop on ambiguous or contradictory matches. Review actual destinations and proposed values.
- Act deliberately. Run 100 synthetic rows on a local practice form. When attached to Chrome, keep the CSV in the extension window, pin to the original document and fill only one explicitly approved row. Never click submit. Let users pause, inspect and export a value-free run report.
- Verify with pure unit tests, browser-level tests and a real unpacked-extension fixture. Test changed labels, duplicate fields, invalid rows, a replaced document, and a simulated interruption. Publish the same reviewed files as a static demo and release. Automate checks in CI.

## Acceptance
A first-time visitor can see a successful run without a login. A second run can use their own field order and table. A broken mapping explains why it cannot proceed. A recorded example value does not appear in a downloaded workflow. Closing the tool discards the table. Users can reproduce the demo offline.
