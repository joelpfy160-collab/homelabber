import { useEffect } from "react";
import { useLocation } from "wouter";

export function usePageTracker() {
  const [location] = useLocation();

  useEffect(() => {
    if (location.startsWith("/admin")) return;
    const referrer = document.referrer ? new URL(document.referrer).hostname : undefined;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location, referrer }),
    }).catch(() => {});
  }, [location]);
}
