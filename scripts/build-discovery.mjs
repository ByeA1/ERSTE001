import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin = 'https://www.zlf666.xyz';
const { projects, featuredProject } = JSON.parse(await readFile('content/projects.json', 'utf8'));
const pages = new Map([['/index.html', projects.find(p => p.id === featuredProject)?.cover]]);
for (const project of projects) {
  if (project.page) pages.set(project.page, project.cover);
  if (project.archivePage) pages.set(project.archivePage, project.cover);
}

const urls = [];
for (const [path, cover] of pages) {
  const file = resolve('dist', path.slice(1));
  const html = await readFile(file, 'utf8');
  const canonical = origin + path.replace(/index\.html$/, '');
  urls.push(canonical);
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  const summary = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1];
  if (!title || !summary) throw Error('Missing title or description: ' + path);
  const tags = [
    `<link rel="canonical" href="${canonical}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:title" content="${title.replaceAll('"', '&quot;')}">`,
    `<meta property="og:description" content="${summary}">`,
    ...(cover ? [`<meta property="og:image" content="${new URL(cover, origin).href}">`] : []),
  ];
  await writeFile(file, html.replace('</head>', () => tags.join('\n') + '\n</head>'));
}
await writeFile('dist/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(url => '  <url><loc>' + url + '</loc></url>'),
  '</urlset>', '',
].join('\n'));
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
