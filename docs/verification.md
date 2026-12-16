# Verification log · 16 December 2026

## Automated evidence
- 21 node:test cases exercise CSV quoting, malformed rows, limits, field identity, recipe allowlisting and synthetic data.
- 7 Playwright cases exercise offline replay of 100 rows and report download, trusted recording and JSON round-trip, input rejection, stopping, a 375 px viewport, the redesign lab, and an unpacked MV3 extension with a local target.
- Headless Chromium cannot reproduce a physical toolbar click. The extension test creates a disposable copy with a loopback host grant and opens the window against the fixture tab. It checks the original permission list first. The released manifest has no host permission. The test requires the correct first row, an unchanged title (no submit), explicit confirmation, and refusal after element replacement and navigation.
- The report protects the row contents by leaving them out. The workflow test checks the actual saved JSON for a sentinel value. CSV markup is rendered as text. The package lists and checks its members against an allowlist.

## What broke during development

| Observation | Diagnosis | Correction |
| --- | --- | --- |
| All 100 names and emails failed review | Assigning an empty pattern to a detached control creates a real empty-string rule | Copy only present constraints |
| Dropdown demonstration missed its second step | A synthetic selection event is intentionally ignored | Keep the trusted-event rule. Test using the keyboard |
| An unchanged approved row stayed empty in the extension | Chrome serializes object properties in a different order | Compare properties individually, preserving meaningful option order |
| A reviewed element could be recreated with identical visible attributes | A label alone cannot identify the same live node | Check an isolated, per-element token immediately before assignment |

## Manual release checklist
1. Extract the ZIP, open index.html locally, rehearse a changed ID, run the sample, and inspect the report. Try keyboard navigation and a narrow viewport.
2. Load the extension on a permitted Chrome profile. Confirm the toolbar opens the correct page, try the hosted lab, then reload the target and verify a fresh attachment is needed.
3. Inspect the ZIP member list and SHA256SUMS. Verify the public studio and the lab load.

## Limits
The suite does not certify every third-party form or browser. The destination may modify a value asynchronously or autosave changes. Review checks mapped controls only. There is no claim of time saved, a production deployment at a customer, or a human usability study.
