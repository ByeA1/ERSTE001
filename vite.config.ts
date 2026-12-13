import { defineConfig, type HtmlTagDescriptor } from "vite";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import registry from "./content/projects.json";

// Keep Blender's stable source/export paths, while production URLs identify
// exact bytes and can be cached without revalidation across deployments.
const models = ["archive-cassette", "archive-assembly"].map(name => {
  const source = readFileSync(`public/assets/${name}.glb`);
  const hash = createHash("sha256").update(source).digest("hex").slice(0,16);
  return { key:`assets/${name}.glb`, fileName:`assets/${name}.${hash}.glb`, source };
});
const hasNovecento = ["Normal", "DemiBold", "Bold"].every(weight =>
  existsSync(`public/fonts/novecento/webFonts/NovecentoSansWide${weight}/font.woff2`),
);
// Keep the original MiSans files, weights and codepoint mapping. Only send
// declarations for characters the terminal can display. New copy, including
// registered projects, is picked up on every build. Free text uses the system
// fallback stack for characters outside the published catalogue.
function terminalFonts() {
  const chars = new Set<number>();
  for (const folder of ['src', 'content']) {
    for (const file of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(?:[cm]?[jt]s|json|css)$/.test(file) || file === 'fonts.css') continue;
      const source = readFileSync(folder + '/' + file, 'utf8');
      for (const char of source) chars.add(char.codePointAt(0)!);
    }
  }
  const rules = readFileSync('src/fonts.css', 'utf8');
  return rules.replace(/@font-face\{[^}]*unicode-range:([^}]+)\}/g, (rule, ranges: string) => {
    const used = ranges.split(',').filter(range => {
      const [start, end = start] = range.slice(2).split('-').map(hex => parseInt(hex, 16));
      if (!/^U\+[\da-f]+(?:-[\da-f]+)?$/i.test(range)) throw Error('Unexpected font range: ' + range);
      if (start < 0x250) return true;
      for (let cp = start; cp <= end; cp++) if (chars.has(cp)) return true;
      return false;
    });
    return used.length ? rule.replace(ranges, used.join(',')) : '';
  });
}

// Case HTML is served from public/ and bypasses Vite's transformIndexHtml.
// Install the same navigation entry for every registered page, including archives.
const casePages = new Set(registry.projects.flatMap(p => [p.page, p.archivePage])
  .filter((path): path is string => !!path?.startsWith('/cases/') && path.endsWith('.html')));
function withProjectNavigation(html: string, src: string) {
  return html.replace('</head>', `<script type="module" blocking="render" src="${src}"></script>\n</head>`);
}

const fallbackProjectLinks: HtmlTagDescriptor = {
  tag: 'noscript',
  injectTo: 'body-prepend',
  children: [{
    tag: 'nav',
    attrs: { 'aria-label': '项目档案 / Project archives' },
    children: registry.projects.flatMap(project => project.page?.startsWith('/') && !project.page.startsWith('//')
      ? [project.page, project.archivePage].flatMap((href, i) => href
          ? [{ tag: 'p', children: [{ tag: 'a', attrs: { href }, children: project.title + (i ? ' · 工程档案 / Engineering archive' : '') }] }]
          : [])
      : []),
  }],
};
export default defineConfig(({ mode }) => ({
  base: mode === "wallpaper" ? "./" : "/",
  define: {
    __RHINE_MODELS__: JSON.stringify(Object.fromEntries(models.map(model => [model.key,model.fileName]))),
    __RHINE_NOVECENTO__: JSON.stringify(hasNovecento),
  },
  plugins: [{
    name: 'standalone-project-navigation',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0].replace(/\/$/, '/index.html');
        if (!path || !casePages.has(path)) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(withProjectNavigation(readFileSync('public' + path, 'utf8'), '/src/standalone-navigation.ts'));
      });
    },
    writeBundle({ dir }) {
      if (!dir || mode !== 'production') return;
      for (const path of casePages) {
        const file = dir + path;
        writeFileSync(file, withProjectNavigation(readFileSync(file, 'utf8'), '/cases/shared/toolbar.js'));
      }
    },
  }, {
    name: 'terminal-font-ranges', apply: 'build', enforce: 'pre',
    transform(css, id) {
      if (mode !== 'production' || !id.replaceAll('\\', '/').endsWith('/src/style.css')) return;
      return css.replace('@import "./fonts.css";', terminalFonts);
    },
  }, ...(mode === 'wallpaper' || mode === 'model-review' ? [] : [{
    name: 'terminal-project-links',
    transformIndexHtml: () => [fallbackProjectLinks],
  }]), {
    name: "versioned-model-assets", apply: "build",
    buildStart() { for (const model of models) this.emitFile({type:"asset",fileName:model.fileName,source:model.source}); },
    transformIndexHtml() {
      if(mode==='wallpaper'||mode==='model-review')return [];
      return [{tag:'link',attrs:{rel:'preload',as:'fetch',crossorigin:'anonymous',
        href:`/${models[0].fileName}`},injectTo:'head' as const}];
    },
  }, ...(mode === "wallpaper" ? [{
    name: "wallpaper-host",
    transformIndexHtml(html: string) {
      return { html: html.replace(/\s*<link rel="manifest"[^>]*>/, ""), tags: [{
        tag: "script", children: readFileSync("wallpaper/host.js", "utf8"), injectTo: "head-prepend" as const,
      }] };
    },
  }] : [])],
}));
