(function (root) {
  'use strict';
  if (root.GSPage) return;
  const tokens = new WeakMap();
  let next = 0,
    session = '',
    captured = new Map(),
    expires = 0;

  function identify(el) {
    if (
      !el.matches('input,select,textarea') ||
      !GS.kinds.includes(el.type) ||
      el.matches(':disabled,[readonly]') ||
      el.closest('[hidden],[inert],[aria-hidden="true"]') ||
      !el.getClientRects().length ||
      getComputedStyle(el).visibility !== 'visible' ||
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      return null;
    if (el.form?.querySelector('input[type=password]')) return null;
    const label = (el.getAttribute('aria-label') || el.labels?.[0]?.innerText || '')
      .trim()
      .replace(/\s+/g, ' ');
    const { id, name, type: kind } = el;
    const hints = [id, name, label, el.autocomplete].join(' ');
    if (
      !hints.trim() ||
      ![id, name, label].some(Boolean) ||
      [id, name, label].some((t) => t.length > 150) ||
      /passw|passcode|secret|token|one.time|credit.?card|card.?num|cc-|cvv|cvc|\botp\b|\bpin\b|\bssn\b/i.test(
        hints
      )
    )
      return null;
    if (!tokens.has(el)) tokens.set(el, ++next);
    return { id, name, label, kind, token: tokens.get(el) };
  }

  function scan(scope) {
    const list = [];
    for (const el of scope.querySelectorAll('input,select,textarea')) {
      const info = identify(el);
      if (!info) continue;
      const options =
        info.kind === 'select-one'
          ? Array.from(el.options)
              .filter((o) => !o.matches(':disabled'))
              .map((o) => [o.value, o.text.trim()])
          : [];
      list.push({
        ...info,
        options,
        required: el.required,
        maxLength: el.maxLength,
        min: el.min || '',
        max: el.max || '',
        step: el.step || '',
        multiple: el.multiple,
        pattern: el.pattern || '',
      });
      if (list.length > 100) throw new Error('This page has too many fields. Use a smaller form.');
    }
    return list;
  }

  function record(e) {
    if (!e.isTrusted || Date.now() > expires || !session) return;
    const info = identify(e.target);
    if (info && captured.size < 40) captured.set(info.token, info);
  }

  function convert(f, raw) {
    let value = raw;
    if (f.kind === 'checkbox') {
      if (!/^(true|false|yes|no|1|0)$/i.test(raw.trim()))
        return { error: 'Use yes/no for this checkbox' };
      value = /^(true|yes|1)$/i.test(raw.trim());
      if (f.required && !value) return { error: 'Must be checked' };
    } else if (f.kind === 'select-one') {
      const options = f.options.filter(([v, label]) => v === raw || label === raw);
      if (options.length !== 1 || f.options.filter((o) => o[0] === options[0][0]).length !== 1)
        return { error: 'Choose an available option' };
      value = options[0][0];
      if (f.required && !value) return { error: 'Required option' };
    } else {
      if (f.maxLength >= 0 && raw.length > f.maxLength) return { error: 'Value is too long' };
      const input = document.createElement(f.kind === 'textarea' ? 'textarea' : 'input');
      if (f.kind !== 'textarea') {
        input.type = f.kind;
        for (const k of ['min', 'max', 'step', 'pattern', 'multiple']) if (f[k]) input[k] = f[k];
      }
      input.required = f.required;
      input.value = raw;
      if (input.value !== raw || !input.validity.valid)
        return { error: 'Invalid ' + f.kind + ' value' };
    }
    return { value };
  }

  // Chrome can reorder object keys when crossing the isolated-world boundary.
  function sameField(current, reviewed) {
    return (
      reviewed &&
      Object.keys(current).every((k) =>
        k === 'options'
          ? JSON.stringify(current.options) === JSON.stringify(reviewed.options)
          : current[k] === reviewed[k]
      )
    );
  }

  function dispatch(op, payload = {}, scope = document) {
    switch (op) {
      case 'scan':
        return scan(scope);
      case 'start':
        if (session && session !== payload.session && Date.now() < expires)
          throw new Error('Another recorder is active.');
        session = payload.session;
        captured = new Map();
        expires = Date.now() + 300000;
        scope.addEventListener('input', record, true);
        scope.addEventListener('change', record, true);
        return true;
      case 'stop':
      case 'poll': {
        if (session !== payload.session) throw new Error('Recording ended. Start again.');
        const fields = [...captured.values()];
        const expired = Date.now() > expires;
        if (op === 'stop' || expired) {
          for (const event of ['input', 'change']) scope.removeEventListener(event, record, true);
          session = '';
          captured.clear();
        }
        return { fields, expired };
      }
      case 'fill': {
        const { steps, values, expected } = payload;
        const fields = scan(scope);
        const bindings = GS.bind(
          steps,
          fields,
          steps.map((s) => s.column)
        );
        if (bindings.some((m, i) => m.error || !sameField(m.field, expected[i])))
          throw new Error('The form changed. Review it again.');
        const elements = [...scope.querySelectorAll('input,select,textarea')];
        const changes = bindings.map(({ field }, i) => {
          const result = convert(field, values[i]);
          if (result.error) throw new Error(result.error);
          const el = elements.find((x) => tokens.get(x) === field.token);
          return { el, prop: field.kind === 'checkbox' ? 'checked' : 'value', value: result.value };
        });
        for (const { el, prop, value } of changes) {
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), prop).set.call(el, value);
        }
        for (const { el } of changes) {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (changes.some(({ el, prop, value }) => !el.isConnected || el[prop] !== value))
          throw new Error('Page altered a field. Inspect the form before continuing.');
        return true;
      }
      default:
        throw new Error('Unknown action.');
    }
  }
  root.GSPage = { dispatch, convert };
})(globalThis);
