// Pin API traffic to the identity whose data the page is currently displaying.
let pageOwner;
export const getPageOwner = () => pageOwner;
export function setPageOwner(owner) {
  pageOwner = owner || null;
}
export function notifyAccountStale() {
  window.dispatchEvent(new Event("accountstale"));
}
export async function accountFetch(input, init = {}) {
  const url = new URL(
    input instanceof Request ? input.url : input,
    location.href,
  );
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/"))
    return globalThis.fetch(input, init);
  const session = url.pathname === "/api/session";
  const headers = new Headers(
    init.headers || (input instanceof Request ? input.headers : undefined),
  );
  const owner = pageOwner;
  if (!session && owner !== undefined) headers.set("X-Yasi-Account", owner ?? "");
  const response = await globalThis.fetch(input, { ...init, headers });
  if (!session && owner !== pageOwner)
    throw new DOMException("页面已切换账号", "AbortError");
  if (response.status === 409) {
    const problem = await response.clone().json().catch(() => null);
    if (problem?.error === "account_changed" && owner === pageOwner) notifyAccountStale();
  }
  return response;
}
