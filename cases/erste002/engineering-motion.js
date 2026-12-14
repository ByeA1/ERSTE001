// One entrance per reading unit. Keep the DOM, scroll targets and plate
// coordinates fixed; only the elements inside each unit are animated.
export function createArchiveMotion(scroller, preference) {
  const root = document.documentElement;
  const disabled = () => preference.matches || root.dataset.terminalMotion === 'reduced';
  const units = [...scroller.querySelectorAll([
    '.hero-copy', '.chapter-title', '.archive-media', '.plate-method',
    '.study-readout > li', '.button-study > header', '.thickness-notes',
    '.plate-boundary', '.stiffness-study > h3', '.stiffness-study > p', 'table',
  ].join(','))];
  let observer;
  let started = false;

  function reveal(element, delay = 0) {
    if (element.dataset.entry !== 'queued') return;
    observer?.unobserve(element);
    element.style.setProperty('--entry-delay', delay + 'ms');
    const image = element.querySelector('img');
    if (image && !image.complete) {
      // A slow connection may deliver the photo after the plate has opened.
      image.addEventListener('load', () => {
        if (!disabled() && image.animate && !image.getAnimations().length)
          image.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      }, { once: true });
    }
    element.dataset.entry = 'playing';
  }

  function finish() {
    started = true;
    observer?.disconnect();
    for (const unit of units) unit.removeAttribute('data-entry');
  }

  function start() {
    if (started) return;
    if (disabled()) return finish();
    started = true;
    observer = new IntersectionObserver(entries => {
      // Stagger only plates sharing a row, never the entire mobile stack.
      const rows = new Map();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const unit = entry.target;
        let delay = 0;
        if (unit.matches('.archive-media')) {
          const row = Math.round(entry.boundingClientRect.top);
          const index = rows.get(row) || 0;
          rows.set(row, index + 1);
          delay = unit.matches('.cover-image') ? 130 : 45 + Math.min(index, 4) * 68;
        }
        reveal(unit, delay);
      }
    }, { root: scroller, rootMargin: '0px 0px -16px 0px' });
    for (const unit of units) observer.observe(unit);
  }

  if (disabled() || !('IntersectionObserver' in window)) return { start: finish, finish };
  for (const unit of units) unit.dataset.entry = 'queued';
  preference.addEventListener('change', () => { if (disabled()) finish(); });
  scroller.addEventListener('focusin', event => {
    const unit = event.target.closest('[data-entry]');
    if (unit) {
      observer?.unobserve(unit);
      unit.removeAttribute('data-entry');
    }
  });
  addEventListener('pageshow', event => { if (event.persisted) finish(); });

  // Never let a slow model or font request consume the entrance behind the
  // loader. Older hosts also release inert, even if they send no reveal event.
  const host = window.frameElement;
  if (host?.inert) {
    const watch = new MutationObserver(() => {
      if (host.inert) return;
      watch.disconnect();
      start();
    });
    watch.observe(host, {attributes:true, attributeFilter:['inert']});
  } else if (document.querySelector('.route-curtain')) setTimeout(start, 155);
  else start();
  return { start, finish };
}
