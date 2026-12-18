const isDev = process.env.NODE_ENV !== "production";

function stripTrailingSlashes(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/** Returns the normalized REST API base URL; never falls back to localhost in production. */
export function getApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return stripTrailingSlashes(configured);
  }
  if (isDev) {
    return "http://localhost:5000/api/v1";
  }
  return "";
}

/** Returns the normalized backend origin URL for media & Socket.IO; derived from API URL when unset. */
export function getBackendUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  if (configured) {
    return stripTrailingSlashes(configured);
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (apiUrl) {
    return stripTrailingSlashes(apiUrl).replace(/\/api\/v\d+$/i, "");
  }
  if (isDev) {
    return "http://localhost:5000";
  }
  return "";
}
