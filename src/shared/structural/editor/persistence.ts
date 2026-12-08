"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "jotai";

import { IProgramAdapter } from "../model/adapter";
import { historyFor } from "./history";
import { downloadBlob } from "../viewport/exportSvg";

const VERSION = 1;
const storageKey = (key: string) => `thesis-structures:${key}:v${VERSION}`;

interface IFile<T> {
  app: "thesis-structures";
  program: string;
  version: number;
  savedAt: string;
  snapshot: T;
}

/**
 * Guarda el modelo en el navegador (se recupera al volver a abrir la página) y permite
 * descargarlo o abrirlo como archivo JSON. El ejemplo original queda disponible.
 */
export function usePersistence<T>(adapter: IProgramAdapter<T>) {
  const store = useStore();
  const example = useRef<T | null>(null);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    example.current = store.get(adapter.snapshotAtom);
    try {
      const raw = window.localStorage.getItem(storageKey(adapter.key));
      if (raw) {
        const data = JSON.parse(raw);
        if (adapter.isSnapshot(data)) {
          store.set(adapter.snapshotAtom, data);
          setRestored(true);
        }
      }
    } catch {
      // datos dañados o sin acceso a localStorage: se sigue con el ejemplo
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.sub(adapter.snapshotAtom, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          window.localStorage.setItem(storageKey(adapter.key), JSON.stringify(store.get(adapter.snapshotAtom)));
        } catch {
          // cuota llena o modo privado: guardar en el navegador es opcional
        }
      }, 400);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [store, adapter]);

  const saveFile = useCallback(() => {
    const file: IFile<T> = {
      app: "thesis-structures",
      program: adapter.key,
      version: VERSION,
      savedAt: new Date().toISOString(),
      snapshot: store.get(adapter.snapshotAtom),
    };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    downloadBlob(blob, `${adapter.key}-${new Date().toISOString().slice(0, 10)}.json`);
  }, [store, adapter]);

  /** Devuelve un mensaje de error, o null si el archivo se cargó. */
  const openFile = useCallback(
    async (file: File): Promise<string | null> => {
      try {
        const data = JSON.parse(await file.text()) as Partial<IFile<unknown>>;
        if (data.app !== "thesis-structures") return "El archivo no es un modelo de esta aplicación.";
        if (data.program !== adapter.key) return `El archivo es de otro programa (${data.program}).`;
        if (!adapter.isSnapshot(data.snapshot)) return "El archivo está incompleto o dañado.";
        store.set(historyFor(adapter).checkpoint); // abrir un archivo se puede deshacer
        store.set(adapter.snapshotAtom, data.snapshot);
        return null;
      } catch {
        return "No se pudo leer el archivo (¿es un JSON válido?).";
      }
    },
    [store, adapter],
  );

  const loadExample = useCallback(() => {
    if (!example.current) return;
    store.set(historyFor(adapter).checkpoint);
    store.set(adapter.snapshotAtom, example.current);
  }, [store, adapter]);

  return { restored, saveFile, openFile, loadExample };
}
