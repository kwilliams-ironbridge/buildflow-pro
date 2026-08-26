import { useEffect, useState } from "react";
import { useRouter, usePathname } from "expo-router";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { isOnboardingComplete } from "@/utils/onboardingStorage";

export const SUBSCRIPTION_FREE_ROUTES = [
  "/onboarding",
  "/paywall",
  "/(tabs)",
  "/profile",
  "/notifications",
  "/help",
  "/faq",
  "/privacy",
  "/terms",
];

export function useSubscriptionGuard() {
  const { isSubscribed, loading } = useSubscription();
  const router = useRouter();
  const pathname = usePathname();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    isOnboardingComplete()
      .then(setOnboardingDone)
      .catch(() => setOnboardingDone(true));
  }, [pathname]);

  useEffect(() => {
    const isFreeRoute = SUBSCRIPTION_FREE_ROUTES.some((r) => pathname.startsWith(r));
    if (!loading && onboardingDone !== null && !isSubscribed && !isFreeRoute) {
      if (onboardingDone) {
        console.log("[SubscriptionGuard] Redirecting to paywall from", pathname);
        router.replace("/paywall");
      }
    }
  }, [isSubscribed, loading, onboardingDone, pathname, router]);
}
