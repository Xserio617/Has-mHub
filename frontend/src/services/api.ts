import type { AksiyonKarari, AksiyonKaydi, Hasim, YeniHasimPayload } from "../types/hasim";

const API_BASE = "http://localhost:8080/api";
const TOKEN_KEY = "hasim_dover_token";

type LoginResponse = {
  token: string;
  user: {
    id: number;
    username: string;
    createdAt: string;
  };
};

type AksiyonlariGetirParams = {
  limit?: number;
  offset?: number;
  karar?: AksiyonKarari | "";
};

function tokenOku(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function authHeaderOlustur(headers: HeadersInit = {}): HeadersInit {
  const token = tokenOku();
  if (!token) {
    return headers;
  }

  return {
    ...headers,
    Authorization: `Bearer ${token}`,
  };
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: authHeaderOlustur(init.headers),
  });

  if (response.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
  }

  return response;
}

export function girisVarMi(): boolean {
  return Boolean(tokenOku());
}

export function cikisYap(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function loginYap(username: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });

  if (!response.ok) {
    throw new Error("Giris basarisiz");
  }

  const data: LoginResponse = await response.json();
  localStorage.setItem(TOKEN_KEY, data.token);
  return data;
}

export async function hasimlariGetir(): Promise<Hasim[]> {
  const response = await apiFetch("/hasimlar");
  if (!response.ok) {
    throw new Error("Hasim listesi alinamadi");
  }
  return response.json();
}

export async function hasimEkle(payload: YeniHasimPayload): Promise<Hasim> {
  const response = await apiFetch("/hasimlar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Hasim eklenemedi");
  }

  return response.json();
}

export async function aksiyonKaydet(hasimId: number, karar: AksiyonKarari): Promise<void> {
  const response = await apiFetch("/aksiyon", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hasimId, karar }),
  });

  if (!response.ok) {
    throw new Error("Aksiyon kaydedilemedi");
  }
}

export async function aksiyonlariGetir(params: AksiyonlariGetirParams = {}): Promise<AksiyonKaydi[]> {
  const search = new URLSearchParams();

  if (typeof params.limit === "number") {
    search.set("limit", String(params.limit));
  }

  if (typeof params.offset === "number") {
    search.set("offset", String(params.offset));
  }

  if (params.karar) {
    search.set("karar", params.karar);
  }

  const query = search.toString();
  const response = await apiFetch(query ? `/aksiyonlar?${query}` : "/aksiyonlar");
  if (!response.ok) {
    throw new Error("Aksiyon gecmisi alinamadi");
  }
  return response.json();
}
