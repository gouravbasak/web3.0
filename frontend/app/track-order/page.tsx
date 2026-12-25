// app/track-order/page.tsx
"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import OrderProgressBar from "@/components/OrderProgressBar";
import Link from "next/link";
import {
  Search,
  Package,
  Truck,
  MapPin,
  Calendar,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { getApiBaseUrl } from "@/lib/apiBase";

const API = getApiBaseUrl();

type OrderItem = {
  productId: string;
  qty: number;
  size?: string;
  title: string;
  price: number;
  image: string;
};

type TrackedOrder = {
  _id: string;
  orderId: string;
  status: string;
  createdAt: string;
  total: number;
  payableAmount?: number;
  items: OrderItem[];
  statusHistory?: Array<{
    status: string;
    at?: string;
    by?: string;
  }>;
  billing: {
    name?: string;
    city?: string;
    pincode?: string;
    paymentMethod?: string;
  };
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};

function TrackOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";

  const [inputOrderId, setInputOrderId] = useState(initialId);
  const [inputContact, setInputContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTrackOrder = async (queryId: string, contact: string) => {
    if (!queryId || !queryId.trim() || !contact || !contact.trim()) return;

    setLoading(true);
    setError(null);

    const baseUrl = API;

    try {
      const res = await fetch(
        `${baseUrl}/api/orders/track/${encodeURIComponent(queryId.trim())}?contact=${encodeURIComponent(contact.trim())}`,
        {
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );
      
      const data = await res.json().catch(() => null);

      if (!res || !res.ok) {
        setError(data?.message || "No shipment found matching this Order ID");
        setOrder(null);
        return;
      }

      setOrder(data.order);
    } catch (err) {
      console.error("Track order error:", err);
      setError("Unable to connect to order tracking server — please ensure backend is running.");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId && inputContact.trim()) {
      fetchTrackOrder(initialId, inputContact);
    }
  }, [initialId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputOrderId.trim()) {
      toast.error("Please enter a valid Order ID");
      return;
    }
    if (!inputContact.trim()) {
      toast.error("Please enter your order email or last 4 digits of phone");
      return;
    }
    router.push(`/track-order?id=${encodeURIComponent(inputOrderId.trim())}`);
    fetchTrackOrder(inputOrderId, inputContact);
  };

  return (
    <main className="min-h-screen bg-transparent text-text transition-colors duration-300 pb-24 pt-8 px-4 sm:px-6 lg:px-12">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* HEADER HERO BANNER */}
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-accent/15 text-accent flex items-center justify-center border border-accent/45 shadow-sm">
            <Truck className="h-7 w-7" />
          </div>
          <span className="text-xs font-black uppercase tracking-widest text-accent block">
            Express Order Tracking
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-heading">
            Track Your Package Live
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-md mx-auto">
            No login required! Enter your Order ID and order email (or last 4 digits of phone) to verify ownership and track live progress.
          </p>
        </div>

        {/* SEARCH FORM BAR */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto space-y-3">
          <div className="relative flex items-center">
            <Search className="absolute left-4 h-5 w-5 text-text-muted" />
            <input
              type="text"
              value={inputOrderId}
              onChange={(e) => setInputOrderId(e.target.value)}
              placeholder="Order ID (e.g. ORD-1723456789)"
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-surface border border-border text-xs sm:text-sm font-bold text-heading focus:outline-none focus:ring-2 focus:ring-accent shadow-sm"
              required
            />
          </div>
          <div className="relative flex items-center gap-2">
            <input
              type="text"
              value={inputContact}
              onChange={(e) => setInputContact(e.target.value)}
              placeholder="Order email OR last 4 digits of phone"
              className="flex-1 px-4 py-3.5 rounded-2xl bg-surface border border-border text-xs sm:text-sm font-medium text-heading focus:outline-none focus:ring-2 focus:ring-accent shadow-sm"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs px-6 py-3.5 rounded-2xl shadow-md transition flex items-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Tracking...
                </>
              ) : (
                <>
                  Track <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* ERROR STATE */}
        {error && (
          <div className="max-w-xl mx-auto p-4 rounded-2xl bg-error/15 border border-error/45 text-error text-xs font-bold flex items-center gap-3 shadow-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* TRACKED ORDER RESULT CARD */}
        {order && (
          <div className="bg-surface border border-border/80 p-6 sm:p-8 rounded-3xl shadow-lg space-y-6">
            
            {/* ORDER META HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
                  Order Reference
                </span>
                <h3 className="text-xl font-black text-heading tracking-tight">
                  #{order.orderId}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status === "Delivered"
                    ? "bg-accent/15 text-accent border border-accent/45"
                    : order.status === "Cancelled"
                    ? "bg-error/15 text-error border border-error/45"
                    : "bg-accent/15 text-accent border border-accent/45"
                }`}>
                  {order.status === "Cancelled" ? (
                    order.statusHistory?.find((h) => h.status === "Cancelled")?.by === "user"
                      ? "Cancelled by You"
                      : order.statusHistory?.find((h) => h.status === "Cancelled")?.by === "admin"
                      ? "Cancelled by Brand"
                      : "Cancelled"
                  ) : (
                    order.status
                  )}
                </span>
                <span className="font-black text-lg text-heading">
                  ₹{(order.payableAmount || order.total)?.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* LIVE STEP PROGRESS BAR */}
            <div className="py-2">
              <OrderProgressBar currentStatus={order.status} statusHistory={order.statusHistory} />
            </div>

            {/* COURIER & LIVE SHIPMENT AWB BANNER */}
            {(order.courierName || order.trackingNumber) && (
              <div className="p-4 rounded-2xl bg-accent/15 border border-accent/45 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-accent/10 text-accent">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-heading flex items-center gap-2 flex-wrap">
                      <span>Shipped via {order.courierName || "Express Courier"}</span>
                      {order.trackingNumber && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-accent/15 text-accent">
                          AWB #{order.trackingNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-text-muted mt-0.5">
                      Your parcel has been assigned to our logistics partner for expedited delivery.
                    </div>
                  </div>
                </div>

                {order.trackingUrl && (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs shadow-md transition flex items-center gap-1.5 shrink-0"
                  >
                    <span>Track on Courier Site</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* DELIVERY DETAILS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-surface-glass border border-border/60 text-xs">
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-accent shrink-0" />
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase block">Placed On</span>
                  <span className="font-bold text-heading">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-accent shrink-0" />
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase block">Destination</span>
                  <span className="font-bold text-heading">
                    {order.billing?.city ? `${order.billing.city} ${order.billing.pincode ? `(${order.billing.pincode})` : ""}` : "Express Delivery"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <CreditCard className="h-4 w-4 text-accent shrink-0" />
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase block">Payment Method</span>
                  <span className="font-bold text-heading uppercase">
                    {order.billing?.paymentMethod || "Prepaid"}
                  </span>
                </div>
              </div>
            </div>

            {/* ITEMS LIST PREVIEW */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                Package Contents ({order.items?.length || 0} items)
              </h4>
              <div className="space-y-2">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-2xl bg-surface-glass border border-border/60">
                    <img
                      src={item.image || "/placeholder.png"}
                      alt={item.title}
                      className="w-12 h-12 rounded-xl object-contain p-1 bg-surface border border-border"
                    />
                    <div className="flex-1 min-w-0">
                      <h5 className="font-bold text-xs text-heading truncate">{item.title}</h5>
                      <p className="text-[10px] text-text-muted">Qty: {item.qty} {item.size ? `• Size: ${item.size}` : ""}</p>
                    </div>
                    <span className="font-bold text-xs text-heading">
                      ₹{(item.price * item.qty).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* SUPPORT ASSISTANCE FOOTER */}
            <div className="pt-4 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-accent" /> Need assistance with your delivery?
              </span>
              <a href="mailto:support@ionyx.com" className="font-bold text-accent hover:underline">
                Contact Support →
              </a>
            </div>

          </div>
        )}

      </div>
    </main>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-text-muted">Loading Order Tracking...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
