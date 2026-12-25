"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";

type CurrencyConfig = {
  code: string;
  symbol: string;
  rate: number;
  locale: string;
};

const DEFAULT_RATES: Record<string, CurrencyConfig> = {
  INR: { code: "INR", symbol: "₹", rate: 1, locale: "en-IN" },
  USD: { code: "USD", symbol: "$", rate: 0.012, locale: "en-US" },
  EUR: { code: "EUR", symbol: "€", rate: 0.011, locale: "de-DE" },
  GBP: { code: "GBP", symbol: "£", rate: 0.0094, locale: "en-GB" },
  AED: { code: "AED", symbol: "AED ", rate: 0.044, locale: "ar-AE" },
  CAD: { code: "CAD", symbol: "CA$", rate: 0.016, locale: "en-CA" },
  AUD: { code: "AUD", symbol: "AU$", rate: 0.018, locale: "en-AU" },
};

type CurrencyContextType = {
  currency: CurrencyConfig;
  formatPrice: (amountInINR?: number) => string;
  loading: boolean;
};

const CurrencyContext = createContext<CurrencyContextType>({
  currency: DEFAULT_RATES.INR,
  formatPrice: (amountInINR = 0) => `₹${amountInINR.toLocaleString("en-IN")}`,
  loading: false,
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // Default to INR without transmitting visitor IP to third-party geolocation APIs
  const [currency] = useState<CurrencyConfig>(DEFAULT_RATES.INR);

  const formatPrice = useCallback((amountInINR?: number) => {
    const val = Number(amountInINR || 0);
    const converted = val * currency.rate;
    try {
      return `${currency.symbol}${converted.toLocaleString(currency.locale, {
        maximumFractionDigits: currency.code === "INR" ? 0 : 2,
      })}`;
    } catch {
      return `₹${val.toLocaleString("en-IN")}`;
    }
  }, [currency]);

  const contextValue = useMemo(
    () => ({ currency, formatPrice, loading: false }),
    [currency, formatPrice]
  );

  return (
    <CurrencyContext.Provider value={contextValue}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
