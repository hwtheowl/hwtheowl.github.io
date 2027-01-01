// Markup helpers shared by stages. `data-t` marks a reportable element, `data-a`/`data-v` an input.
const attr = (k, v) => (v === undefined || v === null || v === false ? '' : ` ${k}="${v}"`);

// Input button. Its report target defaults to "<action>-<value>".
export function btn(action, value, label, { cls = '', on, t, key, aria } = {}) {
  const target = t ?? (value === null ? action : `${action}-${value}`);
  return `<button type="button" class="b ${cls}${on ? ' on' : ''}" data-a="${action}"${attr('data-v', value)} data-t="${target}"`
    + `${attr('aria-pressed', on === undefined ? null : String(!!on))}${attr('data-key', key)}${attr('aria-label', aria)}>${label}</button>`;
}

// Output area that can be reported.
export const out = (target, html, cls = '') => `<div class="o ${cls}" data-t="${target}">${html}</div>`;
// Label and value pair.
export const kv = (target, label, value, cls = '') => out(target, `<span>${label}</span><b>${value}</b>`, `kv ${cls}`);
export const row = (...html) => `<div class="row">${html.join('')}</div>`;
export const won = (n) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US')}원`;
// Bug text: name, symptom, normal behaviour, fake user review, Easy hint.
export const bug = (name, symptom, normal, review, hint = '') => ({ name, symptom, normal, review, hint });
