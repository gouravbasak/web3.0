"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/navbar";
import PromoBar from "@/components/promoBar";
import Footer from "@/components/footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";

type Props = {
  children: React.ReactNode;
};

// Routes where customer chrome should be hidden
const HIDDEN_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
];

export default function AppShell({ children }: Props) {
  const pathname = usePathname();

  const hideChrome =
    HIDDEN_ROUTES.includes(pathname) ||
    pathname.startsWith("/admin");

  const isAdmin = pathname.startsWith("/admin");

  return (
    <SmoothScrollProvider>
      <div
        className={`min-h-screen transition-colors duration-300 flex flex-col justify-between ${
          isAdmin
            ? "bg-background text-foreground"
            : "storefront-theme luxury-mocha-bg text-text"
        }`}
      >
        <div>
          {!hideChrome && (
            <>
              <Navbar />
              <PromoBar />
            </>
          )}

          <main className="min-h-[calc(100vh-64px)]">
            {children}
          </main>
        </div>

        {!hideChrome && (
          <>
            <WhatsAppButton />
            <Footer />
          </>
        )}
      </div>
    </SmoothScrollProvider>
  );
}
