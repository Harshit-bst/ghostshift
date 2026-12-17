# Start GhostShift

Extract the ZIP first. Open index.html in current desktop Chrome or Chromium. No server, account, npm install or API key is needed.

## A 45-second demonstration

1. The five starter steps connect the practice form to 100 synthetic people. Turn on **Simulate changed field ID**. Select **Review run**. Look for the email rematch, then preview row 100.
2. Choose **Run 100 rows**. Pause, resume and save the run report. It contains row numbers and counts. These are practice fills. No employees are created.
3. Return to Workflow. Click **Record new**, type a name, choose a department and stop. Change either mapping. Use **Workflow file** to save or load a recipe.
4. Open **Data → Edit CSV** or import a UTF-8 .csv file. The header row must have unique names. CSV supports quotes, commas and embedded newlines. Dates use YYYY-MM-DD. For checkboxes use yes/no. Limit 500 rows, 40 columns, 1 MB.
5. Switch back to **Workflow**. If the review flags a bad row, correct the CSV before trying again. Close the window to discard the session.

## Extension mode

1. In desktop Chrome, open chrome://extensions and turn on Developer mode. Choose **Load unpacked** and select the extracted folder containing manifest.json (or app/ in a source checkout).
2. Open https://harshitagarwal996.github.io/ghostshift/lab.html or an ordinary HTTPS form you are authorized to fill. Click GhostShift from Chrome's extensions menu. Keep the new window and the original page open together.
3. Choose **Record new** in GhostShift. On the original page, change the controls to demonstrate. Stop in GhostShift. Only field identities are recorded. Alternatively use **Add field**. Recording ends after five minutes.
4. Import a CSV in Data. For the lab use **Sample CSV** then import that file. Check mappings, select **Review run**, choose one row, inspect the destinations and values, acknowledge, then select **Fill row**. Check the original page yourself. Repeat for the next row. If the page reloads, reopen the extension and load your saved recipe and CSV.
5. Never use sensitive data. The destination can read, transmit or autosave filled values. This tool never clicks Submit. It cannot undo a website's side effects. Save work before closing. Remove the extension at chrome://extensions when done.

Handles ordinary visible top-level inputs, native single selects, checkboxes and text areas. No login, payment, custom widgets, iframe, shadow DOM or multistep navigation support. Prefer native bulk import for large production jobs. Review identifiers and labels in recipe files before sharing.
