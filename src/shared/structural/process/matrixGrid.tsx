"use client";

import { ReactNode, createContext, useContext } from "react";

import { cn } from "@/lib/utils";

/** Cómo se muestran los números de todas las matrices del explorador. */
export interface IMatrixFormat {
  digits: number;
  scientific: boolean;
}

export const MatrixFormatContext = createContext<IMatrixFormat>({ digits: 2, scientific: false });

export function formatCell(v: number, f: IMatrixFormat) {
  if (!Number.isFinite(v)) return "—";
  if (Math.abs(v) < 1e-9) return "0";
  if (f.scientific) return v.toExponential(f.digits);
  return v.toLocaleString("es-PE", { minimumFractionDigits: f.digits, maximumFractionDigits: f.digits });
}

export interface ICellStyle {
  background?: string;
  color?: string;
  ring?: string;
  pulse?: boolean;
}

/**
 * Matriz con encabezados fijos (números de GDL), desplazamiento horizontal en el
 * celular y celdas que se pueden resaltar y tocar.
 */
export function MatrixGrid({
  matrix,
  rowLabels,
  colLabels,
  caption,
  cellStyle,
  rowStyle,
  colStyle,
  onCellClick,
  selected,
  className,
  compact,
}: {
  matrix: number[][];
  rowLabels?: (string | number)[];
  colLabels?: (string | number)[];
  caption?: ReactNode;
  cellStyle?: (i: number, j: number) => ICellStyle | undefined;
  rowStyle?: (i: number) => ICellStyle | undefined;
  colStyle?: (j: number) => ICellStyle | undefined;
  onCellClick?: (i: number, j: number) => void;
  selected?: [number, number] | null;
  className?: string;
  compact?: boolean;
}) {
  const format = useContext(MatrixFormatContext);
  const rows = rowLabels ?? matrix.map((_, i) => i + 1);
  const cols = colLabels ?? (matrix[0] ?? []).map((_, j) => j + 1);
  const pad = compact ? "px-1.5 py-1" : "px-2 py-1.5";

  return (
    <figure className={cn("flex min-w-0 flex-col gap-1", className)}>
      {caption && <figcaption className="text-sm font-medium">{caption}</figcaption>}
      <div className="max-h-[70vh] overflow-auto rounded-md border">
        <table className="border-separate border-spacing-0 font-mono text-[11px] sm:text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 border-b border-r bg-muted px-1.5" />
              {cols.map((c, j) => {
                const s = colStyle?.(j);
                return (
                  <th
                    key={j}
                    className={cn("sticky top-0 z-10 border-b bg-muted text-center font-semibold", pad)}
                    style={headerStyle(s)}
                  >
                    {c}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => {
              const rs = rowStyle?.(i);
              return (
                <tr key={i}>
                  <th
                    className={cn("sticky left-0 z-10 border-r bg-muted text-center font-semibold", pad)}
                    style={headerStyle(rs)}
                  >
                    {rows[i]}
                  </th>
                  {row.map((v, j) => {
                    const s = cellStyle?.(i, j);
                    const isSelected = selected && selected[0] === i && selected[1] === j;
                    return (
                      <td
                        key={j}
                        onClick={onCellClick ? () => onCellClick(i, j) : undefined}
                        className={cn(
                          "whitespace-nowrap text-right tabular-nums transition-colors",
                          pad,
                          onCellClick && "cursor-pointer hover:outline hover:outline-1 hover:outline-primary",
                          Math.abs(v) < 1e-9 && !s?.background && "text-muted-foreground/50",
                          s?.pulse && "animate-[pulse_1.2s_ease-in-out_2] motion-reduce:animate-none",
                          isSelected && "outline outline-2 outline-primary",
                        )}
                        style={{ background: s?.background, color: s?.color, boxShadow: s?.ring ? `inset 0 0 0 2px ${s.ring}` : undefined }}
                      >
                        {formatCell(v, format)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Los encabezados son fijos: el tinte va sobre el fondo opaco para que no se vean las celdas al desplazar. */
const headerStyle = (s?: ICellStyle) =>
  s?.background ? { backgroundImage: `linear-gradient(${s.background}, ${s.background})`, color: s.color } : undefined;

/** Mezcla un color con transparencia para fondos de celda. */
export const tint = (hex: string, alpha = 0.18) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};
