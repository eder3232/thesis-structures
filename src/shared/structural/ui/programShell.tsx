"use client";

import { ReactNode } from "react";
import { BookOpenCheck, PencilRuler, Sigma } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/**
 * Esqueleto común de cada programa: tres pestañas grandes y fáciles de tocar.
 * - Modelo: dibujar y editar la estructura (con las tablas como vista avanzada).
 * - Resultados: diagramas, deformada, reacciones y tablas resumen.
 * - Procedimiento: el método matricial paso a paso.
 */
export function ProgramShell({
  title,
  description,
  model,
  results,
  procedure,
  resultsBadge,
}: {
  title: string;
  description?: ReactNode;
  model: ReactNode;
  results: ReactNode;
  procedure: ReactNode;
  /** Indicador junto a "Resultados" (por ejemplo, un aviso de error). */
  resultsBadge?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="scroll-m-20 text-3xl font-extrabold tracking-tight lg:text-4xl">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted-foreground">{description}</div>}
      </div>
      <Tabs defaultValue="model" className="w-full">
        <TabsList className="sticky top-2 z-30 grid h-12 w-full grid-cols-3 shadow-sm md:w-auto md:max-w-xl">
          <TabsTrigger value="model" className="h-10 gap-1.5 px-1 text-xs sm:px-3 sm:text-sm">
            <PencilRuler className="hidden h-4 w-4 sm:block" />
            <span>Modelo</span>
          </TabsTrigger>
          <TabsTrigger value="results" className="h-10 gap-1.5 px-1 text-xs sm:px-3 sm:text-sm">
            <BookOpenCheck className="hidden h-4 w-4 sm:block" />
            <span>Resultados</span>
            {resultsBadge}
          </TabsTrigger>
          <TabsTrigger value="procedure" className="h-10 gap-1.5 px-1 text-xs sm:px-3 sm:text-sm">
            <Sigma className="hidden h-4 w-4 sm:block" />
            <span>Procedimiento</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="model" className="mt-3">
          {model}
        </TabsContent>
        <TabsContent value="results" className="mt-3">
          {results}
        </TabsContent>
        <TabsContent value="procedure" className="mt-3">
          {procedure}
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * Panel de edición: en el celular sube desde abajo sin tapar todo el lienzo;
 * en pantallas grandes se muestra como panel lateral.
 */
export function InspectorPanel({
  open,
  title,
  onClose,
  children,
  className,
}: {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  if (!open) return null;
  return (
    <aside
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 max-h-[55vh] overflow-y-auto rounded-t-2xl border-t bg-background p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.15)]",
        "md:static md:z-auto md:max-h-none md:rounded-lg md:border md:shadow-none",
        className,
      )}
      aria-label="Panel de edición"
    >
      <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-muted md:hidden" />
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        <button
          onClick={onClose}
          className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-accent"
          aria-label="Cerrar panel"
        >
          Cerrar
        </button>
      </div>
      {children}
    </aside>
  );
}

/** Tarjeta simple con título para agrupar contenido. */
export function Section({
  title,
  actions,
  children,
  className,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border bg-card p-3 md:p-4", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
