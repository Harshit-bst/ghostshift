const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../app/core');
const base = { id: 'person', name: 'user', kind: 'text', label: 'Full name', column: 'Name' };
const field = (props) => ({ ...base, ...props });

test('CSV respects BOM, CRLF, quotes, embedded lines and trailing blanks', () => {
  assert.deepEqual(G.parseCSV('\ufeffA,B,C\r\n"Doe, Jane","X""Y\r\nZ",\r\n'), {
    headers: ['A', 'B', 'C'],
    rows: [['Doe, Jane', 'X"Y\nZ', '']],
  });
});
for (const [label, raw] of Object.entries({
  empty: '',
  noData: 'A',
  emptyHeader: 'A,\nx,y',
  duplicate: 'Full_Name,full name\nx,y',
  wrongWidth: 'A,B\nx',
  openQuote: 'A\n"x',
  extraText: 'A\n"x"z',
  badQuote: 'A\nx"z',
  oversize: 'A\n' + 'x'.repeat(1000000),
  tooManyRows: 'A\n' + 'x\n'.repeat(501),
  tooManyColumns: 'A,'.repeat(40) + 'B\nx',
}))
  test('rejects ' + label, () => assert.throws(() => G.parseCSV(raw)));
test('500 rows are supported', () =>
  assert.equal(G.parseCSV('A\n' + 'x\n'.repeat(500)).rows.length, 500));
test('sample uses 100 distinct synthetic emails', () =>
  assert.equal(new Set(G.sample().rows.map((r) => r[1])).size, 100));
test('auto map only normalizes simple word separators', () => {
  assert.equal(G.automatic(base, ['Full_Name']), 'Full_Name');
  assert.equal(G.automatic(base, ['Full name 2']), '');
});
test('whitelists recipe keys and supported types', () => {
  assert.deepEqual(G.recipe({ version: 1, steps: [field({ value: 'unused', url: 'unused' })] }), [
    base,
  ]);
  for (const kind of ['password', 'button', 'file', 'hidden', 'script']) {
    assert.throws(() => G.recipe({ version: 1, steps: [field({ kind })] }));
  }
});
test('recovers a renamed ID by unique label', () =>
  assert.equal(G.match(base, [field({ id: 'new' })]).recovered, true));
test('does not guess on duplicate labels without the original ID', () =>
  assert.match(G.match(base, [field({ id: 'a' }), field({ id: 'b' })]).error, /Ambiguous/));
test('same ID with changed meaning is rejected', () => {
  for (const change of [{ label: 'Other' }, { kind: 'number' }, { name: 'different' }])
    assert.ok(G.match(base, [field(change)]).error);
});
test('duplicate IDs rejected', () => assert.ok(G.match(base, [base, base]).error));
test('missing field, missing column and duplicate targets rejected', () => {
  assert.ok(G.bind([base], [], ['Name'])[0].error);
  assert.ok(G.bind([base], [base], ['Missing'])[0].error);
  assert.ok(G.bind([base, base], [base], ['Name'])[1].error);
});
