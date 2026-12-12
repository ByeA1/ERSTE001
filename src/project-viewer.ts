import './project-case.css';
import { getProject } from './projects';
import { ProjectLoading } from './project-loading';
import { ProjectInterface, waitForProjectReady } from './project-interface';
import {PROJECT_RETURN_DURATION,projectReturnAt} from './project-entry-motion';
import {t,localize,currentLanguage,setTerminalLanguage} from './terminal-language';
import { siteNavigation } from './site-navigation';
import { isWallpaper } from './wallpaper';

// Standalone case pages can return to a specific catalogue entry after a reload.
// Consume the request once so subsequent opens and closes keep a clean home URL.
const entryUrl = new URL(location.href);
export const returnProject = !isWallpaper ? getProject(entryUrl.searchParams.get('returnProject') ?? undefined) : undefined;
if (returnProject) {
  const language = entryUrl.searchParams.get('lang');
  if (language === 'zh' || language === 'en') setTerminalLanguage(language);
  entryUrl.searchParams.delete('returnProject');
  entryUrl.searchParams.delete('lang');
  history.replaceState(history.state, '', entryUrl);
}
const terminalUrl = location.href;
const terminalState = history.state;
type ProjectRoute = { id: string; section: string; archive?: boolean };
const historyProject = (): ProjectRoute | undefined => history.state?.terminalProject;
const sectionId = (section: string) => {
  const value = section.replace(/^#/, '');
  return /^[A-Za-z][\w:.-]{0,79}$/.test(value) ? value : '';
};

export function projectPageUrl(id: string | undefined, section = '', archive = false) {
  const project = getProject(id);
  const page = archive ? project?.archivePage : project?.page;
  if (!page?.startsWith('/') || page.startsWith('//')) return;
  const url = new URL(page, terminalUrl);
  url.searchParams.set('lang', currentLanguage());
  url.hash = sectionId(section);
  return url.pathname + url.search + url.hash;
}

let panel: HTMLDialogElement | undefined;
let opener: HTMLElement | null = null;
let activeFrame: HTMLIFrameElement | undefined;
let loading: ProjectLoading;
let activeSignal: AbortSignal;
const frames = new Map<string, HTMLIFrameElement>();
const interfaces = new Map<HTMLIFrameElement, ProjectInterface>();
export const caseIsOpen = () => panel?.open === true;
export const caseIsApproaching = () => caseIsOpen() && (panel?.dataset.casePhase === 'approach' || panel?.dataset.casePhase === 'returning');
let returnFrame=0;
let closeCleaned = true;
function finishProjectClose() {
  // dialog.close() queues its event. A fast reopen must finish old cleanup
  // before starting the next load, rather than cancel that next load later.
  if (!panel || panel.open || closeCleaned) return;
  closeCleaned = true;
  tellCase('pause');
  const projectId = activeFrame?.dataset.projectId;
  if (activeFrame && getProject(projectId)?.releaseOnClose) releaseFrame(activeFrame);
  activeFrame = undefined;
  siteNavigation.hideProject();
  cancelAnimationFrame(returnFrame);
  document.documentElement.classList.remove('case-returning');
  document.documentElement.style.removeProperty('--case-return-ui');
  panel.style.removeProperty('--return-scan-y');
  panel.removeAttribute('aria-busy');
  loading.cancel();
  document.documentElement.classList.remove('case-open', 'case-approaching');
  window.dispatchEvent(new Event('design-terminal:case-return'));
  window.dispatchEvent(new Event('resize'));
  window.dispatchEvent(new CustomEvent('design-terminal:case-showcase', { detail: { projectId } }));
  // Changing the terminal language can re-render the link behind the dialog.
  const focusTarget = opener?.matches('a.archive-direct')
    ? document.querySelector<HTMLElement>('#detail-ui a.archive-direct')
    : !opener?.isConnected && opener?.matches('a.showcase-open')
      ? document.querySelector<HTMLElement>('#detail-ui a.showcase-open') : opener;
  if (focusTarget && focusTarget !== document.body && focusTarget.getClientRects().length && !focusTarget.closest('[hidden],[inert]'))
    focusTarget.focus({ preventScroll: true });
  else document.querySelector<HTMLButtonElement>('#stage .back-button')?.focus({ preventScroll: true });
  // Forward can restore a project entry while the return animation is running.
  if (historyProject()) restoreProjectFromHistory();
}
/** Cached case iframes keep their own RAF; tell them to stop when hidden. */
function tellCase(type: 'pause' | 'resume') {
  const frame = activeFrame;
  if (!frame?.contentWindow) return;
  const active = type === 'resume' && !document.hidden && caseIsOpen();
  interfaces.get(frame)?.setActive(active);
  try { frame.contentWindow.postMessage({ type: `design-terminal:${active ? 'resume' : 'pause'}` }, location.origin); } catch {}
}
export function closeProject() {
  if (!panel?.open || panel.dataset.casePhase === 'returning') return;
  if (!isWallpaper && historyProject()) history.pushState(terminalState, '', terminalUrl);
  closeProjectPanel();
}
function closeProjectPanel() {
  if(!panel?.open || panel.dataset.casePhase==='returning')return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced || !document.querySelector('#three-scene canvas')){panel.close();return;}
  loading.cancel();
  tellCase('pause');
  window.dispatchEvent(new CustomEvent('design-terminal:case-showcase',{detail:{projectId:activeFrame?.dataset.projectId}}));
  panel.dataset.casePhase='returning';
  panel.setAttribute('aria-busy','true');
  if(activeFrame)activeFrame.inert=true;
  document.documentElement.classList.add('case-returning');
  panel.style.setProperty('--return-scan-y','100%');
  document.documentElement.style.setProperty('--case-return-ui','0');
  window.dispatchEvent(new Event('design-terminal:case-return-start'));
  const start=performance.now();
  const tick=(now:number)=>{
    if(!panel?.open)return;
    const elapsed=(now-start)/1000,cue=projectReturnAt(elapsed);
    panel.style.setProperty('--return-scan-y',`${cue.scan*100}%`);
    document.documentElement.style.setProperty('--case-return-ui',String(cue.ui));
    if(elapsed>=PROJECT_RETURN_DURATION){panel.close();return;}
    returnFrame=requestAnimationFrame(tick);
  };
  returnFrame=requestAnimationFrame(tick);
}

