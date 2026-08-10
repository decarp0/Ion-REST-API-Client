export interface Cookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expiresAt?: number;
  secure: boolean;
  httpOnly: boolean;
}

function defaultPath(url: URL): string {
  const path = url.pathname;
  if (!path || path === "/") return "/";
  return `${path.slice(0, path.lastIndexOf("/")) || "/"}`;
}

function domainMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function pathMatches(requestPath: string, cookiePath: string): boolean {
  return requestPath === cookiePath ||
    requestPath.startsWith(`${cookiePath.replace(/\/$/, "")}/`);
}

function parseSetCookie(header: string, url: URL): Cookie | undefined {
  const parts = header.split(";").map((part) => part.trim());
  const separator = parts[0]?.indexOf("=");
  if (separator === undefined || separator <= 0) return undefined;
  const attributes = new Map(parts.slice(1).map((part) => {
    const index = part.indexOf("=");
    return [part.slice(0, index < 0 ? part.length : index).toLowerCase(), index < 0 ? "" : part.slice(index + 1)];
  }));
  const domain = (attributes.get("domain") || url.hostname).replace(/^\./, "").toLowerCase();
  if (!domainMatches(url.hostname, domain)) return undefined;
  const maxAge = Number(attributes.get("max-age"));
  const expires = attributes.get("expires");
  const expiresAt = Number.isFinite(maxAge)
    ? Date.now() + maxAge * 1000
    : expires
      ? Date.parse(expires)
      : undefined;
  return {
    name: parts[0].slice(0, separator),
    value: parts[0].slice(separator + 1),
    domain,
    path: attributes.get("path") || defaultPath(url),
    expiresAt,
    secure: attributes.has("secure"),
    httpOnly: attributes.has("httponly"),
  };
}

export class CookieJar {
  private cookies: Cookie[] = [];

  getAll(): Cookie[] {
    return this.cookies.map((cookie) => ({ ...cookie }));
  }

  setFromResponse(url: string, setCookieHeaders: string[]): void {
    const parsedUrl = new URL(url);
    for (const header of setCookieHeaders) {
      const cookie = parseSetCookie(header, parsedUrl);
      if (!cookie) continue;
      this.cookies = this.cookies.filter(
        (existing) => !(existing.name === cookie.name && existing.domain === cookie.domain && existing.path === cookie.path),
      );
      if (!cookie.expiresAt || cookie.expiresAt > Date.now()) this.cookies.push(cookie);
    }
    this.removeExpired();
  }

  headerForRequest(url: string): string {
    const parsedUrl = new URL(url);
    this.removeExpired();
    return this.cookies
      .filter((cookie) =>
        domainMatches(parsedUrl.hostname, cookie.domain) &&
        pathMatches(parsedUrl.pathname, cookie.path) &&
        (!cookie.secure || parsedUrl.protocol === "https:"),
      )
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");
  }

  remove(name: string, domain: string, path: string): void {
    this.cookies = this.cookies.filter(
      (cookie) => !(cookie.name === name && cookie.domain === domain && cookie.path === path),
    );
  }

  clear(): void {
    this.cookies = [];
  }

  private removeExpired(): void {
    const now = Date.now();
    this.cookies = this.cookies.filter((cookie) => !cookie.expiresAt || cookie.expiresAt > now);
  }
}
