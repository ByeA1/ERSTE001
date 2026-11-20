import { defineConfig, type HtmlTagDescriptor } from "vite";
import { existsSync, readFileSync } from "node:fs";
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
const fallbackProjectLinks: HtmlTagDescriptor = {
  tag: 'noscript',
  injectTo: 'body-prepend',
  children: [{
    tag: 'nav',
    attrs: { 'aria-label': '项目档案 / Project archives' },
    children: registry.projects.flatMap(project => project.page?.startsWith('/') && !project.page.startsWith('//')
      ? [{ tag: 'p', children: [{ tag: 'a', attrs: { href: project.page }, children: project.title }] }]
      : []),
  }],
};
export default defineConfig(({ mode }) => ({
  base: mode === "wallpaper" ? "./" : "/",
  define: {
    __RHINE_MODELS__: JSON.stringify(Object.fromEntries(models.map(model => [model.key,model.fileName]))),
    __RHINE_NOVECENTO__: JSON.stringify(hasNovecento),
  },
  plugins: [...(mode === 'wallpaper' || mode === 'model-review' ? [] : [{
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
