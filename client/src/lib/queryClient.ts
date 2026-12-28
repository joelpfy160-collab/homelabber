import { QueryClient, QueryFunction } from "@tanstack/react-query";

declare global {
  interface Window { __adminToken?: string; }
}

export function getAdminToken(): string | null {
  try {
    const ls = localStorage.getItem("admin_token");
    if (ls) return ls;
  } catch { /* blocked */ }
  try {
    const ss = sessionStorage.getItem("admin_token");
    if (ss) return ss;
  } catch { /* blocked */ }
  return window.__adminToken ?? null;
}

export function setAdminToken(token: string): void {
  window.__adminToken = token;
  try { localStorage.setItem("admin_token", token); } catch { /* blocked */ }
  try { sessionStorage.setItem("admin_token", token); } catch { /* blocked */ }
}

export function clearAdminToken(): void {
  window.__adminToken = undefined;
  try { localStorage.removeItem("admin_token"); } catch { /* blocked */ }
  try { sessionStorage.removeItem("admin_token"); } catch { /* blocked */ }
}

function adminHeaders(): Record<string, string> {
  const token = getAdminToken();
  return token ? { "x-admin-token": token } : {};
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...adminHeaders(),
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey[0] as string, {
      headers: adminHeaders(),
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
