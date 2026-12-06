import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const SSR_OUT_DIR = path.resolve(ROOT_DIR, '.ssr-tmp');
const DATASET_PATH = path.resolve(
  ROOT_DIR,
  'Data',
  'aaplibus_kmt_timetable.json',
);

const SITE_URL = (process.env.VITE_SITE_URL || 'https://aaplibus.in').replace(
  /\/+$/,
  '',
);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectHeadAndRoot(templateHtml, renderedHtml, seo) {
  const canonicalUrl = `${SITE_URL}${seo.canonicalPath}`;

  let html = templateHtml;

  // Replace existing title & base SEO tags cleanly
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  );
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`,
  );

  const extraHeadTags = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
  ];

  if (seo.structuredData) {
    extraHeadTags.push(
      `<script id="aaplibus-jsonld" type="application/ld+json">${JSON.stringify(seo.structuredData)}</script>`,
    );
  }

  html = html.replace('</head>', `  ${extraHeadTags.join('\n  ')}\n</head>`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${renderedHtml}</div>`,
  );

  return html;
}

function buildSitemapXml(urls, lastMod) {
  const entries = urls
    .map(
      ({ path: routePath, priority, changefreq }) => `  <url>
    <loc>${escapeHtml(`${SITE_URL}${routePath}`)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildRobotsTxt() {
  return `User-agent: *
Allow: /
Disallow: /settings

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

function syncServiceWorkerIndexRevision(distDir) {
  const swPath = path.join(distDir, 'sw.js');
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(swPath) || !fs.existsSync(indexPath)) return;

  const indexContent = fs.readFileSync(indexPath);
  const newRevision = crypto.createHash('md5').update(indexContent).digest('hex');
  const swContent = fs.readFileSync(swPath, 'utf-8');
  const updatedSw = swContent.replace(
    /(\{url:"index\.html",revision:")([a-f0-9]+)("\})/,
    `$1${newRevision}$3`,
  );
  fs.writeFileSync(swPath, updatedSw, 'utf-8');
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const templateHtml = fs.readFileSync(
    path.join(DIST_DIR, 'index.html'),
    'utf-8',
  );
  const rawJson = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf-8'));

  // Build SSR bundle cleanly into temporary directory
  await build({
    configFile: path.resolve(ROOT_DIR, 'vite.config.ts'),
    build: {
      ssr: path.resolve(ROOT_DIR, 'src/entry-server.tsx'),
      outDir: SSR_OUT_DIR,
      emptyOutDir: true,
    },
    logLevel: 'silent',
  });

  try {
    const serverEntryPath = path.join(SSR_OUT_DIR, 'entry-server.js');
    const { buildSsgDataset, renderRoute } = await import(
      pathToFileURL(serverEntryPath).href
    );

    const ssgData = buildSsgDataset(rawJson);

    const coreRoutes = [
      { path: '/', priority: '1.0', changefreq: 'weekly' },
      { path: '/find', priority: '0.9', changefreq: 'weekly' },
      { path: '/stops', priority: '0.9', changefreq: 'weekly' },
      { path: '/routes', priority: '0.8', changefreq: 'weekly' },
      { path: '/download', priority: '0.8', changefreq: 'monthly' },
      { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
      { path: '/terms', priority: '0.4', changefreq: 'yearly' },
    ];

    const stopRoutes = ssgData.stops.map((stop) => ({
      path: `/stops/${stop.stop_id}`,
      priority: '0.7',
      changefreq: 'monthly',
    }));

    const allIndexableRoutes = [...coreRoutes, ...stopRoutes];
    const renderOnlyRoutes = ['/settings'];

    // Pre-render all indexable + utility routes
    for (const routePath of [
      ...allIndexableRoutes.map((r) => r.path),
      ...renderOnlyRoutes,
    ]) {
      const { html, seo } = renderRoute(routePath, ssgData);
      const finalHtml = injectHeadAndRoot(templateHtml, html, seo);

      if (routePath === '/') {
        fs.writeFileSync(path.join(DIST_DIR, 'index.html'), finalHtml, 'utf-8');
      } else {
        const routeDir = path.join(DIST_DIR, routePath.replace(/^\/+/, ''));
        fs.mkdirSync(routeDir, { recursive: true });
        fs.writeFileSync(path.join(routeDir, 'index.html'), finalHtml, 'utf-8');
      }
    }

    // Pre-render custom 404.html
    const notFound = renderRoute('/404', ssgData);
    const notFoundHtml = injectHeadAndRoot(
      templateHtml,
      notFound.html,
      notFound.seo,
    );
    fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf-8');

    // Generate sitemap.xml and robots.txt
    const lastMod = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(
      path.join(DIST_DIR, 'sitemap.xml'),
      buildSitemapXml(allIndexableRoutes, lastMod),
      'utf-8',
    );
    fs.writeFileSync(
      path.join(DIST_DIR, 'robots.txt'),
      buildRobotsTxt(),
      'utf-8',
    );

    // Keep Workbox SW precache revision for index.html synchronized
    syncServiceWorkerIndexRevision(DIST_DIR);

    console.log(
      `SSG pre-rendered ${allIndexableRoutes.length + renderOnlyRoutes.length + 1} HTML routes (including ${stopRoutes.length} stop pages, 404.html, sitemap.xml, and robots.txt).`,
    );
  } finally {
    fs.rmSync(SSR_OUT_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('SSG prerender failed:', err);
  process.exit(1);
});
