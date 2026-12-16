// Shared by the editor, isolated content script and node:test.
(function (root) {
  'use strict';
  const norm = (x) =>
    String(x || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  const key = (x) => norm(x).replace(/[\s_\-]+/g, '');
  const kinds = ['text', 'email', 'tel', 'number', 'date', 'textarea', 'select-one', 'checkbox', 'url'];
  const fail = (message) => {
    throw new Error(message);
  };

  function parseCSV(text) {
    if (text.length > 1000000) fail('Table exceeds 1 MB.');
    text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    let cell = '',
      row = [],
      rows = [],
      quoted = false,
      closed = false;
    for (let i = 0; i <= text.length; i++) {
      const c = i === text.length ? '\n' : text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else if (c === ',' || c === '\n') {
        row.push(cell);
        if (row.length > 40) fail('Limit the table to 40 columns.');
        cell = '';
        closed = false;
        if (c === '\n') {
          if (row.length > 1 || row[0].trim()) rows.push(row);
          row = [];
          if (rows.length > 501) fail('Use up to 500 data rows.');
        }
      } else if (closed) fail('Unexpected text after a quoted cell.');
      else if (c === '"' && !cell) quoted = true;
      else if (c === '"') fail('Quote the entire cell and double any inner quotes.');
      else cell += c;
    }
    if (quoted) fail('Unclosed quote in the table.');
    if (rows.length < 2) fail('Add a header and at least one data row.');
    const headers = rows.shift().map((x) => x.trim());
    if (
      headers.some((h) => !key(h) || h.length > 80) ||
      new Set(headers.map(key)).size !== headers.length
    )
      fail('Use distinct, non-empty column names of up to 80 characters.');
    rows.forEach((r, i) => {
      if (r.length !== headers.length)
        fail('Data row ' + (i + 1) + ' needs ' + headers.length + ' cells.');
    });
    return { headers, rows };
  }

  // Import only a small allowlist. A recipe cannot contain executable actions.
  function recipe(raw) {
    if (raw?.version !== 1 || !Array.isArray(raw.steps) || raw.steps.length > 40 || !raw.steps.length)
      fail('Choose a GhostShift v1 workflow with 1–40 steps.');
    return raw.steps.map((step) => {
      if (!step || !kinds.includes(step.kind)) fail('Unsupported field type.');
      const out = { kind: step.kind };
      for (const prop of ['id', 'name', 'label', 'column']) {
        if (typeof step[prop] !== 'string' || step[prop].length > 150)
          fail('Invalid field description.');
        out[prop] = step[prop];
      }
      if (!out.id && !out.name && !out.label) fail('A field needs a stable identifier.');
      return out;
    });
  }

  function automatic(field, headers) {
    for (const hint of [field.label, field.name, field.id]) {
      const hit = headers.find((h) => key(h) === key(hint));
      if (hit) return hit;
    }
    return '';
  }

  function match(step, fields) {
    const byId = fields.filter((f) => step.id && f.id === step.id);
    const byName = fields.filter((f) => step.name && f.name === step.name);
    const byLabel = fields.filter((f) => step.label && norm(f.label) === norm(step.label));
    if (byId.length > 1) return { error: 'Duplicate field ID' };
    const candidates = byId.length ? byId : byLabel.length ? byLabel : byName;
    if (!candidates.length) return { error: 'Field not found' };
    if (candidates.length !== 1) return { error: 'Ambiguous field' };
    const field = candidates[0];
    if (field.kind !== step.kind) return { error: 'Field type changed' };
    if (
      (step.label && norm(field.label) !== norm(step.label)) ||
      (step.name && field.name !== step.name) ||
      (!step.label && step.id && step.id !== field.id)
    )
      return { error: 'Conflicting field identity' };
    return { field, recovered: !!step.id && field.id !== step.id };
  }

  function bind(steps, fields, headers) {
    const taken = new Set();
    return steps.map((step) => {
      const found = match(step, fields);
      const column = headers.indexOf(step.column);
      if (found.error) return found;
      if (taken.has(found.field)) return { error: 'Field used twice' };
      taken.add(found.field);
      if (column < 0) return { error: 'Choose a column' };
      return { ...found, column };
    });
  }

  function sample() {
    const names = ['Aarav', 'Maya', 'Noah', 'Zoya', 'Kabir', 'Aisha', 'Arjun', 'Leah', 'Mira', 'Theo'];
    const last = ['Shah', 'Singh', 'Roy', 'Das', 'Khan', 'Patel', 'Lee', 'Sen', 'Jain', 'Rao'];
    const teams = ['Engineering', 'Design', 'Marketing', 'Operations', 'Support'];
    const offices = ['Bengaluru', 'Mumbai', 'Pune', 'Remote'];
    const rows = Array.from({ length: 100 }, (_, i) => {
      const name = names[i % 10] + ' ' + last[Math.floor(i / 10)];
      return [
        name,
        name.toLowerCase().replace(' ', '.') + '@example.test',
        teams[i % 5],
        offices[i % 4],
        '2027-01-' + String(4 + (i % 24)).padStart(2, '0'),
      ];
    });
    return { headers: ['Full name', 'Work email', 'Department', 'Location', 'Start date'], rows };
  }

  const api = { parseCSV, key, recipe, match, bind, automatic, sample, kinds };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GS = api;
})(globalThis);
