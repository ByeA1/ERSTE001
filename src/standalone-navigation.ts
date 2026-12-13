import { projects, getProject, type ProjectDefinition } from './projects';
import { currentLanguage, useLanguage } from './navigation-language';
import { localizeProject, mountProjectLogos, prepareProjectLayout, syncToolbarInset } from './project-layout';
import { SiteNavigation } from './site-navigation';
import languageCss from './navigation-language.css?inline';
import navCss from './site-navigation.css?inline';
import commandCss from './action-buttons.css?inline';

function mountNavigation(project: ProjectDefinition) {
  const requested = new URL(location.href).searchParams.get('lang');
  if (requested === 'zh' || requested === 'en') useLanguage(requested);

  const panel = document.createElement('div');
  panel.className = 'project-case standalone-navigation';
  panel.dataset.casePhase = 'open';
  const navigation = new SiteNavigation();
  navigation.showProject(panel, project, id => {
    const path = getProject(id)?.page;
    if (!path) return;
    const url = new URL(path, location.origin);
    url.searchParams.set('lang', currentLanguage());
    location.assign(url.href);
  }, () => {
    const url = new URL('/', location.origin);
    url.searchParams.set('returnProject', project.id);
    url.searchParams.set('lang', currentLanguage());
    location.assign(url.href);
  });

  prepareProjectLayout(document, languageCss, navCss, commandCss);
  mountProjectLogos(document);
  document.body.prepend(panel);
  navigation.dockAction(document);

  const sync = () => syncToolbarInset(document, navigation.root);
  sync();
  new ResizeObserver(sync).observe(navigation.root);
  window.addEventListener('resize', sync);

  // Let the project's own modules register their language handlers first.
  const applyLanguage = () => localizeProject(document, currentLanguage());
  if (document.readyState === 'complete') applyLanguage();
  else document.addEventListener('DOMContentLoaded', applyLanguage, { once: true });
  navigation.root.addEventListener('click', event => {
    const control = (event.target as Element).closest<HTMLElement>('[data-terminal-language]');
    const next = control?.dataset.terminalLanguage;
    if (next !== 'en' && next !== 'zh') return;
    useLanguage(next);
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(history.state, '', url);
    window.dispatchEvent(new Event('design-terminal:language'));
    applyLanguage();
  });
}

// Embedded documents already have a toolbar in the parent terminal.
if (window === window.top) {
  const path = location.pathname.replace(/\/$/, '/index.html');
  const project = projects.find(item => item.page === path || item.archivePage === path);
  if (project) mountNavigation(project);
}
