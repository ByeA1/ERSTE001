// Move the existing view and its controls together. Keep their places in the
// scroller so the return target follows responsive layout changes.
export function modelDialog({ scroll, models, motionAllowed, onChange }) {
  const dialog = document.querySelector('#model-dialog');
  const tools = dialog.querySelector('.model-tools');
  const panel = dialog.querySelector('.model-panel');
  const parts = dialog.querySelector('.model-parts');
  const close = dialog.querySelector('.model-close');
  const frame = window.frameElement;
  // Keep transient viewer entries on the same history stack as the project.
  // Preserve the terminal route, language and section URL verbatim.
  const owner = frame?.classList.contains('project-case-frame') ? parent : window;
  const history = owner.history;
  let session;
  function move(node, target, marker) {
    node.replaceWith(marker);
    target.append(node);
    session.restore.push(() => marker.replaceWith(node));
  }
  function animate(back) {
    const { host, origin, state } = session;
    const a = origin.getBoundingClientRect();
    const b = host.getBoundingClientRect();
    const dx = a.left - b.left + (a.width - b.width) / 2;
    const dy = a.top - b.top + (a.height - b.height) / 2;
    const fit = (rect) => Math.min(rect.width / (state.fitAspect || 1), rect.height);
    const scale = fit(a) / fit(b) / state.dialogZoom;
    const timing = {
      duration: motionAllowed() ? 300 : 0,
      fill: back ? 'forwards' : 'none',
      easing: 'cubic-bezier(.22,.72,.2,1)',
    };
    const start = `translate(${dx}px,${dy}px) scale(${scale})`;
    const play = (node, keyframes) => node.animate(back ? keyframes.reverse() : keyframes, timing);
    session.animations = [
      play(host, [{ transform: start }, { transform: 'none' }]),
      ...Array.from(dialog.children)
        .filter((node) => node !== host)
        .map((node) => play(node, [{ opacity: 0 }, { opacity: 1 }])),
    ];
    return session.animations[0];
  }
  function open(state, trigger, restoring = false) {
    if (session || document.body.classList.contains('static')) return;
    const { host } = state;
    if (!restoring) {
      const armViewer = { id: host.id, top: scroll.scrollTop };
      history.pushState({ ...history.state, armViewer }, '');
    }
    const hero = host.id === 'hero';
    const origin = document.createElement('div');
    origin.className = hero ? 'orbit' : 'viewer-origin';
    const nodes = hero ? ['.rotate-hint'] : ['.zoom', '.tabs', '.controls', '.bench aside'];
    const controls = nodes.map((selector) => {
      const node = document.querySelector(selector);
      const marker = document.createElement('div');
      const style = getComputedStyle(node);
      if (style.position !== 'absolute') {
        marker.style.height = node.offsetHeight + 'px';
        marker.style.order = style.order;
        marker.style.margin = style.margin;
      } else marker.hidden = true;
      return { node, marker };
    });
    session = {
      state,
      host,
      origin,
      trigger,
      top: scroll.scrollTop,
      width: scroll.clientWidth,
      restore: [],
      animations: [],
      z: frame?.style.zIndex,
    };
    scroll.classList.add('model-open');
    // The terminal toolbar is a sibling of the project iframe.
    if (frame?.classList.contains('project-case-frame')) frame.style.zIndex = '100';
    move(host, dialog, origin);
    for (const { node, marker } of controls) {
      move(node, node.matches('aside') ? panel : node.matches('.tabs, .controls') ? dialog : tools, marker);
    }
    parts.hidden = hero;
    dialog.showModal();
    // The hero already fills the phone width. Leave room for the longest
    // finger to rotate within its 212 mm orthographic frame.
    state.dialogZoom = hero ? 1.05 : 1;
    state.expanded = true;
    onChange(state);
    if (session) animate(false);
  }
  function restore() {
    const { state, trigger, top, z } = session;
    for (const animation of session.animations) animation.cancel();
    for (const undo of session.restore) undo();
    dialog.close();
    if (frame?.classList.contains('project-case-frame')) frame.style.zIndex = z;
    scroll.classList.remove('model-open');
    state.dialogZoom = 1;
    state.expanded = false;
    session = null;
    onChange(state);
    trigger.focus({ preventScroll: true });
    scroll.scrollTop = top;
  }
  function dismiss(immediate = false) {
    if (!session || (session.closing && !immediate)) return;
    session.closing = true;
    session.state.cancelGesture();
    toggleParts(false);
    for (const animation of session.animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    // A rotation can move the assembly by several screenfuls. Return to the
    // same model in the new layout, or the exact saved offset at the same width.
    if (!immediate && scroll.clientWidth !== session.width) {
      const a = session.origin.getBoundingClientRect();
      const b = scroll.getBoundingClientRect();
      scroll.scrollTop += a.top - b.top - (b.height - a.height) / 2;
      session.top = scroll.scrollTop;
    }
    if (immediate) restore();
    else animate(true).onfinish = restore;
  }
  function back() {
    if (!session || session.closing || session.leaving) return;
    if (history.state?.armViewer?.id !== session.host.id) return dismiss();
    session.leaving = true;
    history.back();
  }
  function syncHistory() {
    const route = history.state?.armViewer;
    const model = models.find((s) => s.host.id === route?.id);
    if (!model) return dismiss();
    if (session && !session.closing && session.state === model) return;
    // Forward can arrive before the reverse animation has finished.
    if (session) dismiss(true);
    scroll.scrollTop = route.top;
    open(model, model.host, true);
  }
  owner.addEventListener('popstate', syncHistory);
  function dispose() {
    owner.removeEventListener('popstate', syncHistory);
    dismiss(true);
  }
  window.addEventListener('design-terminal:dispose', dispose, { once: true });
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) dispose();
  });
  function toggleParts(show) {
    panel.hidden = !show;
    parts.setAttribute('aria-expanded', String(show));
  }
  parts.onclick = () => toggleParts(panel.hidden);
  close.onclick = back;
  dialog.oncancel = (e) => {
    e.preventDefault();
    back();
  };
  dialog.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (panel.hidden) back();
      else toggleParts(false);
    }
  };
  dialog.addEventListener('pointerdown', (e) => {
    if (!parts.contains(e.target) && !panel.contains(e.target)) toggleParts(false);
  });
  return { open, dismiss, syncHistory, back };
}