function createPanel() {
  panel = document.createElement('dialog');
  panel.className = 'project-case';
  document.body.append(panel);
  loading = new ProjectLoading(panel, () => {
    if (!activeFrame) return;
    const id = activeFrame.dataset.projectId!;
    const section = activeFrame.dataset.section ?? '';
    const archive = activeFrame.dataset.archive === 'true';
    releaseFrame(activeFrame);
    activeFrame = undefined;
    openProject(id, section, archive);
  }, () => {
    const frame = activeFrame, signal = activeSignal;
    if (!frame || frame.dataset.loaded !== 'true') return;
    void loading.reveal(signal, true).then(() => {
      presentFrame(frame, signal);
    });
  }, closeProject);
  panel.addEventListener('cancel',event=>{event.preventDefault();closeProject();});
  panel.addEventListener('close', finishProjectClose);
  window.addEventListener('message', event => {
    if (!caseIsOpen() || event.origin !== location.origin || event.source !== activeFrame?.contentWindow) return;
    if (event.data?.type === 'design-terminal:close-project') closeProject();
    if (event.data?.type === 'design-terminal:case-ready' && activeFrame) {
      syncCaseDocument(activeFrame);
      syncCaseLanguage();
    }
    if(event.data?.type === 'design-terminal:case-language' && (event.data.language==='zh'||event.data.language==='en') && event.data.language!==currentLanguage())setTerminalLanguage(event.data.language);
    if (event.data?.type === 'design-terminal:open-project' && typeof event.data.projectId === 'string') {
      openProject(event.data.projectId, typeof event.data.section === 'string' ? event.data.section : '');
    }
  });
}

function releaseFrame(frame: HTMLIFrameElement) {
  interfaces.get(frame)?.destroy();
  interfaces.delete(frame);
  frames.delete(frame.dataset.projectId!);
  if (frame.contentDocument)
    frame.contentWindow?.dispatchEvent(new Event('design-terminal:dispose'));
  frame.remove();
}

