import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";

export interface ShiprocketActivity {
  date: string;
  status: string;
  activity: string;
  location: string;
  label?: string;
}

export interface ShiprocketMeta {
  synced: boolean;
  shiprocketOrderId: string | null;
  shiprocketShipmentId: string | null;
  awbCode: string | null;
  courierName: string | null;
  shiprocketStatus: string | null;
  trackingUrl: string | null;
  etd: string | null;
  syncedAt: string | null;
  lastTrackedAt: string | null;
  activities: ShiprocketActivity[];
}

export interface ShiprocketPushResult {
  meta: ShiprocketMeta;
  awbWarning?: string;
  alreadySynced?: boolean;
}

export interface ShiprocketTrackResult {
  meta: ShiprocketMeta;
  mappedOrderStatus?: string;
  trackingTimeline: Array<{
    status: string;
    title: string;
    timestamp: string;
    location?: string;
    completed: boolean;
  }>;
  source: "shiprocket_live" | "shiprocket_order" | "local";
}

const getBaseUrl = (): string =>
  (process.env.SHIPROCKET_BASE_URL || "https://apiv2.shiprocket.in/v1/external").replace(
    /\/+$/,
    ""
  );

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;
let inflightTokenPromise: Promise<string> | null = null;

export const isShiprocketConfigured = (): boolean =>
  Boolean(process.env.SR_API_EMAIL && process.env.SR_API_PASSWORD);

export const hasOrderShiprocketColumns = (): boolean =>
  Boolean((Prisma as any)?.OrderScalarFieldEnum?.shiprocketOrderId);

/**
 * Authenticates against Shiprocket REST API and caches the JWT token (valid 10 days; refreshed after 8 days).
 */
export async function getShiprocketToken(forceRefresh = false): Promise<string> {
  const now = Date.now();
  if (!forceRefresh && cachedToken && now < cachedTokenExpiresAt) {
    return cachedToken;
  }
  if (!forceRefresh && inflightTokenPromise) {
    return inflightTokenPromise;
  }

  const email = process.env.SR_API_EMAIL;
  const password = process.env.SR_API_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Shiprocket credentials are missing. Configure SR_API_EMAIL and SR_API_PASSWORD in backend/.env."
    );
  }

  inflightTokenPromise = (async () => {
    const res = await fetch(`${getBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok || !data?.token) {
      const detail =
        data?.message ||
        (typeof data?.errors === "object" ? JSON.stringify(data.errors) : "") ||
        `HTTP ${res.status}`;
      throw new Error(`Shiprocket authentication failed: ${detail}`);
    }

    cachedToken = String(data.token);
    // Refresh after 8 days (Shiprocket tokens expire after 10 days)
    cachedTokenExpiresAt = Date.now() + 8 * 24 * 60 * 60 * 1000;
    return cachedToken;
  })();

  try {
    return await inflightTokenPromise;
  } finally {
    inflightTokenPromise = null;
  }
}

async function shiprocketRequest<T = any>(
  endpoint: string,
  init: RequestInit = {},
  retryOnUnauthorized = true
): Promise<T> {
  const token = await getShiprocketToken(false);
  const url = `${getBaseUrl()}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });

  if (res.status === 401 && retryOnUnauthorized) {
    await getShiprocketToken(true);
    return shiprocketRequest<T>(endpoint, init, false);
  }

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorDetail =
      data?.message ||
      (data?.errors && typeof data.errors === "object"
        ? Object.values(data.errors).flat().join("; ")
        : "") ||
      `Shiprocket API error (${res.status})`;
    const err: any = new Error(errorDetail);
    err.statusCode = res.status;
    err.payload = data;
    throw err;
  }

  return data as T;
}

const formatShiprocketOrderDate = (input?: Date | string | null): string => {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const normalizePhone10 = (raw?: string | null): string => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return "9999999999";
};

const splitCustomerName = (fullName?: string | null): { first: string; last: string } => {
  const cleaned = String(fullName || "Zhaevaah Patron").trim().replace(/\s+/g, " ");
  const parts = cleaned.split(" ");
  if (parts.length <= 1) {
    return { first: parts[0] || "Patron", last: "." };
  }
  return {
    first: parts[0],
    last: parts.slice(1).join(" "),
  };
};

