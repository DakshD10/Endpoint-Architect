/**
 * @file endpoint-slug.ts
 * @description Encode/decode endpoint key for URL segment (e.g. "GET /users/{id}" <-> "GET%20%2Fusers%2F%7Bid%7D").
 */

/**
 * Encode endpoint key for use as a single URL path segment.
 */
export function endpointKeyToSlug(key: string): string {
  return encodeURIComponent(key);
}

/**
 * Decode slug back to endpoint key.
 */
export function slugToEndpointKey(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
