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

// R6 straight spans in the local hinge plane (mm). Clockwise flexion is
// positive. Use the full precision of each span before rounding the sum.
const gauge = document.querySelector('.r6-gauge');
if (gauge) {
  const stroke = 12;
  const joints = [[4.6,-5,3.65,5],[3.65,-5,3.25,4]];
  const setPoint = (node, x, y, prefix) => {
    node.setAttribute(prefix ? 'x'+prefix : 'cx', x);
    node.setAttribute(prefix ? 'y'+prefix : 'cy', -y);
  };
  const updateJoint = ([ax,ay,bx,by],i) => {
    const label = gauge.querySelectorAll('label')[i];
    const input = label.querySelector('input');
    const [angle,length] = label.querySelectorAll('output');
    const point = degrees => {
      const q = degrees * Math.PI / 180;
      return [bx*Math.cos(q) + by*Math.sin(q), by*Math.cos(q) - bx*Math.sin(q)];
    };
    const span = ([x,y]) => Math.hypot(x-ax,y-ay);
    const end = point(input.valueAsNumber);
    const delta = span(point(Number(input.min))) - span(end);
    angle.value = input.value + '°';
    length.value = delta.toFixed(3) + ' mm';
    label.querySelector('.guide').setAttribute('r', Math.hypot(bx,by));
    setPoint(label.querySelector('.fixed-hole'),ax,ay);
    setPoint(label.querySelector('.moving-hole'),...end);
    setPoint(label.querySelector('.arm-link'),...end,2);
    const line = label.querySelector('.span-line');
    setPoint(line,ax,ay,1);
    setPoint(line,...end,2);
    return delta;
  };
  const draw = () => {
    const [base,tip] = joints.map(updateJoint);
    const total = base + tip;
    gauge.querySelector('#r6-total').textContent = total.toFixed(3) + ' mm';
    gauge.querySelector('#r6-margin').textContent = (stroke-total).toFixed(3) + ' mm';
    gauge.querySelector('.r6-bar i').style.width = (100*total/stroke) + '%';
  };
  gauge.addEventListener('input',draw);
  draw();
}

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
// Keep the earlier kinematics out of the current build and load only on request.
const historyPanel = document.querySelector('.history');
historyPanel?.addEventListener('toggle', () => {
  if (historyPanel.open) import('./arm.js');
});
const windowEl = document.querySelector('.layout-window');
if (windowEl) {
  const tabs = [...document.querySelectorAll('[data-zone]')];
  const zooms = [...windowEl.querySelectorAll('[data-zoom]')];
  const back = windowEl.querySelector('.layout-back');
  function focusZone(index) {
    windowEl.dataset.focus = index;
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    document.querySelectorAll('.layout-figure figcaption div').forEach((el,i)=>el.hidden=i!==index);
    zooms.forEach(button=>button.hidden=!!index);
    back.hidden = !index;
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>focusZone(i));
  zooms.forEach((btn,i)=>btn.onclick=()=>{focusZone(i+1);back.focus({preventScroll:true});});
  back.onclick=()=>{
    const index=Number(windowEl.dataset.focus);
    focusZone(0);
    zooms[index-1]?.focus({preventScroll:true});
  };
}
// Use the same section and part selection as the mechanical index.
for (const tag of document.querySelectorAll('[data-inspect]')) {
  tag.addEventListener('click', event => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey)
      document.querySelector('[data-part="' + tag.dataset.inspect + '"]').click();
  });
}