export const mapShiprocketStatusToOrderStatus = (
  srStatus?: string | null,
  currentOrderStatus?: string
): string | undefined => {
  const upper = String(srStatus || "").trim().toUpperCase();
  if (!upper) return undefined;

  if (upper.includes("DELIVERED") && !upper.includes("UNDELIVERED") && !upper.includes("RTO")) {
    return "DELIVERED";
  }
  if (upper.includes("CANCEL")) {
    return "CANCELLED";
  }
  if (
    upper.includes("OUT FOR DELIVERY") ||
    upper.includes("IN TRANSIT") ||
    upper.includes("IN-TRANSIT") ||
    upper.includes("REACHED AT DESTINATION") ||
    upper.includes("DISPATCHED")
  ) {
    return "IN_TRANSIT";
  }
  if (
    upper.includes("SHIPPED") ||
    upper.includes("PICKED UP") ||
    upper.includes("PICKUP") ||
    upper.includes("MANIFEST") ||
    upper.includes("AWB ASSIGNED") ||
    upper.includes("READY TO SHIP")
  ) {
    return "SHIPPED";
  }
  if (upper === "NEW" || upper === "PKP" || upper === "PROCESSING") {
    // Do not downgrade manually advanced HALLMARKED / SHIPPED statuses back to PROCESSING
    if (
      currentOrderStatus &&
      ["HALLMARKED", "SHIPPED", "IN_TRANSIT", "DELIVERED"].includes(currentOrderStatus)
    ) {
      return currentOrderStatus;
    }
    return "PROCESSING";
  }
  return undefined;
};

export const buildShiprocketTimeline = (
  order: any,
  meta: Partial<ShiprocketMeta>,
  mappedStatus?: string
) => {
  const status = (mappedStatus || order?.orderStatus || "CONFIRMED").toUpperCase();
  const placedAt = formatShiprocketOrderDate(order?.createdAt);
  const courierLabel = meta.courierName || order?.carrier || "Shiprocket Courier";
  const shippedDone = ["SHIPPED", "IN_TRANSIT", "DELIVERED"].includes(status);
  const transitDone = ["IN_TRANSIT", "DELIVERED"].includes(status);
  const deliveredDone = status === "DELIVERED";

  const baseSteps = [
    {
      status: "CONFIRMED",
      title: "Order Confirmed & Insured",
      timestamp: placedAt,
      completed: true,
    },
    {
      status: "PROCESSING",
      title: meta.shiprocketOrderId
        ? `Synced with Shiprocket (#${meta.shiprocketOrderId})`
        : "Atelier Inspection & BIS Certification",
      timestamp: meta.syncedAt
        ? formatShiprocketOrderDate(meta.syncedAt)
        : status !== "PENDING"
        ? "Completed"
        : "",
      completed: status !== "PENDING",
    },
    {
      status: "SHIPPED",
      title: meta.awbCode
        ? `Dispatched via ${courierLabel} (AWB: ${meta.awbCode})`
        : `Ready for Dispatch (${courierLabel})`,
      timestamp: shippedDone
        ? meta.lastTrackedAt
          ? formatShiprocketOrderDate(meta.lastTrackedAt)
          : "Dispatched"
        : "",
      completed: shippedDone,
    },
    {
      status: "IN_TRANSIT",
      title: meta.shiprocketStatus
        ? `Courier Status: ${meta.shiprocketStatus}`
        : "In Transit to Destination",
      timestamp: transitDone ? meta.etd || "En Route" : "",
      completed: transitDone,
    },
    {
      status: "DELIVERED",
      title: "Delivered (OTP / Signature Verified)",
      timestamp: deliveredDone ? "Delivered" : meta.etd ? `Est. ${meta.etd}` : "",
      completed: deliveredDone,
    },
  ];

  return baseSteps;
};

/**
 * Reads Shiprocket fields cleanly regardless of whether Prisma client has been regenerated on Windows.
 */
