const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const AUTH_EXEMPT_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/verify-registration-otp",
  "/auth/verify-login-otp",
  "/auth/resend-login-otp",
  "/auth/resend-verification-otp",
  "/auth/forgot-password",
  "/auth/verify-reset-otp",
  "/auth/reset-password",
];

/**
 * Decodes JWT expiration locally (in seconds) without external dependencies.
 * Returns true for expired/malformed JWTs or legacy demo tokens.
 */
export function isJwtTokenExpired(token: string | null): boolean {
  if (!token || token === "demo-token-12345") return true;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const jsonStr =
      typeof window !== "undefined" && typeof window.atob === "function"
        ? decodeURIComponent(
            Array.from(window.atob(padded))
              .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
              .join("")
          )
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(jsonStr);
    if (typeof payload?.exp !== "number") return false;
    return Date.now() >= payload.exp * 1000 - 5000;
  } catch {
    return true;
  }
}

let sessionExpiryRedirectLock = false;

/**
 * Clears expired user session data and redirects smoothly to main login (/auth).
 */
export function handleFrontendSessionExpired(shouldRedirect = true): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem("zhaevaah_token");
    localStorage.removeItem("zhaevaah_user");
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(new CustomEvent("zhaevaah-auth-changed"));

  if (!sessionExpiryRedirectLock) {
    sessionExpiryRedirectLock = true;
    window.dispatchEvent(new CustomEvent("zhaevaah-session-expired"));
    setTimeout(() => {
      sessionExpiryRedirectLock = false;
    }, 2000);

    if (shouldRedirect && window.location.pathname !== "/auth") {
      window.location.replace("/auth?expired=1");
    }
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}

const API_CACHE_PREFIX = "zhaevaah_api_cache_v1:";
const memoryCache = new Map<string, ApiResponse<any>>();
const inFlightRequests = new Map<string, Promise<ApiResponse<any>>>();
let sessionCacheInitialized = false;

