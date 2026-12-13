// Both documents use the terminal's language controls and its own scroll surface.
const root = document.documentElement;
const scroller = document.querySelector('#scroller');
const sequence = document.querySelector('.sequence');
const links = Array.from(sequence.querySelectorAll('a'));
const chapters = links.map(a => document.getElementById(a.hash.slice(1)));

function syncLinks() {
  const lang = root.lang.startsWith('en') ? 'en' : 'zh';
  for (const a of document.querySelectorAll('[data-case]')) {
    const url = new URL(a.href);
    url.searchParams.set('lang', lang);
    if (a.href !== url.href) a.href = url.href;
  }
}
new MutationObserver(syncLinks).observe(root, { attributes:true, attributeFilter:['lang'] });
syncLinks();

let selected = -1;
function highlight() {
  const top = scroller.getBoundingClientRect().top + sequence.offsetHeight + Math.min(85, scroller.clientHeight * .1);
  let next = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= top);
  if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 2) next = links.length - 1;
  if (next < 0 || next === selected) return;
  links.forEach((a,i) => i === next ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  selected = next;
}
scroller.addEventListener('scroll', highlight, { passive:true });
new ResizeObserver(highlight).observe(scroller);
function restoreSection() {
  const section = chapters.find(node => '#' + node.id === location.hash);
  if (section) section.scrollIntoView({behavior:'instant',block:'start'});
}
window.addEventListener('load', restoreSection, {once:true});
window.addEventListener('message', e => {
  if (e.source === parent && e.origin === location.origin && e.data?.type === 'design-terminal:case-presented') restoreSection();
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
if (!motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (root.dataset.terminalMotion !== 'reduced') entry.target.classList.add('arrive');
    }
  }, { root:scroller });
  document.querySelectorAll('.block > div, .block > figure, .twins article').forEach(el=>observer.observe(el));
}

function select(selector, change) {
  const buttons = [...document.querySelectorAll(selector)];
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    const key = button.hasAttribute('aria-expanded') ? 'aria-expanded' : 'aria-pressed';
    buttons.forEach(b => b.setAttribute(key, String(button === b)));
    change(button, index);
  }));
}
select('[data-part]', (button,i) => {
  const part = button.dataset.part;
  document.querySelectorAll('.parts p, .study img').forEach(node => node.hidden = !node.id.endsWith('-' + part));
  document.getElementById('part-number').textContent = String(i+1).padStart(2,'0');
});

const range = document.getElementById('sample');
if (range) {
  const rows = JSON.parse(document.getElementById('review-data').textContent);
  const paint = () => {
    const i = range.valueAsNumber, row = rows[i];
    document.querySelector('#cursor').setAttribute('d', 'M' + (1+538*row[0]/rows.at(-1)[0]) + ' 0V224');
    document.querySelectorAll('.legend output').forEach((el,k) => el.textContent = row[k+2].toFixed(2));
    document.getElementById('sample-index').textContent = (i+1) + ' / ' + rows.length;
  };
  range.addEventListener('input',paint);
  paint();
  select('[data-angle]', (button,i) => {
    // The source section is already at +16°. In SVG the vertical axis is -Z.
    const angle = Number(button.dataset.angle);
    document.querySelectorAll('#moving,#collision').forEach(path =>
      path.setAttribute('transform','rotate(' + (16-angle) + ' 0 -19)'));
    document.querySelector('#locator').style.display = angle === 0 ? 'none' : '';
    document.querySelectorAll('.section-view p').forEach((p,j) => p.hidden = i !== j);
  });
  select('[data-filter]', button => {
    const filter = button.dataset.filter;
    for (const item of document.querySelectorAll('[data-phase]'))
      item.hidden = filter !== '-1' && item.dataset.phase !== filter;
  });
}
select('[data-view]', button => {
  document.querySelectorAll('.forms img').forEach((img, i) => {
    img.src = 'form-' + (i+1) + '-' + button.dataset.view + '.webp';
  });
});
// Use the same section and part selection as the mechanical index.
for (const tag of document.querySelectorAll('[data-inspect]')) {
  tag.addEventListener('click', event => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey)
      document.querySelector('[data-part="' + tag.dataset.inspect + '"]').click();
  });
}
