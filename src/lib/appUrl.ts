const KNOWN_SUBPATH = '/mast3r';

export function getAppBasePathname(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  const pathname = window.location.pathname || '/';
  if (pathname === KNOWN_SUBPATH || pathname.startsWith(`${KNOWN_SUBPATH}/`)) {
    return `${KNOWN_SUBPATH}/`;
  }
  if (pathname.endsWith('/')) {
    return pathname;
  }
  const lastSlash = pathname.lastIndexOf('/');
  if (lastSlash >= 0) {
    const lastSegment = pathname.slice(lastSlash + 1);
    if (lastSegment.includes('.')) {
      return pathname.slice(0, lastSlash + 1);
    }
  }
  return `${pathname}/`;
}

export function resolveAppPath(relativePath: string): string {
  const clean = relativePath.replace(/^\.?\//, '');
  if (typeof window === 'undefined') {
    return `./${clean}`;
  }
  return `${getAppBasePathname()}${clean}`;
}
