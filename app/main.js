'use strict';
const $ = (id) => document.getElementById(id);
const icon = (name) => '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const escapeHTML = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const title = (field) => field.label || field.name || field.id;
const safeTitle = (f) => escapeHTML(title(f));
const dialog = $('dialog');
const tab = new URLSearchParams(location.search).get('tab');
const remote = tab !== null && location.protocol === 'chrome-extension:';
const session = crypto.randomUUID();
let documentId,
  fields = [],
  steps = [],
  data = remote ? { headers: [], rows: [] } : GS.sample();
let recording = false,
  timer,
  run = null,
  nextRow = 0,
  view = 'studio',
  beforeRecording = [];
let source = remote ? 'No table selected' : 'Sample team';
const on = (id, fn) => ($(id).onclick = guard(fn));
function guard(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (error) {
      if (dialog.open) {
        $('modalError')?.remove();
        const warning = document.createElement('div');
        warning.className = 'error';
        warning.id = 'modalError';
        warning.role = 'alert';
        warning.textContent = error.message;
        $('body').prepend(warning);
        warning.scrollIntoView({ block: 'nearest' });
      } else notice(error.message, true);
    }
  };
}
function notice(text = '', bad = false) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
  $('notice').classList.toggle('bad', bad);
}
function modal(name, html, actions) {
  $('dialogTitle').textContent = name;
  $('body').innerHTML = html;
  $('actions').replaceChildren();
  actions.forEach(([text, fn, primary]) => {
    const button = document.createElement('button');
    button.textContent = text;
    button.onclick = guard(fn || (() => dialog.close()));
    if (primary) button.className = 'primary';
    $('actions').append(button);
  });
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
on('close', () => dialog.close());
$('practice').onsubmit = (e) => e.preventDefault();

async function page(op, payload = {}) {
  if (!remote) return GSPage.dispatch(op, payload, $('practice'));
  const target = { tabId: Number(tab) };
  try {
    if (!documentId) {
      const [injected] = await chrome.scripting.executeScript({
        target,
        files: ['core.js', 'page.js'],
      });
      documentId = injected.documentId;
    }
    target.documentIds = [documentId];
    const [out] = await chrome.scripting.executeScript({
      target,
      args: [op, payload],
      func: (action, input) => {
        try {
          return { value: globalThis.GSPage.dispatch(action, input) };
        } catch (error) {
          return { error: error.message };
        }
      },
    });
    if (!out?.result) throw new Error();
    if (out.result.error) return Promise.reject(new Error(out.result.error));
    return out.result.value;
  } catch {
    throw new Error(
      'Connection unavailable. Open a regular web form, then click the GhostShift toolbar icon again. Reloading a target ends its session.'
    );
  }
}
function recipeFor(list) {
  return list.map(({ id, name, label, kind }) => ({
    id,
    name,
    label,
    kind,
    column: GS.automatic({ id, name, label }, data.headers),
  }));
}
function renderSteps() {
  $('steps').innerHTML = steps
    .map((s, i) => {
      const column = data.headers.includes(s.column) ? s.column : '';
      const options = ['', ...data.headers]
        .map(
          (h) =>
            '<option value="' +
            escapeHTML(h) +
            '"' +
            (h === column ? ' selected' : '') +
            '>' +
            escapeHTML(h || 'Map column') +
            '</option>'
        )
        .join('');
      return (
        '<div class="step"><span class="num">' +
        (i + 1) +
        '</span><span class="field" title="' +
        safeTitle(s) +
        '">' +
        safeTitle(s) +
        '</span>' +
        icon('arrow-right') +
        '<select aria-label="Column for ' +
        safeTitle(s) +
        '" ' +
        (recording ? 'disabled' : '') +
        '>' +
        options +
        '</select>' +
        '<button aria-label="Remove ' +
        safeTitle(s) +
        '" class="icon" ' +
        (recording ? 'disabled' : '') +
        '>' +
        icon('x') +
        '</button></div>'
      );
    })
    .join('');
  document.querySelectorAll('.step').forEach((el, i) => {
    el.querySelector('select').onchange = (e) => {
      steps[i].column = e.target.value;
      nextRow = 0;
      notice();
    };
    el.querySelector('button').onclick = () => {
      steps.splice(i, 1);
      nextRow = 0;
      renderSteps();
    };
  });
  $('count').textContent = steps.length;
  $('instruction').textContent = recording
    ? 'Change fields in the ' +
      (remote ? 'original tab' : 'practice form') +
      ', then stop. Only field identities are recorded. Stops after five minutes.'
    : !steps.length
      ? 'Record a demonstration or add a field to get started.'
      : 'Each step fills a form field from the selected column.';
  $('record').classList.toggle('live', recording);
  $('recText').textContent = recording ? 'Stop recording' : 'Record new';
  $('review').disabled = recording || !steps.length || !data.rows.length;
  $('add').disabled = recording || steps.length >= 40;
  for (const id of ['reset', 'recipe', 'drift', 'editData', 'refresh']) $(id).disabled = recording;
  document.querySelectorAll('nav button').forEach((el) => (el.disabled = recording));
  $('fields').innerHTML =
    fields
      .map(
        (f) =>
          '<div class="line"><b>' + safeTitle(f) + '</b><small>' + escapeHTML(f.kind) + '</small></div>'
      )
      .join('') || '<p>No supported fields found.</p>';
}
function render() {
  $('total').textContent = data.rows.length;
  $('dataset').textContent = source;
  $('sub').textContent = data.rows.length + ' rows · ' + data.headers.length + ' columns';
  renderSteps();
  if (view === 'data') renderTable();
  if (view === 'log') renderLog();
}
function show(name) {
  view = name;
  notice();
  for (const id of ['studio', 'data', 'log']) $(id).hidden = id !== name;
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.view === name) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  $('heading').textContent =
    name === 'studio'
      ? remote
        ? 'Connected workflow'
        : 'New hire onboarding'
      : name === 'data'
        ? 'Batch data'
        : 'Run log';
  render();
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => show(b.dataset.view)));
on('editData', () => show('data'));
on('refresh', async () => {
  fields = await page('scan');
  renderSteps();
  notice('Fields refreshed.');
});
on('add', async () => {
  fields = await page('scan');
  const used = steps.map((s) => GS.match(s, fields).field);
  const unused = fields.filter((f) => !used.includes(f));
  if (!unused.length)
    return notice('No other supported fields are available. Remove a step to map it again.');
  modal(
    'Add a field',
    '<label for="pick">Destination</label><select id="pick">' +
      unused
        .map(
          (f, i) =>
            '<option value="' + i + '">' + safeTitle(f) + ' · ' + escapeHTML(f.kind) + '</option>'
        )
        .join('') +
      '</select>',
    [
      ['Cancel'],
      [
        'Add step',
        () => {
          steps.push(...recipeFor([unused[$('pick').value]]));
          nextRow = 0;
          renderSteps();
          dialog.close();
        },
        true,
      ],
    ]
  );
});
function previewRow(row) {
  const inputs = $('practice').querySelectorAll('input,select');
  inputs.forEach((el, i) => (el.value = row[i] || ''));
}
function drift() {
  const name = $('drift').checked ? 'emailV2' : 'email';
  $('practice').querySelector('input[type=email]').id = name;
  $('practice').querySelectorAll('label')[1].htmlFor = name;
  notice(
    $('drift').checked
      ? 'The email field now has a different ID. Review the run to see how GhostShift matches it.'
      : 'Original field ID restored.'
  );
}
$('drift').onchange = drift;
async function reset() {
  $('drift').checked = false;
  drift();
  notice();
  fields = await page('scan');
  data = GS.sample();
  steps = recipeFor(fields);
  source = 'Sample team';
  previewRow(data.rows[0]);
  nextRow = 0;
  run = null;
  render();
}
on('reset', () =>
  modal(
    'Reset practice workspace?',
    '<p>This replaces the current workflow, data and run log with the original sample.</p>',
    [
      ['Cancel'],
      [
        'Reset',
        async () => {
          await reset();
          dialog.close();
        },
        true,
      ],
    ]
  )
);
on('record', async () => {
  if (recording) return poll(true);
  await page('start', { session });
  beforeRecording = steps;
  recording = true;
  steps = [];
  nextRow = 0;
  if (!remote) $('practice').reset();
  notice();
  renderSteps();
  timer = setInterval(() => guard(poll)(false), 450);
  if (!remote) $('full').focus();
});
let polling = false;
async function poll(stop) {
  if (polling && !stop) return;
  polling = true;
  try {
    const result = await page(stop ? 'stop' : 'poll', { session });
    if (!recording) return;
    if (stop || result.expired) {
      clearInterval(timer);
      recording = false;
      notice(
        result.fields.length
          ? 'Recording complete. Check the mappings before running.'
          : 'No changes recorded. Previous steps restored.'
      );
    }
    if (result.fields.length !== steps.length || !recording) {
      steps = result.fields.length ? recipeFor(result.fields) : beforeRecording;
      renderSteps();
    }
  } catch (error) {
    if (!recording) return;
    clearInterval(timer);
    recording = false;
    steps = beforeRecording;
    renderSteps();
    throw error;
  } finally {
    polling = false;
  }
}
window.addEventListener('pagehide', () => {
  if (recording) page('stop', { session }).catch(() => {});
});
function download(name, content, type = 'application/json') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
on('recipe', () => {
  const actions = [['Load JSON', () => $('flowFile').click()]];
  if (steps.length)
    actions.push([
      'Save workflow',
      () => {
        download('ghostshift-workflow.json', JSON.stringify({ version: 1, steps }, null, 2));
        dialog.close();
      },
      true,
    ]);
  modal(
    'Workflow file',
    '<p>Save the field descriptions and column names as JSON. Check labels for private text before sharing. Values and input rows are excluded.</p><p>Loading a file replaces the current steps.</p>',
    actions
  );
});
function asCSV(table) {
  return [table.headers, ...table.rows]
    .map((row) =>
      row.map((x) => (/[",\n]/.test(x) ? '"' + x.replaceAll('"', '""') + '"' : x)).join(',')
    )
    .join('\n');
}
function replaceTable(table, label) {
  data = table;
  source = label;
  nextRow = 0;
  for (const s of steps)
    if (!table.headers.includes(s.column)) s.column = GS.automatic(s, table.headers);
  if (dialog.open) dialog.close();
  show('studio');
  notice('Loaded ' + data.rows.length + ' rows. Check each column mapping.');
}
for (const id of ['flowFile', 'csvFile'])
  $(id).onchange = guard(async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1000000) throw new Error('Choose a file under 1 MB.');
    const raw = await file.text();
    if (id === 'csvFile') replaceTable(GS.parseCSV(raw), 'Imported CSV');
    else {
      let json;
      try {
        json = JSON.parse(raw);
      } catch {
        throw new Error('Choose a valid workflow JSON file.');
      }
      steps = GS.recipe(json);
      nextRow = 0;
      dialog.close();
      show('studio');
      notice('Workflow loaded. Review the destination fields and data.');
    }
  });
on('upload', () => $('csvFile').click());
on('template', () => download('team-sample.csv', asCSV(GS.sample()), 'text/csv'));
on('edit', () => {
  modal(
    'Edit data',
    '<label for="csv">CSV with a header row</label><p>Up to 500 rows. Use YYYY-MM-DD dates. Checkboxes accept yes or no.</p><textarea spellcheck="false" id="csv"></textarea>',
    [['Cancel'], ['Apply data', () => replaceTable(GS.parseCSV($('csv').value), 'Edited table'), true]]
  );
  $('csv').value = data.rows.length ? asCSV(data) : '';
});
function tableHTML(headers, rows) {
  return (
    '<table><thead><tr>' +
    headers.map((h) => '<th>' + escapeHTML(h) + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map((row) => '<tr>' + row.map((v) => '<td>' + escapeHTML(v) + '</td>').join('') + '</tr>')
      .join('') +
    '</tbody></table>'
  );
}
function renderTable() {
  $('tableInfo').textContent =
    source +
    ' · ' +
    $('sub').textContent +
    ' · Changes stay in this window. There is no browser storage.';
  $('table').innerHTML = data.rows.length
    ? tableHTML(
        ['#', ...data.headers],
        data.rows.map((row, i) => [i + 1, ...row])
      )
    : '';
}

let checking = false;
on('review', async () => {
  if (checking || recording || (run && run.active)) return;
  if (view !== 'studio') show('studio');
  checking = true;
  try {
    modal('Review run', 'Checking destination fields…', []);
    fields = await page('scan');
    if (!dialog.open || $('dialogTitle').textContent !== 'Review run') return;
    const bindings = GS.bind(steps, fields, data.headers);
    const problems = bindings.flatMap((b, i) =>
      b.error ? [safeTitle(steps[i]) + ': ' + b.error] : []
    );
    if (problems.length)
      return modal(
        'Check workflow',
        '<p>No fields filled. Fix these steps or record them again.</p><div class="error">' +
          problems.join('<br>') +
          '</div>',
        [['Back to steps']]
      );
    const issues = [];
    for (const [i, row] of data.rows.entries()) {
      for (const [j, b] of bindings.entries()) {
        const result = GSPage.convert(b.field, row[b.column]);
        if (result.error)
          issues.push('Row ' + (i + 1) + ' · ' + safeTitle(steps[j]) + ': ' + result.error);
      }
    }
    if (issues.length)
      return modal(
        'Check input data',
        '<p>' +
          issues.length +
          ' issues found. Nothing was filled.</p><div class="error">' +
          issues.slice(0, 8).join('<br>') +
          (issues.length > 8 ? '<br>…' : '') +
          '</div>',
        [
          ['Close'],
          [
            'Edit CSV',
            () => {
              $('edit').click();
            },
            true,
          ],
        ]
      );
    const expected = bindings.map((b) => b.field);
    const values = data.rows.map((row) => bindings.map((b) => row[b.column]));
    const plan = {
      steps: steps.map((s) => ({ ...s })),
      expected,
      values,
      recovered: bindings.filter((b) => b.recovered).length,
    };
    reviewPlan(plan, remote ? Math.min(nextRow, values.length - 1) : 0);
  } finally {
    checking = false;
  }
});
function reviewPlan(plan, index) {
  const length = plan.values.length;
  const recovered = plan.expected.filter((f, i) => plan.steps[i].id && f.id !== plan.steps[i].id);
  const info = recovered.length
    ? '<div class="callout">Changed ID · matched by label: ' +
      recovered.map(safeTitle).join(', ') +
      '</div>'
    : '';
  modal(
    'Review run',
    info +
      '<h3 class="good">' +
      length +
      ' rows checked · ' +
      plan.steps.length +
      ' fields</h3>' +
      '<p>' +
      (remote
        ? 'Only the selected row will be sent to the connected page. Existing field values will be replaced. The site may autosave or react to input.'
        : 'This run fills the practice form only. No records are submitted or saved.') +
      '</p>' +
      '<div class="line"><label for="row">Preview row</label><div class="group"><input type="number" id="row" min="1" max="' +
      length +
      '" value="' +
      (index + 1) +
      '">of ' +
      length +
      '</div></div>' +
      '<div id="values"></div>' +
      (remote
        ? '<label class="toggle" id="ackLabel"><input type="checkbox" id="ack">I reviewed this row and have permission to fill this form.</label>'
        : ''),
    [
      ['Cancel'],
      [
        remote ? 'Fill row' : 'Run ' + length + ' rows',
        () => {
          if (!$('row').checkValidity() || !$('row').value) throw new Error('Choose a valid row.');
          index = Number($('row').value) - 1;
          if (remote && !$('ack').checked) throw new Error('Confirm the preview first.');
          dialog.close();
          return execute(plan, index);
        },
        true,
      ],
    ]
  );
  function preview() {
    if (remote) $('ack').checked = false;
    const row = plan.values[Number($('row').value) - 1];
    $('values').innerHTML = row
      ? plan.expected
          .map(
            (f, i) =>
              '<div class="line"><span>' +
              safeTitle(f) +
              '</span><strong>' +
              escapeHTML(row[i] || '(blank)') +
              '</strong></div>'
          )
          .join('')
      : 'Invalid row';
  }
  $('row').oninput = preview;
  preview();
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function execute(plan, index) {
  const r = (run = {
    started: new Date().toISOString(),
    mode: remote ? 'connected' : 'practice',
    total: remote ? 1 : plan.values.length,
    fields: plan.steps.length,
    recovered: plan.recovered,
    entries: [],
    status: 'Running',
    active: true,
  });
  if (!remote) {
    show('log');
  }
  for (const id of ['recipe', 'review', 'record', 'reset', 'refresh', 'drift', 'add', 'editData'])
    $(id).disabled = true;
  document.querySelectorAll('nav button,.step select,.step button').forEach((b) => (b.disabled = true));
  if (remote) notice('Filling the approved row…');
  try {
    // Keep the practice form visible to the same field guards as an attached page.
    if (!remote) {
      $('studio').hidden = false;
      $('studio').classList.add('running');

      $('studio').before($('log'));
      $('heading').textContent = 'Practice run';
      $('practice').style.pointerEvents = 'none';
      for (const el of $('practice').elements) el.tabIndex = -1;
      $('log').scrollIntoView({ block: 'nearest' });
    }
    for (let n = 0; n < r.total; n++) {
      while (r.paused && !r.cancel) await wait(60);
      if (r.cancel) break;
      const i = remote ? index : n;
      await page('fill', { steps: plan.steps, values: plan.values[i], expected: plan.expected });
      r.entries.push({ row: i + 1, result: remote ? 'Filled' : 'Replayed' });
      if (!remote) {
        $('runTitle').textContent = 'Running · ' + r.entries.length + ' of ' + r.total + ' rows';
        $('progress').value = r.entries.length;
        $('fills').textContent = r.entries.length * r.fields;
        await wait(65);
      } else nextRow = i + 1;
    }
    r.status = r.cancel && r.entries.length < r.total ? 'Stopped' : 'Complete';
  } catch (error) {
    r.status = 'Interrupted';
    r.error = error.message;
  } finally {
    r.active = false;
    r.finished = new Date().toISOString();
    $('recipe').disabled = false;
    $('studio').classList.remove('running');
    $('practice').style.pointerEvents = '';
    for (const el of $('practice').elements) el.removeAttribute('tabindex');
    if (remote) {
      show('studio');
      notice(
        r.error ||
          'Filled row ' +
            (index + 1) +
            '. Verify the page before you submit it. No submit was clicked.',
        !!r.error
      );
    } else show('log');
  }
}
function renderLog() {
  const r = run;
  $('report').disabled = !r || r.active;
  if (!r) {
    $('results').innerHTML =
      '<h3>No runs yet</h3><p>Review a workflow to start. The latest run will appear here until you close this window.</p>';
    return;
  }
  const filled = r.entries.length;
  $('results').innerHTML =
    '<div class="line"><h3 id="runTitle">' +
    (r.paused && r.active ? 'Paused' : r.status) +
    ' · ' +
    filled +
    ' of ' +
    r.total +
    ' rows</h3>' +
    (r.active
      ? '<div class="group"><button id="pause">' +
        (r.paused ? 'Resume' : 'Pause') +
        '</button><button id="stop">Stop</button></div>'
      : '<button id="back">Back to workflow</button>') +
    '</div>' +
    '<progress id="progress" aria-label="Run progress" max="' +
    r.total +
    '" value="' +
    filled +
    '"></progress>' +
    (r.error ? '<div class="error">' + escapeHTML(r.error) + '</div>' : '') +
    '<p><span id="fills">' +
    filled * r.fields +
    '</span> field fills · ' +
    r.recovered +
    ' rematched fields · ' +
    (r.mode === 'practice'
      ? 'Practice only, no data submitted.'
      : 'No submit clicked. Check the destination page.') +
    '</p>' +
    (r.active
      ? ''
      : '<div class="scroll">' +
        tableHTML(
          ['Source row', 'Result', 'Fields'],
          r.entries.map((e) => [e.row, e.result, r.fields])
        ) +
        '</div>');
  if (r.active) {
    on('pause', () => {
      r.paused = !r.paused;
      renderLog();
      $('pause').focus();
    });
    on('stop', () => {
      r.cancel = true;
    });
  } else on('back', () => show('studio'));
}
on('report', () => download('ghostshift-report.json', JSON.stringify(run, null, 2)));
on('help', () =>
  modal(
    'Using GhostShift',
    '<ol><li><b>Teach.</b> Choose Record new and change ordinary form fields in the order you want to fill them. Stop recording. Repeated changes become one step.</li>' +
      '<li><b>Map.</b> In Data, edit CSV or import a file. Assign a column to each step. Save the workflow separately to reuse it.</li>' +
      '<li><b>Review.</b> Check every row against the current form. Ambiguous fields and unsupported values stop the run. Changing a field ID can be recovered if the label and name still agree.</li>' +
      '<li><b>Run.</b> The demo replays rows locally. Install the Chrome extension and click its toolbar icon on a permitted form to fill one reviewed row at a time.</li></ol>' +
      '<p><a href="lab.html" target="_blank" rel="noopener">Try the extension lab →</a></p>' +
      '<p>Use ordinary non-sensitive fields only. No passwords, payment details or private records. Connected sites can read and save anything you fill. No automatic submission. Closing this window discards your work.</p>',
    [['Got it', null, true]]
  )
);
guard(async () => {
  if (remote) {
    $('mode').textContent = 'Chrome extension';
    $('target').textContent = 'Original tab';
    $('targetState').textContent = 'Single row';
    $('demo').hidden = true;
    $('attached').hidden = false;
    $('get').hidden = true;
    $('hint').textContent = 'One reviewed row per fill. A connected page may autosave changes.';
    render();
    fields = await page('scan');
    render();
  } else {
    $('hint').textContent = 'Practice runs stay in this window. Save a workflow before closing.';
    await reset();
  }
})();