// Documents linked within an open case keep the same frame and terminal chrome.
function syncCaseDocument(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument;
  const previous = interfaces.get(frame);
  if (previous?.document === doc) return;
  previous?.destroy();
  interfaces.delete(frame);
  if (!doc?.body || doc.getElementById('stage') || frame !== activeFrame ||
    frame.inert || panel?.dataset.casePhase !== 'open') return;
  // A registered companion page navigates inside the existing frame.
  // Keep the copyable terminal URL, retry target and language in sync.
  const route = historyProject();
  const project = getProject(frame.dataset.projectId);
  if (!isWallpaper && route && route.id === project?.id && project.archivePage && project.page) {
    const path = new URL(doc.URL).pathname;
    const archive = path === project.archivePage;
    if (archive || path === project.page || path === project.page.replace(/index\.html$/, '')) {
      const next = { id: route.id, archive, section: '' };
      frame.dataset.archive = String(archive);
      frame.dataset.section = '';
      const url = projectPageUrl(next.id, '', archive);
      if (url) history.replaceState({ ...history.state, terminalProject: next }, '', url);
    }
  }
  interfaces.set(frame, new ProjectInterface(frame, closeProject));
  syncCaseLanguage();
  presentFrame(frame, activeSignal);
}

function caseFrame(projectId: string, page: string, title: string) {
  if (!panel) createPanel();
  let frame = frames.get(projectId);
  if (!frame) {
    frame = document.createElement('iframe');
    frame.className = 'project-case-frame';
    frame.title = title;
    frame.dataset.projectId = projectId;
    frame.hidden = true;
    frame.inert = true;
    frame.src = page;
    frame.addEventListener('load', () => {
      frame!.dataset.loaded = 'true';
      syncCaseDocument(frame!);
    });
    frames.set(projectId, frame);
    panel!.append(frame);
  }
  return frame;
}

/** Open a registered case in the terminal while keeping a shareable URL. */
export function openProject(projectId: string, section = '', archive = false): boolean {
  const route = { id: projectId, section: sectionId(section), archive };
  if (!showProject(route)) return false;
  const url = projectPageUrl(route.id, route.section, archive);
  if (!isWallpaper && url && url !== location.pathname + location.search + location.hash) {
    // Switching within the same open panel keeps one entry for that visit.
    const method = historyProject() ? 'replaceState' : 'pushState';
    history[method]({ ...terminalState, terminalProject: route }, '', url);
  }
  return true;
}

function showProject({ id: projectId, section, archive = false }: ProjectRoute, restoring = false): boolean {
  finishProjectClose();
  if (panel?.dataset.casePhase === 'returning' && panel.open) return false;
  const project = getProject(projectId);
  const page = archive ? project?.archivePage : project?.page;
  if (!project || !page?.startsWith('/') || page.startsWith('//')) return false;
  const cached = frames.get(projectId);
  if (cached && cached.dataset.archive !== String(archive)) {
    releaseFrame(cached);
    if (activeFrame === cached) activeFrame = undefined;
  }
  if (!caseIsOpen()) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (caseIsOpen() && activeFrame?.dataset.projectId === projectId && activeFrame.dataset.section === section) {
    if (section && !restoring) scrollToSection(activeFrame);
    return true;
  }
  tellCase('pause');
  if (activeFrame && activeFrame.dataset.projectId !== projectId && getProject(activeFrame.dataset.projectId)?.releaseOnClose)
    releaseFrame(activeFrame);
  for (const frame of frames.values()) frame.hidden = true;
  const frame = caseFrame(project.id, archive ? projectPageUrl(projectId, section, true)! : page, project.title);
  frame.dataset.archive = String(archive);
  frame.hidden = false;
  frame.inert = true;
  frame.dataset.section = section;
  activeFrame = frame;
  const approach=!caseIsOpen() && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.classList.contains('cassette-showcase') && Boolean(document.querySelector('#three-scene canvas'));
  activeSignal = loading.begin(project, approach);
  siteNavigation.showProject(panel!, project, id => openProject(id), closeProject);
  document.documentElement.classList.add('case-open');
  if (!panel!.open) { closeCleaned = false; panel!.showModal(); }
  tellCase('resume');
  syncCaseLanguage();
  localize(panel!);
  void prepareProject(frame, activeSignal);
  panel!.focus({ preventScroll: true });
  return true;
}

