"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import TopBanner from "../../components/TopBanner";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import CartDrawer from "../../components/CartDrawer";
import QuickViewModal from "../../components/QuickViewModal";
import SearchModal from "../../components/SearchModal";
import Toast from "../../components/Toast";
import { StoreProvider } from "../../context/StoreContext";
import { apiTrackOrder, apiDownloadOrderInvoicePdf } from "../../lib/api";
import {
  Package,
  Search,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Clock,
  MapPin,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Check,
  FileDown,
} from "lucide-react";

interface TimelineStep {
  status?: string;
  title: string;
  timestamp?: string;
  completed?: boolean;
}

interface ShiprocketActivity {
  date: string;
  status: string;
  activity: string;
  location: string;
  label?: string;
}

interface TrackedOrder {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentMethod?: string;
  paymentStatus?: string;
  totalAmount?: number;
  carrier?: string;
  trackingNumber?: string | null;
  deliveryEstimate?: string | null;
  createdAt?: string;
  shippingAddress?: {
    city?: string;
    state?: string;
    pincode?: string;
    street?: string;
  };
  items?: Array<{
    id?: string;
    name?: string;
    title?: string;
    quantity?: number;
    qty?: number;
    price?: number;
    image?: string;
  }>;
  trackingTimeline?: TimelineStep[];
  shiprocketSynced?: boolean;
  shiprocketOrderId?: string | null;
  shiprocketShipmentId?: string | null;
  shiprocketAwb?: string | null;
  shiprocketCourier?: string | null;
  shiprocketStatus?: string | null;
  shiprocketTrackingUrl?: string | null;
  shiprocketActivities?: ShiprocketActivity[];
}