export async function readRawShiprocketFieldsForOrders(
  orderIds: string[]
): Promise<Map<string, Partial<ShiprocketMeta>>> {
  const result = new Map<string, Partial<ShiprocketMeta>>();
  if (!orderIds.length || typeof (prisma as any).$runCommandRaw !== "function") {
    return result;
  }

  try {
    const objectIds = orderIds
      .filter((id) => /^[a-f\d]{24}$/i.test(id))
      .map((id) => ({ $oid: id }));

    if (!objectIds.length) return result;

    const rawRes: any = await (prisma as any).$runCommandRaw({
      find: "Order",
      filter: { _id: { $in: objectIds } },
      projection: {
        _id: 1,
        shiprocketOrderId: 1,
        shiprocketShipmentId: 1,
        shiprocketAwb: 1,
        shiprocketStatus: 1,
        shiprocketSynced: 1,
        shiprocketSyncedAt: 1,
        shiprocketTrackingUrl: 1,
        shiprocketMeta: 1,
      },
    });

    const docs: any[] = rawRes?.cursor?.firstBatch || [];
    for (const doc of docs) {
      const id =
        typeof doc._id === "string"
          ? doc._id
          : doc._id?.$oid
          ? String(doc._id.$oid)
          : String(doc._id || "");
      if (!id) continue;

      const embeddedMeta = doc.shiprocketMeta || {};
      const srOrderId = doc.shiprocketOrderId || embeddedMeta.shiprocketOrderId || null;
      const srShipmentId = doc.shiprocketShipmentId || embeddedMeta.shiprocketShipmentId || null;
      const awb = doc.shiprocketAwb || embeddedMeta.awbCode || null;
      const synced = Boolean(
        doc.shiprocketSynced || embeddedMeta.synced || srOrderId || srShipmentId
      );

      result.set(id, {
        synced,
        shiprocketOrderId: srOrderId ? String(srOrderId) : null,
        shiprocketShipmentId: srShipmentId ? String(srShipmentId) : null,
        awbCode: awb ? String(awb) : null,
        courierName: embeddedMeta.courierName || null,
        shiprocketStatus: doc.shiprocketStatus || embeddedMeta.shiprocketStatus || null,
        trackingUrl: doc.shiprocketTrackingUrl || embeddedMeta.trackingUrl || null,
        etd: embeddedMeta.etd || null,
        syncedAt:
          doc.shiprocketSyncedAt?.$date ||
          (doc.shiprocketSyncedAt ? String(doc.shiprocketSyncedAt) : null) ||
          embeddedMeta.syncedAt ||
          null,
        lastTrackedAt: embeddedMeta.lastTrackedAt || null,
        activities: Array.isArray(embeddedMeta.activities) ? embeddedMeta.activities : [],
      });
    }
  } catch (err) {
    console.warn("[Shiprocket] Raw read fallback notice:", (err as any)?.message);
  }

  return result;
}

export function extractShiprocketMeta(
  order: any,
  rawOverlay?: Partial<ShiprocketMeta>
): ShiprocketMeta {
  const srOrderId =
    rawOverlay?.shiprocketOrderId ||
    order?.shiprocketOrderId ||
    null;
  const srShipmentId =
    rawOverlay?.shiprocketShipmentId ||
    order?.shiprocketShipmentId ||
    null;
  const awbCode =
    rawOverlay?.awbCode ||
    order?.shiprocketAwb ||
    (order?.carrier?.toLowerCase().includes("shiprocket") ? order?.trackingNumber : null) ||
    null;
  const synced = Boolean(
    rawOverlay?.synced || order?.shiprocketSynced || srOrderId || srShipmentId
  );

  return {
    synced,
    shiprocketOrderId: srOrderId ? String(srOrderId) : null,
    shiprocketShipmentId: srShipmentId ? String(srShipmentId) : null,
    awbCode: awbCode ? String(awbCode) : null,
    courierName:
      rawOverlay?.courierName ||
      (order?.carrier && !order.carrier.toLowerCase().includes("bluedart")
        ? order.carrier
        : null),
    shiprocketStatus: rawOverlay?.shiprocketStatus || order?.shiprocketStatus || null,
    trackingUrl: rawOverlay?.trackingUrl || order?.shiprocketTrackingUrl || null,
    etd: rawOverlay?.etd || order?.deliveryEstimate || null,
    syncedAt:
      rawOverlay?.syncedAt ||
      (order?.shiprocketSyncedAt ? new Date(order.shiprocketSyncedAt).toISOString() : null),
    lastTrackedAt: rawOverlay?.lastTrackedAt || null,
    activities: Array.isArray(rawOverlay?.activities) ? rawOverlay!.activities : [],
  };
}

