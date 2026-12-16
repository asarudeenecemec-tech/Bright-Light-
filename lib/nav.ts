/** Return a safe in-app path for redirects. Never allow external or protocol-relative URLs. */
export function safeNext(next?: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "";
  return next;
}
