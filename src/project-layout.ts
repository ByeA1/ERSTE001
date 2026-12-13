import { loopingMarkSvg, RhineLogoPlayer } from './rhine-logo';
import logoCss from './rhine-logo.css?inline';
import hostedCss from './project-hosted.css?inline';
import type { TerminalLanguage } from './navigation-language';

/** Same usable rectangle for embedded and top-level project documents. */
export function prepareProjectLayout(doc: Document, ...styles: string[]) {
  doc.documentElement.style.setProperty('--project-body-padding', getComputedStyle(doc.body).paddingTop);
  for (const main of doc.querySelectorAll<HTMLElement>('body > main')) {
    const computed = getComputedStyle(main);
    if (computed.position === 'fixed' && computed.top === '0px' && computed.bottom === '0px')
      main.dataset.projectFixedRoot = 'true';
  }
  doc.documentElement.dataset.projectHosted = 'true';
  const style = doc.createElement('style');
  style.dataset.terminalInterface = 'true';
  style.textContent = [logoCss, hostedCss, ...styles].join('\n');
  doc.head.append(style);
}

export function mountProjectLogos(doc: Document, players = new Map<SVGSVGElement, RhineLogoPlayer>(), active = true) {
  for (const [svg, player] of players)
    if (!doc.contains(svg)) {
      player.destroy();
      players.delete(svg);
    }
  doc.querySelectorAll<HTMLElement>("[data-rhine-logo]").forEach((host) => {
    if (!host.querySelector("svg.rhine-logo"))
      host.innerHTML = loopingMarkSvg;
  });
  doc.querySelectorAll<SVGSVGElement>("svg.rhine-logo").forEach((svg) => {
    if (players.has(svg)) return;
    const player = new RhineLogoPlayer(svg);
    players.set(svg, player);
    player.setActive(active);
  });
}

export function syncToolbarInset(doc: Document, bar: Element, frameTop = 0) {
  const bounds = bar.getBoundingClientRect();
  const inset = Math.max(0, Math.ceil(bounds.bottom - frameTop + 6));
  const top = Math.max(0, Math.floor(bounds.top - frameTop));
  const root = doc.documentElement;
  if (root.style.getPropertyValue('--project-toolbar-inset') === `${inset}px` &&
    root.style.getPropertyValue('--project-toolbar-top') === `${top}px`) return;
  root.style.setProperty('--project-toolbar-inset', `${inset}px`);
  root.style.setProperty('--project-toolbar-top', `${top}px`);
  doc.defaultView?.dispatchEvent(new Event('resize'));
}

export function localizeProject(doc: Document, language: TerminalLanguage) {
  // Keep legacy pages' own rich-content translator and renderer untouched.
  // All pages receive the same protocol; no project-ID branches are needed.
  doc.defaultView?.postMessage(
    { type: "design-terminal:case-language", language },
    location.origin,
  );
  const native = doc.querySelector<HTMLButtonElement>(
    `[data-language="${language}"]`,
  );
  if (native && native.getAttribute("aria-pressed") !== "true")
    native.click();
  if (!doc.querySelector("[data-i18n-page]")) {
    doc
      .querySelectorAll<HTMLElement>("[data-zh][data-en]")
      .forEach((node) => {
        const text = language === "zh" ? node.dataset.zh! : node.dataset.en!;
        if (node.textContent !== text) node.textContent = text;
      });
  }
  doc
    .querySelectorAll<HTMLElement>("[data-aria-zh][data-aria-en]")
    .forEach((node) =>
      node.setAttribute(
        "aria-label",
        language === "zh" ? node.dataset.ariaZh! : node.dataset.ariaEn!,
      ),
    );
  doc
    .querySelectorAll<HTMLElement>("[data-terminal-language]")
    .forEach((node) =>
      node.setAttribute(
        "aria-pressed",
        String(node.dataset.terminalLanguage === language),
      ),
    );
  doc.documentElement.lang = language === "zh" ? "zh-CN" : "en";
}
