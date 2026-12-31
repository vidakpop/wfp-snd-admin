/**
 * URL parameter handling for /languages/coverage. Server-safe pure helpers -
 * language, module scope and view are all deep-linkable search params, so
 * the whole coverage page renders server-side with zero client JS.
 */
import {
  LANGUAGE_CODES,
  MIL_MODULES,
  SHARED_MODULE_ID,
  moduleTitle,
} from "@/lib/demo/languages";

export type CoverageView = "review" | "missing" | "all";

export const DEFAULT_LANG = "samburu";
export const DEFAULT_MODULE_SCOPE = "all";
export const DEFAULT_VIEW: CoverageView = "review";

export interface CoverageParams {
  lang: string;
  module: string;
  view: CoverageView;
}

const VIEWS: readonly CoverageView[] = ["review", "missing", "all"];

const MODULE_SCOPES: readonly string[] = [
  DEFAULT_MODULE_SCOPE,
  SHARED_MODULE_ID,
  ...MIL_MODULES.map((m) => m.id),
];

export const moduleScopeLabel = (scope: string): string =>
  scope === DEFAULT_MODULE_SCOPE
    ? "All modules"
    : scope === SHARED_MODULE_ID
      ? "Shared UI & help"
      : `${scope} · ${moduleTitle(scope)}`;

export const moduleScopeShort = (scope: string): string =>
  scope === DEFAULT_MODULE_SCOPE
    ? "All modules"
    : scope === SHARED_MODULE_ID
      ? "Shared UI"
      : scope;

const first = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v;

export function normalizeCoverageParams(
  sp: Record<string, string | string[] | undefined>,
): CoverageParams {
  const lang = first(sp.lang);
  const moduleScope = first(sp.module);
  const view = first(sp.view);
  return {
    lang: lang !== undefined && LANGUAGE_CODES.includes(lang) ? lang : DEFAULT_LANG,
    module:
      moduleScope !== undefined && MODULE_SCOPES.includes(moduleScope)
        ? moduleScope
        : DEFAULT_MODULE_SCOPE,
    view: VIEWS.includes(view as CoverageView) ? (view as CoverageView) : DEFAULT_VIEW,
  };
}

export function coverageHref(p: CoverageParams): string {
  return `/languages/coverage?lang=${p.lang}&module=${p.module}&view=${p.view}`;
}
