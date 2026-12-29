import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["en", "hi"];

/**
 * Runs before every page request. Two jobs:
 *  1. send visitors without a language prefix to /en or /hi;
 *  2. attach a strict, per-request Content-Security-Policy (scripts need the nonce).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (first !== "admin" && !LOCALES.includes(first)) {
    const prefersHindi = /^hi\b/i.test(request.headers.get("accept-language") ?? "");
    const url = request.nextUrl.clone();
    url.pathname = `/${prefersHindi ? "hi" : "en"}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  // Origin that serves uploaded media in production (Cloud Storage).
  const media = process.env.MEDIA_ORIGIN ?? "https://storage.googleapis.com";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${media} https://i.ytimg.com`,
    `media-src 'self' ${media}`,
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "frame-src https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Skip the API, uploaded media, Next.js internals and files with an extension.
  matcher: ["/((?!api/|media/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
