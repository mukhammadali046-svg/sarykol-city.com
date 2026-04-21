const BASE = "/api";
const TOKEN_KEY = "pamir_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string) {
  localStorage.setItem(TOKEN_KEY, t);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options?.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers as Record<string, string> || {}),
  };
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

async function upload(file: File): Promise<{ url: string; mediaType: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const token = getToken();
  const res = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) throw new Error("Upload failed");
  return res.json();
}

export const api = {
  auth: {
    register: (data: { email: string; password: string; name: string; institution?: string; city?: string; bio?: string }) =>
      req<{ token: string; user: any }>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
      req<{ token: string; user: any }>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
    me: () => req<any>("/auth/me"),
    phoneRequest: (phone: string) =>
      req<{ code: string; isNew: boolean; message: string }>("/auth/phone/request", { method: "POST", body: JSON.stringify({ phone }) }),
    phoneVerify: (data: { phone: string; code: string; name?: string }) =>
      req<{ token: string; user: any; isNew: boolean }>("/auth/phone/verify", { method: "POST", body: JSON.stringify(data) }),
  },
  profiles: {
    list: (params?: { search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set("search", params.search);
      const q = qs.toString();
      return req<any[]>(`/profiles${q ? `?${q}` : ""}`);
    },
    get: (id: string) => req<any>(`/profiles/${id}`),
    stats: (id: string) => req<{ posts: number; events: number; groups: number; rides: number }>(`/profiles/${id}/stats`),
    leaderboard: (limit = 20) => req<any[]>(`/profiles/leaderboard?limit=${limit}`),
    update: (id: string, data: any) => req<any>(`/profiles/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  },
  friends: {
    list: (userId: string) => req<any[]>(`/friends?userId=${userId}`),
    requests: (userId: string) => req<any[]>(`/friends/requests?userId=${userId}`),
    status: (userId: string, targetId: string) =>
      req<{ status: string; id?: string; isRequester?: boolean }>(`/friends/status?userId=${userId}&targetId=${targetId}`),
    suggestions: (userId: string, search?: string) => {
      const qs = new URLSearchParams({ userId });
      if (search) qs.set("search", search);
      return req<any[]>(`/friends/suggestions?${qs.toString()}`);
    },
    sendRequest: (requesterId: string, receiverId: string) =>
      req<any>("/friends/request", { method: "POST", body: JSON.stringify({ requesterId, receiverId }) }),
    respond: (friendshipId: string, action: "accept" | "reject", userId: string) =>
      req<any>(`/friends/${friendshipId}`, { method: "PATCH", body: JSON.stringify({ action, userId }) }),
    remove: (friendshipId: string, userId: string) =>
      req<void>(`/friends/${friendshipId}`, { method: "DELETE", body: JSON.stringify({ userId }) }),
    getInviter: (userId: string) => req<any>(`/invite/${userId}`),
  },
  whatsapp: {
    status: () => req<{ state: string; hasQR: boolean }>("/whatsapp/status"),
    qr: () => req<{ qr: string; state: string }>("/whatsapp/qr"),
    reconnect: () => req<{ message: string }>("/whatsapp/reconnect", { method: "POST", body: JSON.stringify({}) }),
  },
  posts: {
    list: (userId?: string) => req<any[]>(`/posts${userId ? `?userId=${userId}` : ""}`),
    listByAuthor: (authorId: string, userId?: string) => {
      const qs = new URLSearchParams({ authorId });
      if (userId) qs.set("userId", userId);
      return req<any[]>(`/posts?${qs.toString()}`);
    },
    create: (data: any) => req<any>("/posts", { method: "POST", body: JSON.stringify(data) }),
    delete: (id: string) => req<void>(`/posts/${id}`, { method: "DELETE", body: JSON.stringify({}) }),
    like: (id: string, userId: string) => req<any>(`/posts/${id}/likes`, { method: "POST", body: JSON.stringify({ userId }) }),
    unlike: (id: string, userId: string) => req<any>(`/posts/${id}/likes`, { method: "DELETE", body: JSON.stringify({ userId }) }),
    comments: (id: string) => req<any[]>(`/posts/${id}/comments`),
    addComment: (id: string, data: any) => req<any>(`/posts/${id}/comments`, { method: "POST", body: JSON.stringify(data) }),
  },
  groups: {
    list: (params?: { userId?: string; search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.userId) qs.set("userId", params.userId);
      if (params?.search) qs.set("search", params.search);
      const q = qs.toString();
      return req<any[]>(`/groups${q ? `?${q}` : ""}`);
    },
    get: (id: string, userId?: string) => req<any>(`/groups/${id}${userId ? `?userId=${userId}` : ""}`),
    create: (data: any) => req<any>("/groups", { method: "POST", body: JSON.stringify(data) }),
    requestJoin: (id: string, userId: string) => req<any>(`/groups/${id}/request`, { method: "POST", body: JSON.stringify({ userId }) }),
    leave: (id: string, userId: string) => req<any>(`/groups/${id}/leave`, { method: "DELETE", body: JSON.stringify({ userId }) }),
    getRequests: (id: string) => req<any[]>(`/groups/${id}/requests`),
    respondRequest: (groupId: string, requestId: string, action: "approve" | "reject") =>
      req<any>(`/groups/${groupId}/requests/${requestId}`, { method: "PATCH", body: JSON.stringify({ action }) }),
  },
  events: {
    list: (userId?: string, filter?: string, search?: string) => {
      const qs = new URLSearchParams();
      if (userId) qs.set("userId", userId);
      if (filter) qs.set("filter", filter);
      if (search) qs.set("search", search);
      const q = qs.toString();
      return req<any[]>(`/events${q ? `?${q}` : ""}`);
    },
    get: (id: string, userId?: string) => req<any>(`/events/${id}${userId ? `?userId=${userId}` : ""}`),
    create: (data: any) => req<any>("/events", { method: "POST", body: JSON.stringify(data) }),
    delete: (id: string, userId: string) => req<void>(`/events/${id}`, { method: "DELETE", body: JSON.stringify({ userId }) }),
    participate: (id: string, userId: string) => req<any>(`/events/${id}/participate`, { method: "POST", body: JSON.stringify({ userId }) }),
    cancel: (id: string, userId: string) => req<any>(`/events/${id}/participate`, { method: "DELETE", body: JSON.stringify({ userId }) }),
  },
  threads: {
    list: (userId: string) => req<any[]>(`/threads?userId=${userId}`),
    create: (data: any) => req<any>("/threads", { method: "POST", body: JSON.stringify(data) }),
    messages: (threadId: string) => req<any[]>(`/threads/${threadId}/messages`),
    send: (threadId: string, data: any) => req<any>(`/threads/${threadId}/messages`, { method: "POST", body: JSON.stringify(data) }),
    markRead: (threadId: string, userId: string) => req<{ ok: boolean }>(`/threads/${threadId}/read`, { method: "POST", body: JSON.stringify({ userId }) }),
  },
  notifications: {
    list: (userId: string, opts?: { limit?: number; offset?: number }) => {
      const qs = new URLSearchParams({ userId });
      if (opts?.limit) qs.set("limit", String(opts.limit));
      if (opts?.offset) qs.set("offset", String(opts.offset));
      return req<any[]>(`/notifications?${qs.toString()}`);
    },
    unreadCount: (userId: string) => req<{ count: number }>(`/notifications/unread-count?userId=${userId}`),
    markRead: (id: string) => req<any>(`/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: (userId: string) => req<{ ok: boolean }>(`/notifications/read-all`, { method: "POST", body: JSON.stringify({ userId }) }),
  },
  rides: {
    list: (params?: { driverId?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.driverId) qs.set("driverId", params.driverId);
      if (params?.status) qs.set("status", params.status);
      const q = qs.toString();
      return req<any[]>(`/rides${q ? `?${q}` : ""}`);
    },
    get: (id: string) => req<any>(`/rides/${id}`),
    create: (data: any) => req<any>("/rides", { method: "POST", body: JSON.stringify(data) }),
    cancel: (id: string, _driverId?: string) => req<any>(`/rides/${id}/cancel`, { method: "PATCH", body: JSON.stringify({}) }),
    delete: (id: string, _driverId?: string) => req<void>(`/rides/${id}`, { method: "DELETE", body: JSON.stringify({}) }),
  },
  drivers: {
    me: () => req<any>("/drivers/me"),
    apply: (data: any) => req<any>("/drivers/apply", { method: "POST", body: JSON.stringify(data) }),
    adminList: (status?: string) => req<any[]>(`/drivers/admin/applications${status ? `?status=${status}` : ""}`),
    adminAction: (id: string, action: "approve" | "reject", reason?: string) =>
      req<any>(`/drivers/admin/applications/${id}`, { method: "PATCH", body: JSON.stringify({ action, reason }) }),
  },
  upload,
  shop: {
    listings: (params?: { category?: string; search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.set("category", params.category);
      if (params?.search) qs.set("search", params.search);
      const q = qs.toString();
      return req<any[]>(`/shop/listings${q ? `?${q}` : ""}`);
    },
    myListings: () => req<any[]>("/shop/listings/mine"),
    addListing: (data: any) => req<any>("/shop/listings", { method: "POST", body: JSON.stringify(data) }),
    deleteListing: (id: string) => req<void>(`/shop/listings/${id}`, { method: "DELETE" }),
    sellerMe: () => req<any | null>("/shop/seller/me"),
    applyAsSeller: (data: any) => req<any>("/shop/seller/apply", { method: "POST", body: JSON.stringify(data) }),
    adminSellers: () => req<any[]>("/shop/admin/sellers"),
    adminAction: (id: string, action: "approve" | "reject") =>
      req<any>(`/shop/admin/sellers/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }),
  },
};
