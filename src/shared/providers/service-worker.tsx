"use client";

import { useEffect } from "react";

/** Registra el service worker (solo en producción: en desarrollo la caché estorba). */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // sin service worker la app sigue funcionando en línea
    });
  }, []);
  return null;
}
