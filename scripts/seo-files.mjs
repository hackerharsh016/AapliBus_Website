import fs from 'node:fs';
import path from 'node:path';

export function getSiteUrl() {
  return (process.env.VITE_SITE_URL || 'https://aaplibus.in').replace(
    /\/+$/,
    '',
  );
}

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function getCoreSitemapRoutes() {
  return [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/find/', priority: '0.9', changefreq: 'weekly' },
    { path: '/stops/', priority: '0.9', changefreq: 'weekly' },
    { path: '/routes/', priority: '0.8', changefreq: 'weekly' },
    { path: '/download/', priority: '0.8', changefreq: 'monthly' },
    { path: '/privacy/', priority: '0.4', changefreq: 'yearly' },
    { path: '/terms/', priority: '0.4', changefreq: 'yearly' },
  ];
}

export function getStopSitemapRoutesFromDataset(datasetPath) {
  const rawJson = JSON.parse(fs.readFileSync(datasetPath, 'utf-8'));
  return (rawJson.bus_stops || []).map((stop) => ({
    path: `/stops/${stop.stop_id.toLowerCase()}/`,
    priority: '0.7',
    changefreq: 'monthly',
  }));
}

export function buildSitemapXml(urls, lastMod, siteUrl = getSiteUrl()) {
  const entries = urls
    .map(
      ({ path: routePath, priority, changefreq }) => `  <url>
    <loc>${escapeXml(`${siteUrl}${routePath}`)}</loc>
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

export function buildRobotsTxt(siteUrl = getSiteUrl()) {
  return `User-agent: *
Allow: /
Disallow: /settings

Sitemap: ${siteUrl}/sitemap.xml
`;
}

export function generateDevSeoFiles(rootDir = process.cwd()) {
  const datasetPath = path.resolve(
    rootDir,
    'Data',
    'aaplibus_kmt_timetable.json',
  );
  const urls = [
    ...getCoreSitemapRoutes(),
    ...getStopSitemapRoutesFromDataset(datasetPath),
  ];
  const lastMod = new Date().toISOString().slice(0, 10);
  return {
    sitemapXml: buildSitemapXml(urls, lastMod),
    robotsTxt: buildRobotsTxt(),
  };
}