function restoreProjectFromHistory() {
  const project = historyProject();
  if (!project) { closeProjectPanel(); return; }
  const language = new URLSearchParams(location.search).get('lang');
  if ((language === 'zh' || language === 'en') && language !== currentLanguage()) setTerminalLanguage(language);
  showProject(project, true);
}

if (!isWallpaper) window.addEventListener('popstate', restoreProjectFromHistory);

async function prepareProject(frame: HTMLIFrameElement, signal: AbortSignal) {
  const work = new AbortController();
  let pageReady = false;
  const cancel = () => work.abort();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    await bounded(waitForDocument(frame, work.signal), work.signal);
    if (signal.aborted || frame !== activeFrame) return;
    const doc = frame.contentDocument;
    if (!doc?.body || doc.getElementById('stage')) throw new Error('项目页面暂时无法打开，请重试。');
    pageReady = true;
    if (!interfaces.has(frame)) interfaces.set(frame, new ProjectInterface(frame, closeProject));
    tellCase('resume');
    syncCaseLanguage();
    loading.preparing();
    scrollToSection(frame);
    // Re-arm an entrance on a cached cover, preserving a reader's deeper position.
    const scrollRoot = doc.getElementById('scroller') ?? doc.scrollingElement;
    doc.documentElement.toggleAttribute('data-project-pending', (scrollRoot?.scrollTop ?? 0) <= 1);
    const images = [...doc.images].filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < (frame.contentWindow?.innerHeight ?? frame.clientHeight);
    });
    await bounded(Promise.all([
      doc.fonts.ready,
      ...images.map(image => image.decode().catch(() => undefined)),
      doc.body.hasAttribute('data-project-ready') ? Promise.resolve() : waitForModel(doc, work.signal),
      waitForProjectReady(doc, work.signal),
    ]), work.signal, () => {
      const progress=doc.body.dataset.projectLoadProgress;
      loading.progress(progress);
      return progress;
    });
    if (signal.aborted || frame !== activeFrame) return;
    await loading.reveal(signal);
    presentFrame(frame, signal);
  } catch (error) {
    if (signal.aborted || frame !== activeFrame) return;
    loading.fail(error instanceof Error ? error.message : '项目暂未准备完成，请重试。', pageReady);
  } finally {
    work.abort();
    signal.removeEventListener('abort', cancel);
  }
}
function presentFrame(frame: HTMLIFrameElement, signal: AbortSignal) {
  if (signal.aborted || frame !== activeFrame) return;
  frame.inert = false;
  const doc = interfaces.get(frame)?.document;
  const action = doc?.querySelector<HTMLAnchorElement>('a[data-project-toolbar-action][href]');
  const { toolbarZh: zh, toolbarEn: en, toolbarShortZh: shortZh, toolbarShortEn: shortEn } = action?.dataset ?? {};
  if (action && zh && en) {
    siteNavigation.setCaseAction({ zh, en, shortZh, shortEn, run: () => {
      if (frame === activeFrame && !frame.inert && frame.contentDocument === doc) action.click();
    } });
    doc?.documentElement.setAttribute('data-project-toolbar-docked', '');
  } else {
    siteNavigation.setCaseAction();
    doc?.documentElement.removeAttribute('data-project-toolbar-docked');
  }
  interfaces.get(frame)?.present();
  // The host may now attach before a slow module finishes evaluating. Re-send
  // visibility at presentation, when the project's message listeners exist.
  tellCase('resume');
  frame.contentWindow?.postMessage({ type: 'design-terminal:case-presented' }, location.origin);
  const active = document.activeElement;
  const caseFocus = doc?.activeElement;
  const needsFocus = active === panel || !panel?.contains(active);
  // After a route switch the frame can have focus without a focused element inside it.
  const frameHasNoFocusTarget = active === frame &&
    (!caseFocus || caseFocus === doc?.body || caseFocus === doc?.documentElement);
  const scroller = doc?.querySelector<HTMLElement>('#scroller[tabindex]');
  if (scroller && (needsFocus || frameHasNoFocusTarget)) scroller.focus({ preventScroll: true });
  else if (needsFocus) siteNavigation.focus();
}
function syncCaseLanguage() {
  const project = getProject(activeFrame?.dataset.projectId);
  if (project && panel) {
    panel.setAttribute('aria-label',t(`${project.title} 完整设计案例`,`${project.title} complete design case`));
  }
  if (activeFrame) interfaces.get(activeFrame)?.localize();
}
window.addEventListener('design-terminal:language', () => {
  syncCaseLanguage();
  const project = historyProject();
  if (isWallpaper || !project) return;
  const url = projectPageUrl(project.id, project.section, project.archive);
  if (url) history.replaceState(history.state, '', url);
});
document.addEventListener('visibilitychange', () => tellCase(document.hidden ? 'pause' : 'resume'));

