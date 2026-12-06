// @refresh reset
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./useAuth";
import type { Shop } from "../types";

interface ShopCtx {
  shop: Shop | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

const ShopContext = createContext<ShopCtx | null>(null);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user) {
      setShop(null);
      setError(null);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }
    setIsLoading(true);
    setError(null);
    const loadShop = async () => {
      try {
        const { data, error: queryError } = await supabase
          .from("shops")
          .select("*")
          .eq("id", user.id)
          .single();
        if (!active) return;
        if (queryError) {
          setShop(null);
          setError(
            queryError.code === "PGRST116"
              ? "No shop profile exists for this account. Sign in with an account that owns one of the listed shops."
              : `Could not load your shop profile: ${queryError.message}`
          );
          return;
        }
        setShop(data);
      } catch (queryError) {
        if (!active) return;
        setShop(null);
        setError(
          queryError instanceof Error
            ? `Could not load your shop profile: ${queryError.message}`
            : "Could not load your shop profile due to an unexpected error."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadShop();
    return () => {
      active = false;
    };
  }, [user, tick]);

  const refetch = () => setTick((t) => t + 1);

  return (
    <ShopContext.Provider value={{ shop, isLoading, error, refetch }}>
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used within ShopProvider");
  return ctx;
}
