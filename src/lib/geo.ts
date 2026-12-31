/**
 * Samburu County administrative hierarchy (IEBC/KNBS wards).
 *
 * Subcounty -> wards: the approved structure behind the community form's
 * dependent dropdowns. A ward not in the list (e.g. a new settlement or a
 * town like Baragoi, which sits inside El-Barta) stays enterable through
 * the free-text fallback — the structured lists speed up entry, they
 * never block it.
 */

export const SAMBURU_COUNTY = "Samburu";

export const SAMBURU_SUBCOUNTIES = [
  "Samburu Central",
  "Samburu East",
  "Samburu North",
] as const;

export type SamburuSubcounty = (typeof SAMBURU_SUBCOUNTIES)[number];

/** The 15 IEBC wards, grouped by subcounty. */
export const WARDS_BY_SUBCOUNTY: Record<string, readonly string[]> = {
  "Samburu Central": [
    "Maralal",
    "Loosuk",
    "Poro",
    "Lodokejek",
    "Suguta Marmar",
  ],
  "Samburu East": ["Waso", "Wamba East", "Wamba West", "Wamba North"],
  "Samburu North": [
    "El-Barta",
    "Nachola",
    "Ndoto",
    "Nyiro",
    "Angata Nanyokie",
    "Baawa",
  ],
};

/** Select option value for "the ward is not on the approved list". */
export const OTHER_WARD = "__other__";

/** Wards for a subcounty — empty for unknown/free-text subcounties. */
export function wardsForSubcounty(subcounty: string): readonly string[] {
  return WARDS_BY_SUBCOUNTY[subcounty] ?? [];
}
