"use client";
import { useEffect } from "react";

// Drop <RegisterSW /> into your root layout to enable offline support.
export default function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
