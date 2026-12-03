/**
 * Resolves direct download URLs for the latest release assets.
 *
 * Deliberately avoids `api.github.com`: that endpoint is rate limited to 60
 * requests/hour per IP for unauthenticated callers, which is easy to exhaust on
 * shared or CI egress addresses. Instead this follows the `/releases/latest`
 * redirect, which is plain github.com and not rate limited, to learn the current
 * tag, then derives each asset URL from the project's stable naming scheme.
 *
 * Release assets follow `Shotera-<version>-windows-x64<suffix>`, e.g. for v7.3.0:
 *   Shotera-7.3.0-windows-x64-setup.exe
 *   Shotera-7.3.0-windows-x64.msi
 *   Shotera-7.3.0-windows-x64-portable.7z
 *
 * This runs at build time only (the site is `output: 'static'`), so visitors
 * never touch GitHub metadata — their button href is a baked-in literal that
 * points straight at the asset. Every failure path falls back to the Releases
 * page, so the build never breaks and the buttons always stay usable.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Releases list page — also the fallback target when resolution fails. */
export const RELEASES_URL = 'https://github.com/mosuzo-studio/Shotera/releases';

/** Microsoft Store listing for the app. */
export const STORE_URL = 'https://apps.microsoft.com/detail/9n73ldhrmc8v';

const LATEST_RELEASE_URL = `${RELEASES_URL}/latest`;

const DOWNLOAD_BASE = `${RELEASES_URL}/download`;

const FETCH_TIMEOUT_MS = 8000;

/** Shown in copy when the release lookup fails; bump alongside real releases. */
const FALLBACK_DISPLAY_VERSION = '7.9.3';

/** Asset kinds exposed on the site, in the order they should be offered. */
const ASSET_SUFFIXES = {
  setup: '-windows-x64-setup.exe',
  msi: '-windows-x64.msi',
  portable: '-windows-x64-portable.7z',
} as const;

export type AssetKind = keyof typeof ASSET_SUFFIXES;

/** Lite-edition assets carry a `-Lite` marker before the platform suffix. */
const LITE_ASSET_SUFFIXES = Object.fromEntries(
  Object.entries(ASSET_SUFFIXES).map(([kind, suffix]) => [kind, `-Lite${suffix}`])
) as Record<AssetKind, string>;

export interface ReleaseDownloads {
  /** Release tag, e.g. `v7.3.0`; null when it could not be resolved. */
  tag: string | null;
  /** Version without the leading `v`, e.g. `7.3.0`; null when unresolved. */
  version: string | null;
  /** Direct asset URLs, falling back to the Releases page when unresolved. */
  urls: Record<AssetKind, string>;
  /** Direct asset URLs for the Lite edition, same fallback behaviour. */
  liteUrls: Record<AssetKind, string>;
  /** True when `urls` are real asset links rather than the fallback page. */
  resolved: boolean;
}

const FALLBACK: ReleaseDownloads = {
  tag: null,
  version: null,
  urls: { setup: RELEASES_URL, msi: RELEASES_URL, portable: RELEASES_URL },
  liteUrls: { setup: RELEASES_URL, msi: RELEASES_URL, portable: RELEASES_URL },
  resolved: false,
};

