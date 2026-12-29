import { notFound } from "next/navigation";
import { dict, isLocale, type Locale } from "./i18n";

export type PageProps<P = object> = {
  params: Promise<{ locale: string } & P>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Resolves and validates the locale segment for a page. */
export async function setup<P>(props: { params: Promise<{ locale: string } & P> }) {
  const params = await props.params;
  if (!isLocale(params.locale)) notFound();
  const locale: Locale = params.locale;
  return { locale, t: dict(locale), params };
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export const pageNumber = (v: string | string[] | undefined) => Math.max(1, parseInt(one(v), 10) || 1);