function initSessionCache() {
  if (sessionCacheInitialized || typeof window === "undefined") return;
  sessionCacheInitialized = true;
  try {
    const navEntries = performance.getEntriesByType?.("navigation") as
      | PerformanceNavigationTiming[]
      | undefined;
    const isReload = navEntries?.[0]?.type === "reload";
    if (isReload) {
      const keysToDelete: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(API_CACHE_PREFIX)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach((k) => sessionStorage.removeItem(k));
    }
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

function isCacheablePublicGet(endpoint: string, options: RequestInit): boolean {
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") return false;
  return (
    endpoint === "/banners" ||
    endpoint.startsWith("/banners?") ||
    endpoint === "/products" ||
    endpoint.startsWith("/products?") ||
    endpoint.startsWith("/products/") ||
    endpoint === "/testimonials" ||
    endpoint === "/coupons" ||
    endpoint.startsWith("/coupons?")
  );
}

/**
 * Synchronously retrieves a cached GET response from memory or sessionStorage.
 * Cleared automatically on browser reload / hard refresh.
 */
export function getCachedApiResponse<T = any>(endpoint: string): ApiResponse<T> | null {
  if (typeof window === "undefined") return null;
  initSessionCache();

  const mem = memoryCache.get(endpoint);
  if (mem) return mem as ApiResponse<T>;

  try {
    const raw = sessionStorage.getItem(`${API_CACHE_PREFIX}${endpoint}`);
    if (raw) {
      const parsed = JSON.parse(raw) as ApiResponse<T>;
      if (parsed?.success) {
        memoryCache.set(endpoint, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function invalidateApiCache(prefix?: string) {
  if (typeof window === "undefined") return;
  for (const key of Array.from(memoryCache.keys())) {
    if (!prefix || key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(API_CACHE_PREFIX)) {
        const ep = key.slice(API_CACHE_PREFIX.length);
        if (!prefix || ep.startsWith(prefix)) {
          keysToDelete.push(key);
        }
      }
    }
    keysToDelete.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage cleanup errors
  }
}

function writeApiCache(endpoint: string, data: ApiResponse<any>) {
  if (typeof window === "undefined" || !data?.success || data?.isFallback) return;
  memoryCache.set(endpoint, data);
  try {
    sessionStorage.setItem(`${API_CACHE_PREFIX}${endpoint}`, JSON.stringify(data));
  } catch {
    // Ignore quota exceeded on large payloads; in-memory cache still works
  }
}

// Helper to make API requests with credentials, token, deduplication & session caching
async function request<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const isBrowser = typeof window !== "undefined";
  const cacheable = isBrowser && isCacheablePublicGet(endpoint, options);

  if (cacheable) {
    const cached = getCachedApiResponse<T>(endpoint);
    if (cached) {
      return cached;
    }

    const pending = inFlightRequests.get(endpoint);
    if (pending) {
      return pending as Promise<ApiResponse<T>>;
    }
  }

  const token = isBrowser ? localStorage.getItem("zhaevaah_token") : null;
  const isAuthAttempt = AUTH_EXEMPT_ENDPOINTS.some((p) => endpoint.startsWith(p));

  if (isBrowser && token && isJwtTokenExpired(token)) {
    handleFrontendSessionExpired(!cacheable);
    if (!cacheable && !isAuthAttempt) {
      return {
        success: false,
        message: "Your session has expired. Redirecting to login...",
      };
    }
  }

  const activeToken = isBrowser ? localStorage.getItem("zhaevaah_token") : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (activeToken) {
    headers["Authorization"] = `Bearer ${activeToken}`;
  }

  const execPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (res.status === 401 && isBrowser && !isAuthAttempt && !cacheable) {
        handleFrontendSessionExpired(true);
      }

      const data = await res.json();
      if (cacheable) {
        writeApiCache(endpoint, data);
      }
      return data;
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "Network request failed. Ensure backend is running.",
      };
    } finally {
      if (cacheable) {
        inFlightRequests.delete(endpoint);
      }
    }
  })();

  if (cacheable) {
    inFlightRequests.set(endpoint, execPromise);
  }

  return execPromise;
}

// ==========================================
// 1. AUTHENTICATION & GOOGLE LOGIN
// ==========================================

export const apiGoogleLogin = async (credential: string) => {
  const res = await request("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
  if (res.success && res.token) {
    localStorage.setItem("zhaevaah_token", res.token);
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiLogin = async (email: string, password: string) => {
  const res = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (res.success && res.token) {
    localStorage.setItem("zhaevaah_token", res.token);
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiRegister = async (userData: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
}) => {
  const res = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
  if (res.success && res.token) {
    localStorage.setItem("zhaevaah_token", res.token);
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiCompleteProfile = async (data: {
  email?: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
}) => {
  const res = await request("/auth/complete-profile", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (res.success && res.user) {
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (res.token) {
      localStorage.setItem("zhaevaah_token", res.token);
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiVerifyRegistrationOtp = async (data: { email: string; otp: string }) => {
  const res = await request("/auth/verify-registration-otp", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (res.success && res.token) {
    localStorage.setItem("zhaevaah_token", res.token);
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiVerifyLoginOtp = async (data: { email: string; otp: string }) => {
  const res = await request("/auth/verify-login-otp", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (res.success && res.token) {
    localStorage.setItem("zhaevaah_token", res.token);
    localStorage.setItem("zhaevaah_user", JSON.stringify(res.user));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zhaevaah-auth-changed"));
    }
  }
  return res;
};

export const apiResendLoginOtp = async (email: string) => {
  return request("/auth/resend-login-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

export const apiResendVerificationOtp = async (email: string) => {
  return request("/auth/resend-verification-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

export const apiForgotPassword = async (email: string) => {
  return request("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

export const apiVerifyResetOtp = async (data: { email: string; otp: string }) => {
  return request("/auth/verify-reset-otp", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const apiResetPassword = async (data: {
  email: string;
  otp: string;
  newPassword: string;
}) => {
  return request("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const apiGetMe = async () => {
  return request("/auth/me");
};

export const apiLogout = async () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("zhaevaah_token");
    localStorage.removeItem("zhaevaah_user");
    window.dispatchEvent(new Event("zhaevaah-auth-changed"));
  }
  return request("/auth/logout", { method: "POST" });
};

// ==========================================
// 2. USER PROFILE & ADDRESSES
// ==========================================

export const apiGetProfile = async () => {
  return request("/users/profile");
};

export const apiUpdateProfile = async (profileData: any) => {
  return request("/users/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
};

export const apiChangePassword = async (passwords: {
  currentPassword?: string;
  newPassword: string;
}) => {
  return request("/users/change-password", {
    method: "POST",
    body: JSON.stringify(passwords),
  });
};

export const apiGetAddresses = async () => {
  return request("/users/addresses");
};

export const apiCreateAddress = async (addressData: any) => {
  return request("/users/addresses", {
    method: "POST",
    body: JSON.stringify(addressData),
  });
};

export const apiUpdateAddress = async (id: string, addressData: any) => {
  return request(`/users/addresses/${id}`, {
    method: "PUT",
    body: JSON.stringify(addressData),
  });
};

export const apiDeleteAddress = async (id: string) => {
  return request(`/users/addresses/${id}`, {
    method: "DELETE",
  });
};

// ==========================================
// 3. PRODUCTS & CATALOG
// ==========================================

export const apiGetProducts = async (params: {
  page?: number;
  limit?: number;
  category?: string;
  gender?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  metal?: string;
  gemstone?: string;
  sort?: string;
  q?: string;
} = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.category) query.set("category", params.category);
  if (params.gender) query.set("gender", params.gender);
  if (params.minPrice) query.set("minPrice", String(params.minPrice));
  if (params.maxPrice) query.set("maxPrice", String(params.maxPrice));
  if (params.rating) query.set("rating", String(params.rating));
  if (params.metal) query.set("metal", params.metal);
  if (params.gemstone) query.set("gemstone", params.gemstone);
  if (params.sort) query.set("sort", params.sort);
  if (params.q) query.set("q", params.q);

  return request(`/products?${query.toString()}`);
};

export const apiGetMensProducts = async (params: Parameters<typeof apiGetProducts>[0] = {}) => {
  return apiGetProducts({ ...params, gender: "men" });
};

export const apiGetWomensProducts = async (params: Parameters<typeof apiGetProducts>[0] = {}) => {
  return apiGetProducts({ ...params, gender: "women" });
};

export const apiGetProduct = async (idOrSlug: string) => {
  return request(`/products/${idOrSlug}`);
};

export const apiGetRelatedProducts = async (idOrSlug: string) => {
  return request(`/products/${idOrSlug}/related`);
};

export const apiGetProductReviews = async (idOrSlug: string) => {
  return request(`/products/${encodeURIComponent(idOrSlug)}/reviews`);
};

export const apiCreateProductReview = async (
  idOrSlug: string,
  reviewData: { userName: string; rating: number; comment: string }
) => {
  const res = await request(`/products/${encodeURIComponent(idOrSlug)}/reviews`, {
    method: "POST",
    body: JSON.stringify(reviewData),
  });
  if (res?.success) {
    invalidateApiCache("/products");
  }
  return res;
};

export const apiGetCategories = async (gender?: string) => {
  const query = gender ? `?gender=${encodeURIComponent(gender)}` : "";
  return request(`/products/categories${query}`);
};

// ==========================================
// 4. BANNERS & ADS (Single-Fetch Session Coalescing)
// ==========================================

function extractBannersByType(allRes: ApiResponse<any>, type?: string): ApiResponse<any> {
  if (!type) return allRes;
  const t = String(type).toUpperCase();
  const grouped = allRes?.banners && !Array.isArray(allRes.banners) ? allRes.banners : {};
  const allList: any[] = Array.isArray(allRes?.all) ? allRes.all : [];

  const typeKeyMap: Record<string, string> = {
    HERO: "hero",
    MARQUEE: "marquee",
    CATEGORY_GRID: "categoryGrid",
    AD_DOUBLE: "adDouble",
    AD_SINGLE: "adSingle",
    PROMO_TOP: "promoTop",
    BRACELET_HOTSELL: "braceletHotsell",
    DROP_CUT: "dropCut",
    TOP_DEALS: "topDeals",
    WOMEN: "women",
    WOMEN_BANNER: "women",
    MEN: "men",
    MEN_BANNER: "men",
  };

  const groupKey = typeKeyMap[t];
  let filtered: any[] = [];
  if (groupKey && Array.isArray(grouped[groupKey])) {
    filtered = grouped[groupKey];
  } else {
    filtered = allList.filter((b: any) => String(b?.type || "").toUpperCase() === t);
  }

  return {
    ...allRes,
    banners: filtered,
    grouped,
    all: allList,
  };
}

export function getCachedBanners(type?: string): ApiResponse<any> | null {
  const allCached = getCachedApiResponse("/banners");
  if (allCached) {
    return extractBannersByType(allCached, type);
  }
  if (type) {
    return getCachedApiResponse(`/banners?type=${type}`);
  }
  return null;
}

export const apiGetBanners = async (type?: string) => {
  const allRes = await request("/banners");
  return extractBannersByType(allRes, type);
};

export const apiGetGiftsPageConfig = async () => {
  return request("/banners/gifts-config");
};

export const apiGetTestimonials = async () => {
  return request("/testimonials");
};

// ==========================================
// 5. RAZORPAY PAYMENT & ORDERS
// ==========================================

export const apiCreateRazorpayOrder = async (amount: number) => {
  return request("/orders/razorpay/create", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
};

export const apiPlaceOrder = async (orderData: {
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: any;
  items: any[];
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shippingFee?: number;
  totalAmount: number;
  paymentMethod: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  giftPackaging?: boolean;
  giftNote?: string;
}) => {
  return request("/orders/razorpay/verify", {
    method: "POST",
    body: JSON.stringify(orderData),
  });
};

export const apiGetMyOrders = async (refresh = false) => {
  return request(refresh ? "/orders/my-orders?refresh=true" : "/orders/my-orders");
};

export const apiGetOrder = async (idOrNumber: string) => {
  return request(`/orders/${encodeURIComponent(idOrNumber)}`);
};

export const apiTrackOrder = async (orderNumber: string, contact?: string) => {
  const params = new URLSearchParams();
  params.set("orderNumber", orderNumber.trim());
  if (contact && contact.trim()) {
    params.set("contact", contact.trim());
  }
  return request(`/orders/track?${params.toString()}`);
};

export const apiGetLiveOrderTracking = async (idOrNumber: string) => {
  return request(`/orders/${encodeURIComponent(idOrNumber)}/tracking`);
};

export const apiDownloadOrderInvoicePdf = async (
  idOrNumber: string,
  contact?: string
): Promise<{ success: boolean; message?: string }> => {
  if (typeof window === "undefined") {
    return { success: false, message: "Download is only supported in the browser." };
  }
  try {
    const token = localStorage.getItem("zhaevaah_token");
    const headers: Record<string, string> = {};
    if (token && !isJwtTokenExpired(token)) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const query = contact && contact.trim() ? `?contact=${encodeURIComponent(contact.trim())}` : "";
    const res = await fetch(
      `${API_URL}/orders/${encodeURIComponent(idOrNumber)}/invoice/pdf${query}`,
      { method: "GET", headers }
    );

    if (res.status === 401) {
      handleFrontendSessionExpired(true);
      return { success: false, message: "Session expired. Please sign in again." };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        message: errData?.message || `Unable to download PDF invoice (${res.status})`,
      };
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ZHAEVAAH-Invoice-${idOrNumber.replace(/^#/, "")}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to download PDF invoice." };
  }
};

export const apiCheckPaymentStatus = async (idOrNumber: string, razorpayOrderId?: string) => {
  const query = razorpayOrderId ? `?razorpayOrderId=${encodeURIComponent(razorpayOrderId)}` : "";
  return request(`/orders/payment-status/${encodeURIComponent(idOrNumber)}${query}`);
};

export const apiGetWebhookInfo = async () => {
  return request("/webhook/razorpay");
};

// ==========================================
// 6. IMAGEKIT UPLOAD & WEBP OPTIMIZATION
// ==========================================

export const apiUploadImage = async (file: File, folder = "/zhaevaah/products") => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);

  const token = typeof window !== "undefined" ? localStorage.getItem("zhaevaah_token") : null;
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_URL}/upload/image`, {
      method: "POST",
      headers,
      body: formData,
    });
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to upload and optimize image to ImageKit.",
    };
  }
};

export const apiUploadImages = async (files: File[], folder = "/zhaevaah/products") => {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));
  formData.append("folder", folder);

  const token = typeof window !== "undefined" ? localStorage.getItem("zhaevaah_token") : null;
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_URL}/upload/images`, {
      method: "POST",
      headers,
      body: formData,
    });
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to upload and optimize images.",
    };
  }
};

export const apiDeleteImage = async (fileId: string) => {
  return request(`/upload/${fileId}`, { method: "DELETE" });
};

// ==========================================
// 7. COUPONS & FESTIVAL VOUCHERS
// ==========================================

export interface CouponItem {
  id: string;
  code: string;
  title: string;
  description?: string;
  festivalName?: string;
  isFestivalSpecific?: boolean;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderValue?: number | null;
  usageLimitPerUser?: number | null;
  usageLimitTotal?: number | null;
  usedCount?: number;
  startDate?: string;
  endDate?: string | null;
  isActive: boolean;
  showInTopDeals: boolean;
  badge?: string;
  createdAt?: string;
}

export const apiGetCoupons = async (params: { festivalOnly?: boolean; topDealsOnly?: boolean } = {}) => {
  const query = new URLSearchParams();
  if (params.festivalOnly) query.append("festivalOnly", "true");
  if (params.topDealsOnly) query.append("topDealsOnly", "true");
  const qStr = query.toString() ? `?${query.toString()}` : "";
  return request(`/coupons${qStr}`);
};

export const apiValidateCoupon = async (code: string, subtotal: number) => {
  return request("/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code, subtotal }),
  });
};

export const apiGetAdminCoupons = async () => {
  return request("/coupons/admin");
};

export const apiCreateCoupon = async (couponData: Partial<CouponItem>) => {
  return request("/coupons/admin", {
    method: "POST",
    body: JSON.stringify(couponData),
  });
};

export const apiUpdateCoupon = async (id: string, couponData: Partial<CouponItem>) => {
  return request(`/coupons/admin/${id}`, {
    method: "PUT",
    body: JSON.stringify(couponData),
  });
};

export const apiDeleteCoupon = async (id: string) => {
  return request(`/coupons/admin/${id}`, {
    method: "DELETE",
  });
};

// ==========================================
// 8. BANNER MANAGEMENT
// ==========================================

export const apiCreateBanner = async (bannerData: any) => {
  const res = await request("/admin/banners", {
    method: "POST",
    body: JSON.stringify(bannerData),
  });
  if (!res.success) {
    return request("/banners/admin", {
      method: "POST",
      body: JSON.stringify(bannerData),
    });
  }
  return res;
};

export const apiUpdateBanner = async (id: string, bannerData: any) => {
  return request(`/admin/banners/${id}`, {
    method: "PUT",
    body: JSON.stringify(bannerData),
  });
};

export const apiDeleteBanner = async (id: string) => {
  const res = await request(`/admin/banners/${id}`, {
    method: "DELETE",
  });
  if (!res.success) {
    return request(`/banners/admin/${id}`, {
      method: "DELETE",
    });
  }
  return res;
};