function waitForDocument(frame: HTMLIFrameElement, signal: AbortSignal) {
  if (frame.dataset.loaded === 'true') return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearInterval(poll);
      frame.removeEventListener('load', loaded);
      frame.removeEventListener('error', failed);
      signal.removeEventListener('abort', aborted);
    };
    const loaded = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error('项目页面载入失败，请重试。')); };
    const aborted = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
    // A model preload delays window.load. Attach the host as soon as the DOM
    // exists so a slow model can report progress instead of timing out unseen.
    const poll = window.setInterval(() => {
      try {
        const doc = frame.contentDocument;
        if (doc?.body && doc.URL !== 'about:blank' && doc.readyState !== 'loading') loaded();
      } catch { /* The load/error events handle a non-local response. */ }
    }, 100);
    frame.addEventListener('load', loaded, { once: true });
    frame.addEventListener('error', failed, { once: true });
    signal.addEventListener('abort', aborted, { once: true });
    if (signal.aborted) aborted();
  });
}

/** Observe the existing 002 viewer without changing its model or case code. */
function waitForModel(doc: Document, signal: AbortSignal) {
  const status = doc.getElementById('statusText');
  const assembly = doc.querySelector<HTMLInputElement>('#assembly');
  if (!status || !assembly) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { observer.disconnect(); signal.removeEventListener('abort', aborted); };
    const aborted = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
    const check = () => {
      if (status.classList.contains('err') || /FAILED|ERROR/i.test(status.textContent ?? '')) {
        cleanup(); reject(new Error('三维模型暂未载入，可重试或先查看项目页面。'));
      } else if (!assembly.disabled && !/^(IDLE|LOADING)$/i.test(status.textContent?.trim() ?? '')) {
        cleanup(); resolve();
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class'] });
    signal.addEventListener('abort', aborted, { once: true });
    if (signal.aborted) aborted(); else check();
  });
}

function bounded<T>(work: Promise<T>, signal: AbortSignal, progress?: () => string | undefined): Promise<T> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let updated = started, previous = progress?.();
    const cleanup = () => { clearInterval(timer); signal.removeEventListener('abort', aborted); };
    const aborted = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
    const timer = window.setInterval(() => {
      const now = performance.now(), current = progress?.();
      if (current !== previous) { previous = current; updated = now; }
      // Preserve the stalled-resource guard, but let an active download finish.
      if (now - updated < 25000 && now - started < 120000) return;
      cleanup(); reject(new Error('载入用时较长，请重试或返回项目选择。'));
    }, 500);
    signal.addEventListener('abort', aborted, { once: true });
    work.then(value => { cleanup(); resolve(value); }, error => { cleanup(); reject(error); });
    if (signal.aborted) aborted();
  });
}

function scrollToSection(frame: HTMLIFrameElement) {
  if (frame.dataset.section) {
    frame.contentDocument?.getElementById(frame.dataset.section)?.scrollIntoView({ behavior: 'instant' });
  }
}

declare global {
  interface Window {
    DesignTerminal: { openProject: typeof openProject; closeProject: typeof closeProject };
  }
}
window.DesignTerminal = { openProject, closeProject };