function OrderStatusContent() {
  const searchParams = useSearchParams();
  const initialOrderQuery = searchParams.get("order") || "";

  const [orderInput, setOrderInput] = useState(initialOrderQuery);
  const [contactInput, setContactInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [trackSource, setTrackSource] = useState<string>("local");

  const performLookup = async (orderNumber: string, contact?: string, isRefresh = false) => {
    const cleanOrder = orderNumber.trim();
    if (!cleanOrder) {
      setErrorMsg("Please enter an Order Number (e.g. ZH-12345) or AWB number.");
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMsg(null);

    try {
      const res = await apiTrackOrder(cleanOrder, contact);
      if (res?.success && res?.order) {
        setTrackedOrder(res.order);
        setTrackSource(res.source || "local");
      } else {
        setTrackedOrder(null);
        setErrorMsg(res?.message || "Order not found. Please verify your Order ID and contact.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to connect to tracking server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (initialOrderQuery) {
      setOrderInput(initialOrderQuery);
      performLookup(initialOrderQuery);
    }
  }, [initialOrderQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(orderInput, contactInput);
  };

  const timelineSteps: TimelineStep[] =
    Array.isArray(trackedOrder?.trackingTimeline) && trackedOrder!.trackingTimeline!.length > 0
      ? trackedOrder!.trackingTimeline!
      : [
          { status: "CONFIRMED", title: "Order Confirmed", timestamp: "", completed: true },
          { status: "PROCESSING", title: "Quality & Hallmarking", timestamp: "", completed: false },
          { status: "SHIPPED", title: "Dispatched via Courier", timestamp: "", completed: false },
          { status: "DELIVERED", title: "Delivered", timestamp: "", completed: false },
        ];

  const activities = Array.isArray(trackedOrder?.shiprocketActivities)
    ? trackedOrder!.shiprocketActivities!
    : [];

  return (
    <main className="flex-1 bg-[#FCFBF9] py-12 sm:py-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[11px] sm:text-xs uppercase font-bold tracking-[0.22em] text-[#B8933F] block mb-2">
            Live Shiprocket Courier Tracking
          </span>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1C1208] tracking-tight mb-3">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-[#6E675F] leading-relaxed">
            Enter your ZHAEVAAH Order Number or AWB tracking code to view real-time dispatch milestones, courier scans, and insured delivery estimates.
          </p>
        </div>

        {/* Search Card + Live Result */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Lookup Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white border border-[#EAE3D5] rounded-xs p-6 shadow-xs space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1C1208] mb-1.5 uppercase tracking-wider">
                Order Number or AWB Code <span className="text-[#B8933F]">*</span>
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#A89F95] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={orderInput}
                  onChange={(e) => setOrderInput(e.target.value)}
                  placeholder="e.g. ZH-89421"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF9F7] border border-[#DDD5C7] rounded-xs text-xs text-[#1C1208] focus:outline-none focus:border-[#B8933F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1208] mb-1.5 uppercase tracking-wider">
                Email or Phone (Optional Verification)
              </label>
              <input
                type="text"
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder="Registered email or 10-digit phone"
                className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#DDD5C7] rounded-xs text-xs text-[#1C1208] focus:outline-none focus:border-[#B8933F]"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xs text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-5 bg-[#B8933F] hover:bg-[#9E792B] disabled:opacity-60 text-white text-xs uppercase font-bold tracking-wider rounded-xs shadow-sm flex items-center justify-center gap-2 transition-colors active:scale-95 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Fetching Live Status...</span>
                </>
              ) : (
                <>
                  <Package className="w-4 h-4" />
                  <span>Track Live Status</span>
                </>
              )}
            </button>

            <div className="pt-3 border-t border-[#EAE3D5] text-[11px] text-[#767069] space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B8933F]" />
                <span>100% insured delivery via Shiprocket partner couriers</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#B8933F]" />
                <span>Signed-in customers can view all orders inside My Profile</span>
              </div>
            </div>
          </form>

          {/* Right Result Card */}
          <div className="lg:col-span-7 bg-white border border-[#EAE3D5] rounded-xs p-6 shadow-xs space-y-6">
            {!trackedOrder ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#FAF6EE] border border-[#EAE3D5] flex items-center justify-center">
                  <Truck className="w-6 h-6 text-[#B8933F]" />
                </div>
                <h2 className="font-montserrat text-base font-bold text-[#1C1208]">
                  Enter Your Order Number to Begin
                </h2>
                <p className="text-xs text-[#767069] max-w-md mx-auto leading-relaxed">
                  Once your order is confirmed and synced with Shiprocket logistics, live shipment milestones, AWB details, and hub scan updates appear here automatically.
                </p>
              </div>
            ) : (
              <>
                {/* Top Summary */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE3D5] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-[#B8933F] bg-[#B8933F]/10 px-2 py-0.5 rounded-xs">
                        {trackedOrder.shiprocketStatus || trackedOrder.orderStatus}
                      </span>
                      {trackedOrder.shiprocketSynced && (
                        <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-xs">
                          Shiprocket Live {trackSource === "shiprocket_live" ? "• Synced" : ""}
                        </span>
                      )}
                    </div>
                    <h2 className="font-montserrat text-lg font-bold text-[#1C1208]">
                      Order #{trackedOrder.orderNumber}
                    </h2>
                    {trackedOrder.createdAt && (
                      <p className="text-[11px] text-[#767069]">
                        Placed on{" "}
                        {new Date(trackedOrder.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => performLookup(trackedOrder.orderNumber, contactInput, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF9F7] hover:bg-[#F2ECE2] border border-[#EAE3D5] text-[11px] font-semibold text-[#1C1208] rounded-xs cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#B8933F] ${refreshing ? "animate-spin" : ""}`} />
                      <span>{refreshing ? "Refreshing..." : "Refresh Live"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={async () => {
                        setDownloadingPdf(true);
                        const res = await apiDownloadOrderInvoicePdf(
                          trackedOrder.orderNumber,
                          contactInput
                        );
                        setDownloadingPdf(false);
                        if (!res.success && res.message) {
                          setErrorMsg(res.message);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B8933F] hover:bg-[#9E792B] disabled:opacity-60 text-white text-[11px] font-semibold rounded-xs cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>{downloadingPdf ? "Downloading..." : "Invoice PDF"}</span>
                    </button>

                    {trackedOrder.shiprocketTrackingUrl && (
                      <a
                        href={trackedOrder.shiprocketTrackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1C1208] hover:bg-[#332210] text-white text-[11px] font-semibold rounded-xs"
                      >
                        <span>Courier Portal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAF9F7] p-3.5 border border-[#EAE3D5] rounded-xs text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#767069] block">
                      Courier Partner
                    </span>
                    <span className="font-semibold text-[#1C1208]">
                      {trackedOrder.shiprocketCourier || trackedOrder.carrier || "Shiprocket"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#767069] block">
                      AWB Number
                    </span>
                    <span className="font-mono font-semibold text-[#B8933F]">
                      {trackedOrder.shiprocketAwb || trackedOrder.trackingNumber || "Pending"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#767069] block">
                      Destination
                    </span>
                    <span className="font-semibold text-[#1C1208] flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#B8933F]" />
                      {trackedOrder.shippingAddress?.city
                        ? `${trackedOrder.shippingAddress.city}, ${trackedOrder.shippingAddress.state || ""}`
                        : "India"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#767069] block">
                      Est. Delivery
                    </span>
                    <span className="font-semibold text-[#1C1208]">
                      {trackedOrder.deliveryEstimate || "3-5 Business Days"}
                    </span>
                  </div>
                </div>

                {/* Milestone Stepper */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1208] mb-3">
                    Delivery Milestones
                  </h3>
                  <div className="space-y-4 pl-3 border-l-2 border-[#EAE3D5] ml-2">
                    {timelineSteps.map((step, idx) => (
                      <div key={idx} className="relative pl-5">
                        <span
                          className={`absolute -left-[21px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center border ${
                            step.completed
                              ? "bg-[#B8933F] border-[#B8933F] text-white"
                              : "bg-white border-[#D6CEC2] text-[#767069]"
                          }`}
                        >
                          {step.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            className={`text-xs font-semibold ${
                              step.completed ? "text-[#1C1208]" : "text-[#767069]"
                            }`}
                          >
                            {step.title}
                          </p>
                          {step.timestamp && (
                            <span className="text-[10px] text-[#767069]">{step.timestamp}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Detailed Live Shiprocket Scans */}
                {activities.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1208] mb-2.5">
                      Live Shiprocket Courier Scans
                    </h3>
                    <div className="bg-[#FAF9F7] border border-[#EAE3D5] rounded-xs p-3.5 max-h-56 overflow-y-auto space-y-2.5">
                      {activities.map((act, idx) => (
                        <div
                          key={idx}
                          className="text-xs border-b last:border-b-0 border-[#EAE3D5] pb-2 last:pb-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#1C1208]">
                              {act.activity || act.status}
                            </span>
                            <span className="text-[10px] text-[#767069] whitespace-nowrap">
                              {act.date}
                            </span>
                          </div>
                          {act.location && (
                            <span className="text-[11px] text-[#B8933F] block mt-0.5">
                              {act.location}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#EAE3D5] flex items-center justify-between">
                  <Link
                    href="/profile?tab=orders"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8933F] hover:underline uppercase tracking-wider"
                  >
                    <span>View All Orders in Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    href="/women"
                    className="text-xs font-semibold text-[#1C1208] hover:text-[#B8933F]"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function OrderStatusPage() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-white">
        <TopBanner />
        <Header />
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center py-20 text-xs text-[#767069]">
              Loading Order Tracking...
            </div>
          }
        >
          <OrderStatusContent />
        </Suspense>
        <Footer />
        <CartDrawer />
        <QuickViewModal />
        <SearchModal />
        <Toast />
      </div>
    </StoreProvider>
  );
}
