// @refresh reset
import { createContext, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isAuthApiError } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { geocodeAddress } from "../lib/geocode";

const PENDING_SHOP_KEY = "sc_pending_shop";
const EMAIL_RATE_LIMIT_MESSAGE =
  "Supabase has temporarily limited confirmation emails. Your shop details are saved in this tab; don't submit repeatedly. Wait before retrying. If this keeps happening, the Supabase project owner must configure custom SMTP or adjust the Auth email limits. Email confirmation is still required.";

export class EmailSendRateLimitError extends Error {
  constructor() {
    super(EMAIL_RATE_LIMIT_MESSAGE);
    this.name = "EmailSendRateLimitError";
  }
}

function isEmailSendRateLimitError(error: unknown) {
  return (
    (isAuthApiError(error) && error.code === "over_email_send_rate_limit") ||
    (error instanceof Error &&
      error.message.toLowerCase().includes("email rate limit exceeded"))
  );
}

// Called after email confirmation lands and session is live
async function finalizePendingShop(user: User) {
  const raw = sessionStorage.getItem(PENDING_SHOP_KEY);
  if (!raw) return;
  try {
    const pending = JSON.parse(raw) as {
      email?: string;
      shopData?: Record<string, unknown>;
    } & Record<string, unknown>;
    if (
      pending.email &&
      pending.email.toLowerCase() !== user.email?.toLowerCase()
    ) {
      return;
    }
    const shopData = pending.shopData ?? pending;

    // Resolve address to coordinates so the supplier search can filter by distance
    if (shopData.address && !shopData.lat) {
      const coords = await geocodeAddress(
        String(shopData.address),
        String(shopData.city ?? "Bangalore")
      );
      if (coords) {
        shopData.lat = coords.lat;
        shopData.lng = coords.lng;
      }
    }

    const { error } = await supabase.from("shops").insert({ id: user.id, ...shopData });
    if (!error) sessionStorage.removeItem(PENDING_SHOP_KEY);
    else if (error.code === "23505") sessionStorage.removeItem(PENDING_SHOP_KEY);
  } catch {
    sessionStorage.removeItem(PENDING_SHOP_KEY);
  }
}

interface AuthCtx {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Store shop data and create auth user. Call ONCE during registration. */
  registerWithShop: (
    email: string,
    password: string,
    shopData: Record<string, unknown>
  ) => Promise<{ needsEmailConfirmation: boolean }>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);

      // When the user clicks the confirmation link, Supabase fires SIGNED_IN
      // with a live session. This is when we can safely create the shop row.
      if (event === "SIGNED_IN" && session?.user) {
        await finalizePendingShop(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const registerWithShop = async (
    email: string,
    password: string,
    shopData: Record<string, unknown>
  ): Promise<{ needsEmailConfirmation: boolean }> => {
    // Keep the email beside the pending profile so it cannot be attached to a
    // different account if the owner signs in before confirming registration.
    sessionStorage.setItem(
      PENDING_SHOP_KEY,
      JSON.stringify({ email: email.trim().toLowerCase(), shopData })
    );

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Bring the user back to this app after clicking the confirmation link
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      if (isEmailSendRateLimitError(error)) {
        throw new EmailSendRateLimitError();
      }
      sessionStorage.removeItem(PENDING_SHOP_KEY);
      throw error;
    }

    // If Supabase returned a live session (email confirmation disabled in dashboard),
    // create the shop immediately and clear sessionStorage.
    if (data.session) {
      await finalizePendingShop(data.session.user);
      return { needsEmailConfirmation: false };
    }

    // session is null → email confirmation required
    return { needsEmailConfirmation: true };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signIn, signOut, registerWithShop }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
