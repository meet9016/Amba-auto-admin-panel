import { getApiUrl } from "@/lib/config";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("autovault_admin_token");
}

export function setAdminToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem("autovault_admin_token", token);
  } else {
    localStorage.removeItem("autovault_admin_token");
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const apiUrl = getApiUrl();
  if (!apiUrl) {
    throw new Error(
      "API URL is not configured. Set NEXT_PUBLIC_API_URL in your deployment environment."
    );
  }

  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export async function uploadAdminFile(
  file: File,
  folder: "vehicles" | "documents" | "banners" = "vehicles"
): Promise<{ fileUrl: string; originalName: string }> {
  const token = getAdminToken();
  const formData = new FormData();
  formData.append("file", file);

  const apiUrl = getApiUrl();
  if (!apiUrl) {
    throw new Error(
      "API URL is not configured. Set NEXT_PUBLIC_API_URL in your deployment environment."
    );
  }

  const res = await fetch(`${apiUrl}/admin/uploads?folder=${folder}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || "File upload failed");
  }
  return json.data;
}
