import { BUILD_VERSION } from './build-version.generated';

interface VersionManifest {
    version: string;
    generatedAt: string;
}

const APP_VERSION_STORAGE_KEY = 'appBuildVersion';
const CACHE_BUSTER_QUERY_PARAM = 'appv';
const SIDEBAR_RECOVERY_STORAGE_KEY = 'sidebar-lazy-route-recovery';

async function fetchLatestVersion(): Promise<VersionManifest | null> {
    try {
        const url = new URL('version.json', window.location.origin + '/');
        url.searchParams.set('t', Date.now().toString());

        const response = await fetch(url.toString(), {
            cache: 'no-store',
            headers: {
                'Cache-Control': 'no-cache'
            }
        });

        if (!response.ok) {
            return null;
        }

        return (await response.json()) as VersionManifest;
    } catch (error) {
        console.warn('Unable to fetch latest app version.', error);
        return null;
    }
}

async function clearBrowserCaches(): Promise<void> {
    if (!('caches' in window)) {
        return;
    }

    try {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    } catch (error) {
        console.warn('Unable to clear browser caches.', error);
    }
}

function replaceUrlWithoutCacheBuster(version: string): void {
    const currentUrl = new URL(window.location.href);

    if (currentUrl.searchParams.get(CACHE_BUSTER_QUERY_PARAM) !== version) {
        return;
    }

    currentUrl.searchParams.delete(CACHE_BUSTER_QUERY_PARAM);
    window.history.replaceState({}, document.title, currentUrl.toString());
}

function persistVersion(version: string): void {
    localStorage.setItem(APP_VERSION_STORAGE_KEY, version);
}

function isSidebarRecoveryInProgress(): boolean {
    try {
        return Boolean(sessionStorage.getItem(SIDEBAR_RECOVERY_STORAGE_KEY));
    } catch {
        return false;
    }
}

function getCacheBustedUrl(path: string): string {
    const targetUrl = new URL(path, window.location.origin);
    targetUrl.searchParams.set(CACHE_BUSTER_QUERY_PARAM, BUILD_VERSION);
    return targetUrl.toString();
}

export async function ensureLatestAppVersion(): Promise<boolean> {
    const latestVersion = await fetchLatestVersion();

    if (!latestVersion?.version) {
        persistVersion(BUILD_VERSION);
        return true;
    }

    const currentUrl = new URL(window.location.href);
    const currentCacheBuster = currentUrl.searchParams.get(CACHE_BUSTER_QUERY_PARAM);
    const isRecoveringLazyRoute = isSidebarRecoveryInProgress();

    if (latestVersion.version !== BUILD_VERSION && currentCacheBuster !== latestVersion.version) {
        if (isRecoveringLazyRoute) {
            persistVersion(latestVersion.version);
            return true;
        }

        persistVersion(latestVersion.version);
        await clearBrowserCaches();
        currentUrl.searchParams.set(CACHE_BUSTER_QUERY_PARAM, latestVersion.version);
        window.location.replace(currentUrl.toString());
        return false;
    }

    persistVersion(latestVersion.version);
    replaceUrlWithoutCacheBuster(latestVersion.version);
    return true;
}

export function hardNavigateTo(path: string): void {
    window.location.assign(getCacheBustedUrl(path));
}
