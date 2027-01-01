// Update `el` in place to match `html`, so focus, scroll and CSS transitions survive re-rendering.
export function morph(el, html) {
  const next = document.createElement('template');
  next.innerHTML = html;
  syncChildren(el, next.content);
}

function syncChildren(from, to) {
  const a = [...from.childNodes];
  const b = [...to.childNodes];
  b.forEach((node, i) => {
    const old = a[i];
    if (!old) from.appendChild(node);
    else if (old.nodeType !== node.nodeType || old.nodeName !== node.nodeName || old.dataset?.id !== node.dataset?.id) old.replaceWith(node);
    else if (node.nodeType !== Node.ELEMENT_NODE) { if (old.data !== node.data) old.data = node.data; } else {
      for (const { name } of [...old.attributes]) if (!node.hasAttribute(name)) old.removeAttribute(name);
      for (const { name, value } of node.attributes) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
      syncChildren(old, node);
    }
  });
  a.slice(b.length).forEach((node) => node.remove());
}

// Modal question. Resolves with the pressed button's data-r, or '' when dismissed.
export function ask(html, { cls = '', label = '' } = {}) {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const dlg = document.createElement('dialog');
    dlg.className = `dlg ${cls}`;
    dlg.setAttribute('aria-label', label);
    dlg.innerHTML = html;
    const opened = performance.now();
    let done = false;
    // Finish right away on a button: the close event can arrive noticeably later.
    const finish = (answer) => {
      if (done) return;
      done = true;
      if (dlg.open) dlg.close();
      dlg.remove();
      resolve(answer);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    dlg.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-r]');
      // Ignore the tail of a double tap that opened the dialog.
      if (b && performance.now() - opened > 200) finish(b.dataset.r);
    });
    dlg.addEventListener('close', () => finish(''));
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}