/** Extracts `v7.3.0` from `.../releases/tag/v7.3.0`. */
const tagFromLocation = (location: string): string | null => {
  const match = /\/releases\/tag\/([^/?#]+)/.exec(location);
  return match ? decodeURIComponent(match[1]) : null;
};

const buildAssetUrl = (tag: string, version: string, suffix: string): string =>
  `${DOWNLOAD_BASE}/${encodeURIComponent(tag)}/Shotera-${version}${suffix}`;

const buildUrls = (tag: string, version: string, suffixes: Record<AssetKind, string>): Record<AssetKind, string> =>
  Object.fromEntries(
    Object.entries(suffixes).map(([kind, suffix]) => [kind, buildAssetUrl(tag, version, suffix)])
  ) as Record<AssetKind, string>;

/**
 * Node's `fetch` ignores the usual proxy env vars, so on a build machine that
 * reaches GitHub through a proxy the lookup would time out and every button
 * would fall back to the Releases page. When a proxy is configured, route the
 * lookup through it; without undici installed, keep going direct.
 */
const installProxyDispatcher = async (): Promise<void> => {
  const proxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (!proxy) return;

  try {
    const { ProxyAgent, setGlobalDispatcher } = await import('undici');
    setGlobalDispatcher(new ProxyAgent(proxy));
    console.info(`[download] Routing the release lookup through ${proxy}.`);
  } catch {
    console.warn(`[download] ${proxy} is set but undici is unavailable; trying a direct connection.`);
  }
};

const resolveLatestRelease = async (): Promise<ReleaseDownloads> => {
  // `manual` keeps the 302 so the tag can be read from Location without
  // downloading the release page itself.
  const response = await fetch(LATEST_RELEASE_URL, {
    redirect: 'manual',
    headers: { 'User-Agent': 'shotera-site-build' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  const location = response.headers.get('location');

  if (!location) {
    console.warn(
      `[download] /releases/latest did not redirect (status ${response.status}); linking to the Releases page instead.`
    );
    return FALLBACK;
  }

  const tag = tagFromLocation(location);

  if (!tag) {
    console.warn(`[download] Could not read a release tag from "${location}"; linking to the Releases page instead.`);
    return FALLBACK;
  }

  const version = tag.replace(/^v/i, '');
  console.info(`[download] Resolved release ${tag}; linking assets for ${version}.`);

  return {
    tag,
    version,
    urls: buildUrls(tag, version, ASSET_SUFFIXES),
    liteUrls: buildUrls(tag, version, LITE_ASSET_SUFFIXES),
    resolved: true,
  };
};

const fetchLatestRelease = async (): Promise<ReleaseDownloads> => {
  await installProxyDispatcher();

  let lastReason = 'unknown error';

  // Two attempts: a single timeout on a slow network should not cost the
  // buttons their direct asset links.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await resolveLatestRelease();
    } catch (error) {
      lastReason = error instanceof Error ? error.message : String(error);
    }
  }

  console.warn(
    `[download] Could not resolve the latest release (${lastReason}); linking to the Releases page instead.`
  );
  return FALLBACK;
};

/** Build-time cache: resolved once, not once per page. */
let cached: Promise<ReleaseDownloads> | null = null;

/** Latest release metadata and asset URLs, resolved once per build. */
export const getReleaseDownloads = (): Promise<ReleaseDownloads> => {
  cached ??= fetchLatestRelease();
  return cached;
};

/**
 * Last download total that resolved, kept in the repo so a lookup that times
 * out or hits the rate limit still shows a real number. The build refreshes
 * this file whenever the API answers.
 */
/* Resolved from the project root: the module is bundled during a build, so
   import.meta.url would point into dist instead of the source tree. */
const COUNT_CACHE_PATH = resolve(process.cwd(), 'src/data/download-count.json');

interface DownloadCountCache {
  total: number;
  fetchedAt: string;
}

const readCountCache = (): DownloadCountCache | null => {
  try {
    const parsed = JSON.parse(readFileSync(COUNT_CACHE_PATH, 'utf8')) as Partial<DownloadCountCache>;
    return typeof parsed.total === 'number' ? { total: parsed.total, fetchedAt: parsed.fetchedAt ?? '' } : null;
  } catch {
    return null;
  }
};

const writeCountCache = (total: number): void => {
  try {
    const previous = readCountCache();
    if (previous?.total === total) return;
    writeFileSync(
      COUNT_CACHE_PATH,
      `${JSON.stringify({ total, fetchedAt: new Date().toISOString() }, null, 2)}\n`,
      'utf8'
    );
    console.info(`[download] Cached the download total ${previous?.total ?? '—'} → ${total}.`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[download] Could not cache the download total (${reason}).`);
  }
};

/** One page is enough while the project stays under 100 releases. */
const RELEASES_API_URL = 'https://api.github.com/repos/mosuzo-studio/Shotera/releases?per_page=100';

interface ReleaseAsset {
  name?: string;
  download_count?: number;
}

interface Release {
  assets?: ReleaseAsset[];
}

/** Every asset download GitHub reports, packages and updater metadata alike. */
const sumDownloads = (releases: Release[]): number =>
  releases.reduce(
    (total, release) => total + (release.assets ?? []).reduce((sum, asset) => sum + (asset.download_count ?? 0), 0),
    0
  );

const fetchTotalDownloads = async (): Promise<number> => {
  await installProxyDispatcher();

  const response = await fetch(RELEASES_API_URL, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'shotera-site-build' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`status ${response.status}`);

  const total = sumDownloads((await response.json()) as Release[]);
  if (!total) throw new Error('no downloads in the response');

  writeCountCache(total);

  return total;
};

let cachedDownloads: Promise<number | null> | null = null;

/**
 * Total downloads GitHub reports across every release. The site is static, so
 * this is the number the build bakes in; the homepage refreshes it from the
 * same endpoint in the visitor's browser. A failed lookup falls back to the
 * last cached value, and to nothing when there is no cache to fall back to.
 */
export const getTotalDownloads = (): Promise<number | null> => {
  cachedDownloads ??= fetchTotalDownloads().catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : String(error);
    const cached = readCountCache();
    console.warn(
      `[download] Could not read the download totals (${reason}); using the last cached count${
        cached ? ` (${cached.total})` : ' — none cached yet'
      }.`
    );
    return cached?.total ?? null;
  });
  return cachedDownloads;
};

/**
 * Direct download URL for the latest Windows x64 `.exe` installer.
 * Resolves to {@link RELEASES_URL} when the asset cannot be determined.
 */
export const getSetupDownloadUrl = async (): Promise<string> => (await getReleaseDownloads()).urls.setup;

/** Package links for the homepage, with the last published site release as a build-time fallback. */
export const getHomepageDownloadLinks = async () => {
  const { resolved, tag, urls } = await getReleaseDownloads();
  if (resolved && tag) return { tag, urls };

  const fallbackTag = `v${FALLBACK_DISPLAY_VERSION}`;
  return { tag: fallbackTag, urls: buildUrls(fallbackTag, FALLBACK_DISPLAY_VERSION, ASSET_SUFFIXES) };
};

/**
 * Latest release version for display, e.g. `7.3.1`.
 *
 * Callers interpolate this into copy that already supplies the surrounding
 * `v` and `+`, so this returns the bare number. Falls back to the last known
 * release when the lookup fails, keeping the announcement readable offline.
 */
export const getLatestVersion = async (): Promise<string> => {
  const { version } = await getReleaseDownloads();
  return version ?? FALLBACK_DISPLAY_VERSION;
};
