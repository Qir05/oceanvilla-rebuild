// lib/villa-contact.ts
//
// Single source of truth for which property-manager contact (name, role,
// phone) is shown for a given villa, and for the one general reservations
// contact shown everywhere else on the site (homepage, /rentals, /contact,
// /availability, /about, /amenities, /location, and the flash-sale popup).
//
// Villas are matched by their verified Hostaway listing ID, never by name —
// a display-name change, typo, or future rename can never silently misroute
// a guest to the wrong property manager.

export type ContactInfo = {
  name: string;
  /** Optional title/role line shown under the name. Left unset rather than
   * invented where the business only gave a single display label. */
  role?: string;
  /** Human-readable phone, e.g. "+1 (858) 332-2109" or "(808) 306-7633" —
   * each contact's own canonical display format, not normalized to match. */
  phone: string;
  /** E.164 phone, e.g. "+18583322109" — used to build tel: links and
   * structured-data telephone fields without re-deriving it per call site. */
  phoneE164: string;
};

/** Default contact for every villa, and for every general (non-villa-scoped)
 * reservations touchpoint on the site. */
export const GENERAL_CONTACT: ContactInfo = {
  name: "John",
  role: "Property Manager · Reservations",
  phone: "+1 (858) 332-2109",
  phoneE164: "+18583322109",
};

const ALOHA_CONTACT: ContactInfo = {
  name: "Aloha Property Manager",
  phone: "(808) 306-7633",
  phoneE164: "+18083067633",
};

/**
 * Hostaway listing IDs that route to the Aloha contact instead of the
 * general reservations contact: Villa 218 (489089) and Villa 318 (489095).
 * Add future per-villa overrides here, keyed by listing ID — never by name.
 */
const VILLA_CONTACT_OVERRIDES: Record<string, ContactInfo> = {
  "489089": ALOHA_CONTACT, // Villa 218
  "489095": ALOHA_CONTACT, // Villa 318
};

/** Resolves the correct contact for a given Hostaway listing ID, falling
 * back to the general reservations contact for every other villa (or when
 * no listing ID is known yet). */
export function getVillaContact(listingId?: string | null): ContactInfo {
  if (listingId && VILLA_CONTACT_OVERRIDES[listingId]) {
    return VILLA_CONTACT_OVERRIDES[listingId];
  }
  return GENERAL_CONTACT;
}

export function telHref(contact: ContactInfo): string {
  return `tel:${contact.phoneE164}`;
}