export async function persistOrderShiprocketState(
  order: any,
  meta: ShiprocketMeta,
  extraOrderUpdates: {
    orderStatus?: string;
    carrier?: string;
    trackingNumber?: string | null;
    deliveryEstimate?: string | null;
    trackingTimeline?: any;
  } = {}
): Promise<any> {
  const prismaData: any = {};
  if (extraOrderUpdates.orderStatus) prismaData.orderStatus = extraOrderUpdates.orderStatus;
  if (extraOrderUpdates.carrier) prismaData.carrier = extraOrderUpdates.carrier;
  if (extraOrderUpdates.trackingNumber !== undefined) {
    prismaData.trackingNumber = extraOrderUpdates.trackingNumber;
  }
  if (extraOrderUpdates.deliveryEstimate !== undefined) {
    prismaData.deliveryEstimate = extraOrderUpdates.deliveryEstimate;
  }
  if (extraOrderUpdates.trackingTimeline !== undefined) {
    prismaData.trackingTimeline = extraOrderUpdates.trackingTimeline;
  }

  if (hasOrderShiprocketColumns()) {
    prismaData.shiprocketOrderId = meta.shiprocketOrderId;
    prismaData.shiprocketShipmentId = meta.shiprocketShipmentId;
    prismaData.shiprocketAwb = meta.awbCode;
    prismaData.shiprocketStatus = meta.shiprocketStatus;
    prismaData.shiprocketSynced = meta.synced;
    prismaData.shiprocketSyncedAt = meta.syncedAt ? new Date(meta.syncedAt) : new Date();
    prismaData.shiprocketTrackingUrl = meta.trackingUrl;
  }

  let updatedOrder = order;
  if (Object.keys(prismaData).length > 0) {
    updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: prismaData,
    });
  }

  // Always store full Shiprocket metadata directly onto MongoDB document so tracking & activities persist cleanly even without Prisma regeneration
  if (typeof (prisma as any).$runCommandRaw === "function" && /^[a-f\d]{24}$/i.test(order.id)) {
    try {
      await (prisma as any).$runCommandRaw({
        update: "Order",
        updates: [
          {
            q: { _id: { $oid: order.id } },
            u: {
              $set: {
                shiprocketOrderId: meta.shiprocketOrderId,
                shiprocketShipmentId: meta.shiprocketShipmentId,
                shiprocketAwb: meta.awbCode,
                shiprocketStatus: meta.shiprocketStatus,
                shiprocketSynced: meta.synced,
                shiprocketSyncedAt: meta.syncedAt ? new Date(meta.syncedAt).toISOString() : new Date().toISOString(),
                shiprocketTrackingUrl: meta.trackingUrl,
                shiprocketMeta: meta,
              },
            },
          },
        ],
      });
    } catch (err) {
      console.warn("[Shiprocket] MongoDB $set notice:", (err as any)?.message);
    }
  }

  return attachShiprocketFields(updatedOrder, meta);
}

export function attachShiprocketFields(order: any, meta: ShiprocketMeta) {
  return {
    ...order,
    shiprocketSynced: meta.synced,
    shiprocketOrderId: meta.shiprocketOrderId,
    shiprocketShipmentId: meta.shiprocketShipmentId,
    shiprocketAwb: meta.awbCode,
    shiprocketCourier: meta.courierName,
    shiprocketStatus: meta.shiprocketStatus,
    shiprocketTrackingUrl: meta.trackingUrl,
    shiprocketSyncedAt: meta.syncedAt,
    shiprocketLastTrackedAt: meta.lastTrackedAt,
    shiprocketActivities: meta.activities,
    shiprocketMeta: meta,
  };
}

export async function enrichOrderWithShiprocket<T extends { id: string }>(order: T): Promise<any> {
  const overlayMap = await readRawShiprocketFieldsForOrders([order.id]);
  const meta = extractShiprocketMeta(order, overlayMap.get(order.id));
  return attachShiprocketFields(order, meta);
}

export async function enrichOrdersWithShiprocket<T extends { id: string }>(orders: T[]): Promise<any[]> {
  if (!orders.length) return [];
  const overlayMap = await readRawShiprocketFieldsForOrders(orders.map((o) => o.id));
  return orders.map((order) => {
    const meta = extractShiprocketMeta(order, overlayMap.get(order.id));
    return attachShiprocketFields(order, meta);
  });
}

