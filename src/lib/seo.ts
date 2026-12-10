import * as React from 'react';
import type { BusStopRecord } from '@/db/types';

export const DEFAULT_SITE_URL = 'https://aaplibus.in';

export function getSiteUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_SITE_URL === 'string'
      ? import.meta.env.VITE_SITE_URL.trim()
      : '';
  const raw = envUrl || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  robots: string;
  ogType: 'website' | 'article';
  structuredData?: Record<string, unknown>;
}

export interface StopSeoContext {
  stop: BusStopRecord;
  routeCount: number;
  departureCount: number;
}

export function getRouteSeoMetadata(
  pathname: string,
  stopContext?: StopSeoContext | null,
): SeoMetadata {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const normalizedPath = cleanPath.toLowerCase();
  const siteUrl = getSiteUrl();

  if (normalizedPath === '/') {
    return {
      title: 'AapliBus — Kolhapur KMT Bus Timetable, Stops & Routes',
      description:
        'Find Kolhapur Municipal Transport (KMT) bus schedules, search boarding stops in English and Marathi, explore routes, and access offline departure timings.',
      canonicalPath: '/',
      robots: 'index, follow',
      ogType: 'website',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'AapliBus',
        url: `${siteUrl}/`,
        applicationCategory: 'TravelApplication',
        operatingSystem: 'Web, Android',
        areaServed: {
          '@type': 'City',
          name: 'Kolhapur',
        },
        description:
          'Offline-first Kolhapur Municipal Transport (KMT) bus timetable, stop directory, and route explorer.',
      },
    };
  }

  if (normalizedPath === '/find') {
    return {
      title: 'Find a Bus — Search KMT Departure Timings | AapliBus',
      description:
        'Search scheduled Kolhapur KMT bus departures by boarding stop, destination, and time of day in English or Marathi.',
      canonicalPath: '/find/',
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  if (normalizedPath === '/stops') {
    return {
      title: 'KMT Bus Stops in Kolhapur (58 Stop Records) | AapliBus',
      description:
        'Browse all 58 Kolhapur Municipal Transport (KMT) boarding bus stops in English and Marathi with destination counts and scheduled departure timetables.',
      canonicalPath: '/stops/',
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  if (normalizedPath.startsWith('/stops/')) {
    const stopId = decodeURIComponent(cleanPath.slice('/stops/'.length));
    if (stopContext) {
      const { stop, routeCount, departureCount } = stopContext;
      const canonicalStopPath = `/stops/${stop.stop_id.toLowerCase()}/`;
      return {
        title: `${stop.stop_name_english} (${stop.stop_name_marathi}) — KMT Bus Timetable | AapliBus`,
        description: `View scheduled KMT bus departures from ${stop.stop_name_english} (${stop.stop_name_marathi}) in Kolhapur: ${routeCount} destinations and ${departureCount} daily scheduled timings.`,
        canonicalPath: canonicalStopPath,
        robots: 'index, follow',
        ogType: 'website',
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'BusStop',
          name: stop.stop_name_english,
          alternateName: stop.stop_name_marathi,
          identifier: stop.stop_id,
          url: `${siteUrl}${canonicalStopPath}`,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Kolhapur',
            addressRegion: 'MH',
            addressCountry: 'IN',
          },
        },
      };
    }

    return {
      title: `Bus Stop ${stopId} — KMT Timetable | AapliBus`,
      description: `Scheduled Kolhapur Municipal Transport (KMT) destinations and departure timings for stop ${stopId}.`,
      canonicalPath: `/stops/${stopId.toLowerCase()}/`,
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  if (normalizedPath === '/routes') {
    return {
      title: 'KMT Route & Destination Explorer — Kolhapur | AapliBus',
      description:
        'Explore KMT bus destinations across Kolhapur, inspect boarding stops serving each destination, and check scheduled departure windows.',
      canonicalPath: '/routes/',
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  if (normalizedPath === '/download') {
    return {
      title: 'Download AapliBus Android APK — Offline KMT Timetable App',
      description:
        'Download the official AapliBus Android APK for offline access to Kolhapur KMT bus schedules, stops, and route timings with step-by-step installation instructions.',
      canonicalPath: '/download/',
      robots: 'index, follow',
      ogType: 'website',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'AapliBus',
        operatingSystem: 'Android',
        applicationCategory: 'TravelApplication',
        url: `${siteUrl}/download/`,
        downloadUrl: `${siteUrl}/apk/AapliBus.apk`,
        fileSize: '18.0 MB',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
      },
    };
  }

  if (normalizedPath === '/settings') {
    return {
      title: 'Settings — Language, Theme & Offline Dataset | AapliBus',
      description:
        'Configure English or Marathi language, Light/Dark/System theme, reduced-blur performance mode, and verify local KMT timetable storage.',
      canonicalPath: '/settings/',
      robots: 'noindex, follow',
      ogType: 'website',
    };
  }

  if (normalizedPath === '/privacy') {
    return {
      title: 'Privacy Policy | AapliBus',
      description:
        'Read how AapliBus handles local timetable storage, optional device location permissions, and offline preferences with zero user tracking.',
      canonicalPath: '/privacy/',
      robots: 'index, follow',
      ogType: 'article',
    };
  }

  if (normalizedPath === '/terms') {
    return {
      title: 'Terms & Conditions | AapliBus',
      description:
        'Review the terms and conditions for using AapliBus Kolhapur KMT scheduled timetable information, web app, and Android APK.',
      canonicalPath: '/terms/',
      robots: 'index, follow',
      ogType: 'article',
    };
  }

  return {
    title: 'Page Not Found (404) | AapliBus',
    description:
      'The requested page could not be found on AapliBus. Browse Kolhapur KMT bus stops, routes, or search scheduled departures.',
    canonicalPath: cleanPath,
    robots: 'noindex, nofollow',
    ogType: 'website',
  };
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string,
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string | null): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  if (!url) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertJsonLd(data?: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  const existing = document.head.querySelector<HTMLScriptElement>(
    'script#aaplibus-jsonld',
  );
  if (!data) {
    existing?.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.id = 'aaplibus-jsonld';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function usePageSeo(
  pathname: string,
  stopContext?: StopSeoContext | null,
  options?: { enabled?: boolean },
): void {
  const enabled = options?.enabled ?? true;
  React.useEffect(() => {
    if (!enabled) return;
    const seo = getRouteSeoMetadata(pathname, stopContext);
    const siteUrl = getSiteUrl();
    const canonicalUrl = `${siteUrl}${seo.canonicalPath}`;
    const shouldEmitCanonical = seo.robots !== 'noindex, nofollow';

    document.title = seo.title;
    upsertMetaTag('name', 'description', seo.description);
    upsertMetaTag('name', 'robots', seo.robots);
    upsertCanonical(shouldEmitCanonical ? canonicalUrl : null);
    upsertMetaTag('property', 'og:title', seo.title);
    upsertMetaTag('property', 'og:description', seo.description);
    upsertMetaTag('property', 'og:type', seo.ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:site_name', 'AapliBus');
    upsertMetaTag('name', 'twitter:card', 'summary');
    upsertMetaTag('name', 'twitter:title', seo.title);
    upsertMetaTag('name', 'twitter:description', seo.description);
    upsertJsonLd(seo.structuredData);
  }, [pathname, stopContext, enabled]);
}
