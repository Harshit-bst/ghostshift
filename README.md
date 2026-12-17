# GhostShift

**Show a form once. Rehearse the whole spreadsheet. Approve a row before it leaves your window.**

[Open the studio](https://harshitagarwal996.github.io/ghostshift/) · [Get the offline ZIP](https://github.com/harshitagarwal996/ghostshift/releases/latest) · [Try the extension lab](https://harshitagarwal996.github.io/ghostshift/lab.html) · [Setup guide](docs/START.md) · [Test runs](https://github.com/harshitagarwal996/ghostshift/actions/workflows/check.yml)

An operations coordinator has 100 rows to enter into a portal with no import button. A column can easily slip into the wrong box, especially when the portal changes. GhostShift learns the fields from a demonstration and checks the entire table before filling. You can take the mapping to another session without carrying the input values in the workflow file.

![GhostShift studio showing a practice form and five mapped steps](docs/studio.png)

## Try it in under a minute

1. In the studio, switch on **Simulate changed field ID**. Choose **Review run**. The email field has a new identifier, but its unique label and name still match. Preview row 100.
2. Choose **Run 100 rows**. Pause and resume, then download the report. The practice form runs entirely in the browser. No accounts are created.
3. Record a different sequence. Use **Data → Edit CSV** to introduce a malformed email in the last row. Review blocks the batch before the first write.
4. In the Chrome extension, try [the lab](https://harshitagarwal996.github.io/ghostshift/lab.html). Record the original email control, then switch to **Two labels**. GhostShift refuses to guess. The lab also lets you change the page between review and fill.

| Review the rematch | Watch a paused run |
| --- | --- |
| ![Review](docs/review.png) | ![Pause](docs/pause.png) |

## Two modes, one field engine

| | Offline studio | Chrome companion |
| --- | --- | --- |
| Start | Extract the [release](https://github.com/harshitagarwal996/ghostshift/releases/latest) and open index.html | Load the extracted folder at chrome://extensions using Developer mode |
| Destination | Built-in practice form | The page where you click the toolbar icon |
| Run | Up to 500 practice rows, with pause and stop | One explicitly reviewed row per fill |
| Submission | None | The user handles submission on the target site |

There is no backend, remote script, account or runtime dependency. Chrome grants temporary access through **activeTab** and **scripting**. The CSV stays in the editor. Only the approved row's mapped values go to the connected page. Page scripts can read inputs, autosave, or trigger other effects. Use only ordinary, non-sensitive data on forms you have permission to fill. The tool cannot roll back a site's actions. Never rely on field filtering to identify every sensitive field.

## How it works

- **Capture** · Trusted input and change events supply field identities. Repeated changes to one element produce one step. The recipe records label, ID, name, kind and mapped header. Check metadata before sharing it.
- **Rehearse** · The editor parses quoted CSV, resolves the mapping and checks the supported constraints on every mapped cell using detached native controls. A review is not server validation.
- **Recheck** · A document ID pins the tab. A WeakMap assigns element tokens. The isolated script checks the reviewed element and field metadata again before writing. Replaced controls, conflicting names and ambiguous matches stop the fill.
- **Report** · A JSON receipt lists row numbers, counts, status and timestamps. Export the workflow separately if you want to keep it. Sessions live in memory.

See the [problem and design](docs/decisions.md) and [verification notes](docs/verification.md). Supported controls include ordinary text, email, number, date, URL, telephone, textarea, native single-select and checkbox. Custom widgets, frames, logins, payments and multi-page navigation are outside the design.

## Reproduce the checks

Use Node 22, npm, zip and unzip on macOS or Linux.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:browser
npm run package
node scripts/screens.js
```

The package script verifies the manifest and packages an explicit list of files under dist/. CI repeats the checks on pushes and pull requests. The app/ folder itself is the static site and extension. The gh-pages branch publishes that folder. For local web hosting use `python3 -m http.server 8080 --directory app --bind 127.0.0.1`.

The bundled Inter font and Lucide symbols include their respective licenses in app/. The onboarding data is synthetic.