async function lookupExistingShiprocketOrder(orderNumber: string): Promise<any | null> {
  try {
    const searchRes: any = await shiprocketRequest(
      `/orders?search=${encodeURIComponent(orderNumber)}`,
      { method: "GET" }
    );
    const list: any[] = Array.isArray(searchRes?.data) ? searchRes.data : [];
    const exact = list.find(
      (o) =>
        String(o?.channel_order_id || "").trim().toLowerCase() ===
        orderNumber.trim().toLowerCase()
    );
    return exact || list[0] || null;
  } catch {
    return null;
  }
}

/**
 * Pushes a local ZHAEVAAH order to Shiprocket (`POST /orders/create/adhoc`) and optionally assigns an AWB.
 */
export async function pushOrderToShiprocket(rawOrder: any): Promise<ShiprocketPushResult> {
  const existingMap = await readRawShiprocketFieldsForOrders([rawOrder.id]);
  const existingMeta = extractShiprocketMeta(rawOrder, existingMap.get(rawOrder.id));

  if (existingMeta.synced && existingMeta.shiprocketOrderId) {
    return {
      meta: existingMeta,
      alreadySynced: true,
    };
  }

  const addr = (rawOrder.shippingAddress || {}) as Record<string, any>;
  const { first, last } = splitCustomerName(rawOrder.customerName);
  const rawItems: any[] = Array.isArray(rawOrder.items) ? rawOrder.items : [];

  const orderItems = rawItems.length
    ? rawItems.map((item, idx) => {
        const qty = Math.max(1, Number(item.quantity || item.qty || 1));
        const unitPrice = Math.max(1, Math.round(Number(item.price || rawOrder.totalAmount || 100)));
        return {
          name: String(item.name || `Zhaevaah Jewellery #${idx + 1}`).slice(0, 120),
          sku: String(item.sku || item.productId || `ZHV-${idx + 1}`).slice(0, 48),
          units: qty,
          selling_price: unitPrice,
          discount: 0,
          tax: 0,
          hsn: 7113,
        };
      })
    : [
        {
          name: `Zhaevaah Fine Jewellery Order ${rawOrder.orderNumber}`,
          sku: rawOrder.orderNumber,
          units: 1,
          selling_price: Math.max(1, Math.round(Number(rawOrder.totalAmount || 100))),
          discount: 0,
          tax: 0,
          hsn: 7113,
        },
      ];

  const itemsSubTotal = orderItems.reduce(
    (sum, item) => sum + item.selling_price * item.units,
    0
  );
  const subTotal = Math.max(
    1,
    Math.round(Number(rawOrder.totalAmount || itemsSubTotal || 100))
  );

  const isCod =
    String(rawOrder.paymentMethod || "").toUpperCase() === "COD" ||
    String(rawOrder.paymentMethod || "").toUpperCase().includes("CASH");

  const payload = {
    order_id: rawOrder.orderNumber,
    order_date: formatShiprocketOrderDate(rawOrder.createdAt),
    pickup_location: process.env.SR_PICKUP_LOCATION || "Primary",
    comment: rawOrder.orderNote || rawOrder.giftNote || "ZHAEVAAH Insured Fine Jewellery",
    billing_customer_name: first,
    billing_last_name: last,
    billing_address: String(addr.street || addr.address || addr.line1 || "Main Road").slice(0, 180),
    billing_address_2: String(addr.landmark || addr.line2 || "").slice(0, 120),
    billing_city: String(addr.city || "Mumbai"),
    billing_pincode: String(addr.pincode || addr.zip || addr.postalCode || process.env.SR_PICKUP_PINCODE || "400001")
      .replace(/\D/g, "")
      .slice(0, 6),
    billing_state: String(addr.state || "Maharashtra"),
    billing_country: String(addr.country || "India"),
    billing_email: String(rawOrder.customerEmail || "orders@zhaevaah.com"),
    billing_phone: normalizePhone10(rawOrder.customerPhone),
    shipping_is_billing: true,
    order_items: orderItems,
    payment_method: isCod ? "COD" : "Prepaid",
    shipping_charges: Number(rawOrder.shippingFee || 0),
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: Number(rawOrder.discount || 0),
    sub_total: subTotal,
    length: 15,
    breadth: 12,
    height: 6,
    weight: 0.25,
  };

  let createRes: any = null;
  let awbWarning: string | undefined;

  try {
    createRes = await shiprocketRequest("/orders/create/adhoc", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err: any) {
    const msg = String(err?.message || "").toLowerCase();
    // If Shiprocket says order_id already exists, look it up cleanly
    if (msg.includes("already") || msg.includes("duplicate") || msg.includes("exist")) {
      const recovered = await lookupExistingShiprocketOrder(rawOrder.orderNumber);
      if (!recovered) throw err;
      createRes = {
        order_id: recovered.id,
        shipment_id: recovered.shipments?.[0]?.id || recovered.shipment_id,
        status: recovered.status,
        awb_code: recovered.shipments?.[0]?.awb || recovered.awb_code || "",
        courier_name: recovered.shipments?.[0]?.courier || recovered.courier_name || "",
      };
    } else {
      throw err;
    }
  }

  let shiprocketOrderId = createRes?.order_id ? String(createRes.order_id) : null;
  let shiprocketShipmentId = createRes?.shipment_id ? String(createRes.shipment_id) : null;
  let awbCode: string | null = createRes?.awb_code ? String(createRes.awb_code) : null;
  let courierName: string | null = createRes?.courier_name ? String(createRes.courier_name) : null;
  let shiprocketStatus: string = String(createRes?.status || "NEW");

  // Best-effort AWB assignment if shipment_id is present and no AWB assigned yet
  if (shiprocketShipmentId && !awbCode) {
    try {
      const awbRes: any = await shiprocketRequest("/courier/assign/awb", {
        method: "POST",
        body: JSON.stringify({ shipment_id: Number(shiprocketShipmentId) }),
      });
      const assigned = awbRes?.response?.data;
      if (assigned?.awb_code) {
        awbCode = String(assigned.awb_code);
        courierName = assigned.courier_name ? String(assigned.courier_name) : courierName;
        shiprocketStatus = "AWB ASSIGNED";
      }
    } catch (awbErr: any) {
      awbWarning = awbErr?.message || "Order synced in Shiprocket; assign AWB from courier panel when ready.";
    }
  }

  const nowIso = new Date().toISOString();
  const meta: ShiprocketMeta = {
    synced: Boolean(shiprocketOrderId || shiprocketShipmentId),
    shiprocketOrderId,
    shiprocketShipmentId,
    awbCode,
    courierName: courierName || "Shiprocket",
    shiprocketStatus,
    trackingUrl: awbCode ? `https://shiprocket.co/tracking/${awbCode}` : null,
    etd: rawOrder.deliveryEstimate || null,
    syncedAt: nowIso,
    lastTrackedAt: nowIso,
    activities: existingMeta.activities || [],
  };

  return { meta, awbWarning };
}

function parseShiprocketActivities(trackingData: any): ShiprocketActivity[] {
  const rawList: any[] = Array.isArray(trackingData?.shipment_track_activities)
    ? trackingData.shipment_track_activities
    : [];
  return rawList.map((act) => ({
    date: String(act?.date || ""),
    status: String(act?.["sr-status-label"] || act?.status || "UPDATE"),
    activity: String(act?.activity || act?.status || "Shipment scan updated"),
    location: String(act?.location || ""),
    label: act?.["sr-status-label"] ? String(act["sr-status-label"]) : undefined,
  }));
}

/**
 * Fetches live tracking and order status from the Shiprocket backend for a given order.
 */
export async function fetchOrderStatusFromShiprocket(rawOrder: any): Promise<ShiprocketTrackResult> {
  const existingMap = await readRawShiprocketFieldsForOrders([rawOrder.id]);
  let meta = extractShiprocketMeta(rawOrder, existingMap.get(rawOrder.id));

  if (!isShiprocketConfigured()) {
    return {
      meta,
      trackingTimeline: buildShiprocketTimeline(rawOrder, meta),
      source: "local",
    };
  }

  // If unsynced locally, still check if Shiprocket already has this channel order_id
  if (!meta.synced && rawOrder.orderNumber) {
    const found = await lookupExistingShiprocketOrder(rawOrder.orderNumber);
    if (found) {
      meta = {
        ...meta,
        synced: true,
        shiprocketOrderId: found.id ? String(found.id) : meta.shiprocketOrderId,
        shiprocketShipmentId:
          found.shipments?.[0]?.id
            ? String(found.shipments[0].id)
            : found.shipment_id
            ? String(found.shipment_id)
            : meta.shiprocketShipmentId,
        awbCode:
          found.shipments?.[0]?.awb
            ? String(found.shipments[0].awb)
            : found.awb_code || meta.awbCode,
        courierName:
          found.shipments?.[0]?.courier || found.courier_name || meta.courierName,
        shiprocketStatus: found.status || meta.shiprocketStatus,
        syncedAt: meta.syncedAt || new Date().toISOString(),
      };
    }
  }

  if (!meta.synced && !meta.awbCode && !meta.shiprocketShipmentId && !meta.shiprocketOrderId) {
    return {
      meta,
      trackingTimeline: buildShiprocketTimeline(rawOrder, meta),
      source: "local",
    };
  }

  let trackingData: any = null;
  let source: "shiprocket_live" | "shiprocket_order" | "local" = "shiprocket_order";

  // 1. Track by AWB (richest real-time courier scan endpoint)
  if (meta.awbCode) {
    try {
      const res: any = await shiprocketRequest(
        `/courier/track/awb/${encodeURIComponent(meta.awbCode)}`
      );
      trackingData = res?.tracking_data || res?.[meta.awbCode]?.tracking_data || null;
      if (trackingData) source = "shiprocket_live";
    } catch {
      // Fallback to shipment / order lookup below
    }
  }

  // 2. Track by Shipment ID
  if (!trackingData && meta.shiprocketShipmentId) {
    try {
      const res: any = await shiprocketRequest(
        `/courier/track/shipment/${encodeURIComponent(meta.shiprocketShipmentId)}`
      );
      trackingData =
        res?.tracking_data || res?.[meta.shiprocketShipmentId]?.tracking_data || null;
      if (trackingData) source = "shiprocket_live";
    } catch {
      // Fallback to order show endpoint below
    }
  }

  // 3. Fallback: inspect Shiprocket Order Details directly (`GET /orders/show/:id`)
  if (meta.shiprocketOrderId && (!trackingData || !meta.awbCode)) {
    try {
      const orderRes: any = await shiprocketRequest(
        `/orders/show/${encodeURIComponent(meta.shiprocketOrderId)}`
      );
      const srOrder = orderRes?.data;
      if (srOrder) {
        const shipment = Array.isArray(srOrder.shipments) ? srOrder.shipments[0] : srOrder.shipments;
        meta.shiprocketStatus = srOrder.status || shipment?.status || meta.shiprocketStatus;
        meta.awbCode = shipment?.awb || meta.awbCode;
        meta.courierName = shipment?.courier || meta.courierName;
        meta.shiprocketShipmentId = shipment?.id ? String(shipment.id) : meta.shiprocketShipmentId;
        meta.etd = shipment?.etd || meta.etd;

        // If we just discovered an AWB, pull live courier activities now
        if (meta.awbCode && !trackingData) {
          try {
            const awbRes: any = await shiprocketRequest(
              `/courier/track/awb/${encodeURIComponent(meta.awbCode)}`
            );
            trackingData =
              awbRes?.tracking_data || awbRes?.[meta.awbCode]?.tracking_data || null;
            if (trackingData) source = "shiprocket_live";
          } catch {
            // Keep order-level info
          }
        }
      }
    } catch {
      // Keep last known meta
    }
  }

  if (trackingData) {
    const trackRow = Array.isArray(trackingData.shipment_track)
      ? trackingData.shipment_track[0]
      : null;

    if (trackRow) {
      meta.awbCode = trackRow.awb_code || meta.awbCode;
      meta.courierName = trackRow.courier_name || meta.courierName;
      meta.shiprocketStatus =
        trackRow.current_status || meta.shiprocketStatus;
      meta.etd = trackingData.etd || trackRow.edd || meta.etd;
    }

    if (trackingData.track_url) {
      meta.trackingUrl = String(trackingData.track_url);
    } else if (meta.awbCode) {
      meta.trackingUrl = `https://shiprocket.co/tracking/${meta.awbCode}`;
    }

    const parsedActivities = parseShiprocketActivities(trackingData);
    if (parsedActivities.length > 0) {
      meta.activities = parsedActivities;
      if (!meta.shiprocketStatus) {
        meta.shiprocketStatus = parsedActivities[0].label || parsedActivities[0].status;
      }
    }
  }

  meta.lastTrackedAt = new Date().toISOString();

  const mappedOrderStatus = mapShiprocketStatusToOrderStatus(
    meta.shiprocketStatus,
    rawOrder.orderStatus
  );

  const trackingTimeline = buildShiprocketTimeline(rawOrder, meta, mappedOrderStatus);

  return {
    meta,
    mappedOrderStatus,
    trackingTimeline,
    source,
  };
}
