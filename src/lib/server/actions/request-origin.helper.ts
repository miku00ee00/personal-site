/** Next normalizes loopback IPs to localhost in request.url. Browsers retain the original Host. */
export function hasSameOrigin(request: Request): boolean {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  return request.headers.get("origin") === `${url.protocol}//${host}`;
}
