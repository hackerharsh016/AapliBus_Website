export function getSiteUrl(): string;
export function buildSitemapXml(
  urls: Array<{ path: string; priority: string; changefreq: string }>,
  lastMod: string,
  siteUrl?: string,
): string;
export function buildRobotsTxt(siteUrl?: string): string;
export function generateDevSeoFiles(rootDir?: string): {
  sitemapXml: string;
  robotsTxt: string;
};
export function getCoreSitemapRoutes(): Array<{
  path: string;
  priority: string;
  changefreq: string;
}>;
export function getStopSitemapRoutesFromDataset(datasetPath: string): Array<{
  path: string;
  priority: string;
  changefreq: string;
}>;
