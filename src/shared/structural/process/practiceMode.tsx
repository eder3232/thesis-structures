"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, Flame, Lightbulb, RefreshCw, Star, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { IProcedureData } from "./procedure";
import {
  IExercise,
  IPracticeProgress,
  LEVELS,
  LevelId,
  cellPoints,
  diagnose,
  emptyProgress,
  isCorrect,
  makeExercise,
  parseAnswer,
  rankOf,
} from "./practice";
import { MatrixFormatContext, MatrixGrid, formatCell } from "./matrixGrid";

const STORAGE_KEY = "thesis-structures:practice:v1";
const STARS = 3;

interface ICellState {
  text: string;
  mistakes: number;
  hinted: boolean;
  revealed: boolean;
  solved: boolean;
  message?: string;
}

const freshCell = (): ICellState => ({ text: "", mistakes: 0, hinted: false, revealed: false, solved: false });

function useProgress() {
  const [progress, setProgress] = useState<IPracticeProgress>(emptyProgress);
  // se guarda solo después de leer lo guardado (si no, el estado vacío lo pisaría)
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setProgress({ ...emptyProgress(), ...JSON.parse(raw) });
    } catch {
      // progreso dañado: se empieza de cero
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress, hydrated]);
  return [progress, setProgress] as const;
}

const key = (i: number, j: number) => `${i},${j}`;

/**
 * Modo práctica: completar celdas ocultas de matrices del método de rigidez, con
 * pistas, explicación de errores, puntos, rachas y progreso guardado en el navegador.
 */
export function PracticeMode({
  procedure,
  levels = LEVELS.map((l) => l.id),
  initialLevel,
}: {
  procedure?: IProcedureData | null;
  levels?: LevelId[];
  initialLevel?: LevelId;
}) {
  const [progress, setProgress] = useProgress();
  const [level, setLevel] = useState<LevelId>(initialLevel ?? levels[0]);
  const [seed, setSeed] = useState(1);
  const [useModel, setUseModel] = useState(true);
  const exercise = useMemo(
    () => makeExercise(level, seed, level === "assembly" && useModel ? procedure : null),
    [level, seed, useModel, procedure],
  );
  const [cells, setCells] = useState<Record<string, ICellState>>({});
  const [active, setActive] = useState<[number, number] | null>(null);
  const [awarded, setAwarded] = useState(false);

  // nuevo ejercicio: se vacían las celdas
  useEffect(() => {
    setCells(Object.fromEntries(exercise.hidden.map(([i, j]) => [key(i, j), freshCell()])));
    setActive(exercise.hidden[0] ?? null);
    setAwarded(false);
  }, [exercise]);

  const states = exercise.hidden.map(([i, j]) => cells[key(i, j)] ?? freshCell());
  const done = states.length > 0 && states.every((c) => c.solved);
  const earned = states.reduce((a, c) => a + (c.solved ? cellPoints(c) : 0), 0);
  const perfect = done && states.every((c) => cellPoints(c) === 10);

  // al terminar: experiencia y estrellas del nivel
  useEffect(() => {
    if (!done || awarded) return;
    setAwarded(true);
    setProgress((p) => ({
      ...p,
      xp: p.xp + (perfect ? 10 : 0),
      solved: { ...p.solved, [level]: (p.solved[level] ?? 0) + 1 },
    }));
  }, [done, awarded, perfect, level, setProgress]);

  const update = (i: number, j: number, patch: Partial<ICellState>) =>
    setCells((c) => ({ ...c, [key(i, j)]: { ...(c[key(i, j)] ?? freshCell()), ...patch } }));

  const check = useCallback(
    (i: number, j: number) => {
      const state = cells[key(i, j)] ?? freshCell();
      if (state.solved) return;
      const value = parseAnswer(state.text);
      if (value === null) {
        update(i, j, { message: "Escribe un número o una expresión, por ejemplo 2e5*0.002/5." });
        return;
      }
      if (isCorrect(exercise, i, j, value)) {
        const points = cellPoints(state);
        update(i, j, { solved: true, message: points === 10 ? "¡Correcto a la primera! +10" : `Correcto. +${points}` });
        setProgress((p) => {
          const streak = points === 10 ? p.streak + 1 : 0;
          return { ...p, xp: p.xp + points, streak, bestStreak: Math.max(p.bestStreak, streak) };
        });
        // pasar a la siguiente celda pendiente
        const next = exercise.hidden.find(([a, b]) => !(a === i && b === j) && !cells[key(a, b)]?.solved);
        if (next) setActive(next);
      } else {
        update(i, j, { mistakes: state.mistakes + 1, message: diagnose(exercise, i, j, value) });
        setProgress((p) => ({ ...p, streak: 0 }));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cells, exercise],
  );

  const activeState = active ? cells[key(active[0], active[1])] : undefined;
  const rank = rankOf(progress.xp);
  const rankPct = rank.to ? ((progress.xp - rank.from) / (rank.to - rank.from)) * 100 : 100;
  const levelInfo = LEVELS.find((l) => l.id === level)!;
  const nextLevel = levels[levels.indexOf(level) + 1];

  const newExercise = () => setSeed(Math.floor(Math.random() * 1e9));

  return (
    <MatrixFormatContext.Provider value={{ digits: 2, scientific: false }}>
      <div className="flex flex-col gap-4">
        {/* marcador */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border p-2">
            <div className="flex items-center justify-center gap-1 text-lg font-bold">
              <Trophy className="h-4 w-4 text-amber-500" /> {progress.xp}
            </div>
            <div className="text-[11px] text-muted-foreground">puntos</div>
          </div>
          <div className="rounded-lg border p-2">
            <div className="flex items-center justify-center gap-1 text-lg font-bold">
              <Flame className={cn("h-4 w-4", progress.streak > 0 ? "text-orange-500" : "text-muted-foreground")} /> {progress.streak}
            </div>
            <div className="text-[11px] text-muted-foreground">racha (récord {progress.bestStreak})</div>
          </div>
          <div className="flex flex-col justify-center gap-1 rounded-lg border p-2">
            <div className="truncate text-xs font-semibold">{rank.title}</div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" title={rank.to ? `${progress.xp} / ${rank.to}` : "Rango máximo"}>
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${rankPct}%` }} />
            </div>
          </div>
        </div>

        {/* niveles */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Nivel">
          {levels.map((id, k) => {
            const info = LEVELS.find((l) => l.id === id)!;
            const stars = Math.min(progress.solved[id] ?? 0, STARS);
            return (
              <button
                key={id}
                aria-pressed={id === level}
                onClick={() => {
                  setLevel(id);
                  setSeed(1 + k);
                }}
                className={cn(
                  "flex shrink-0 flex-col items-start rounded-lg border px-3 py-1.5 text-left",
                  id === level ? "border-primary bg-primary/10" : "hover:bg-accent",
                )}
              >
                <span className="text-sm font-medium">
                  {k + 1}. {info.title}
                </span>
                <span className="flex gap-0.5" aria-label={`${stars} de ${STARS} estrellas`}>
                  {Array.from({ length: STARS }, (_, s) => (
                    <Star key={s} className={cn("h-3 w-3", s < stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        {/* enunciado */}
        <div className="flex flex-col gap-2 rounded-lg bg-muted/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">{levelInfo.description}</span>
            <Button variant="outline" size="sm" className="h-9 gap-1" onClick={newExercise}>
              <RefreshCw className="h-4 w-4" /> Otro ejercicio
            </Button>
          </div>
          <p className="text-sm">{exercise.statement}</p>
          {level === "assembly" && procedure && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4" checked={useModel} onChange={(e) => setUseModel(e.target.checked)} />
              Usar mi estructura
            </label>
          )}
          <dl className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
            {exercise.given.map((g) => (
              <div key={g.label} className="flex gap-1">
                <dt className="text-muted-foreground">{g.label}:</dt>
                <dd className="font-semibold">{g.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {exercise.context.length > 0 && (
          <details className="rounded-lg border" open={exercise.level !== "assembly" || exercise.context.length <= 3}>
            <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium">Datos ({exercise.context.length} matrices)</summary>
            <div className="flex flex-wrap gap-3 border-t p-3">
              {exercise.context.map((m) => (
                <MatrixGrid key={m.caption} caption={m.caption} matrix={m.matrix} rowLabels={m.rowLabels} colLabels={m.colLabels} compact />
              ))}
            </div>
          </details>
        )}

        <PracticeGrid exercise={exercise} cells={cells} active={active} onActivate={setActive} onChange={(i, j, text) => update(i, j, { text })} onCheck={check} />

        {/* panel de la celda activa */}
        {active && activeState && !done && (
          <div className="flex flex-col gap-2 rounded-lg border p-3" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">
                Celda ({exercise.target.rowLabels[active[0]]}, {exercise.target.colLabels[active[1]]})
              </span>
              <div className="ml-auto flex gap-2">
                <Button size="sm" className="h-9 gap-1" onClick={() => check(active[0], active[1])} disabled={activeState.solved}>
                  <Check className="h-4 w-4" /> Revisar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1"
                  disabled={activeState.solved}
                  onClick={() => update(active[0], active[1], { hinted: true })}
                >
                  <Lightbulb className="h-4 w-4" /> Pista
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1"
                  disabled={activeState.solved}
                  onClick={() => {
                    const v = exercise.target.matrix[active[0]][active[1]];
                    update(active[0], active[1], { revealed: true, text: String(Number(v.toPrecision(8))), solved: true, message: "Respuesta mostrada (0 puntos)." });
                    setProgress((p) => ({ ...p, streak: 0 }));
                  }}
                >
                  <Eye className="h-4 w-4" /> Ver
                </Button>
              </div>
            </div>
            {activeState.hinted && (
              <p className="rounded-md bg-amber-500/10 px-3 py-2 text-sm">
                <Lightbulb className="mr-1 inline h-4 w-4 text-amber-500" />
                {exercise.hint(active[0], active[1])}
              </p>
            )}
            {activeState.message && (
              <p className={cn("text-sm", activeState.solved ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400")}>
                {activeState.message}
              </p>
            )}
          </div>
        )}

        {done && (
          <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-green-500/60 bg-green-500/10 p-4 text-center" role="status">
            <div className="text-lg font-bold">{perfect ? "¡Perfecto! Todo a la primera (+10 de bono)" : "¡Ejercicio resuelto!"}</div>
            <div className="text-sm">
              Ganaste {earned + (perfect ? 10 : 0)} puntos. Estrellas del nivel: {Math.min(progress.solved[level] ?? 0, STARS)}/{STARS}.
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button className="h-10 gap-1" onClick={newExercise}>
                <RefreshCw className="h-4 w-4" /> Otro ejercicio
              </Button>
              {nextLevel && (
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={() => {
                    setLevel(nextLevel);
                    setSeed(Math.floor(Math.random() * 1e9));
                  }}
                >
                  Siguiente nivel: {LEVELS.find((l) => l.id === nextLevel)?.title}
                </Button>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Se aceptan expresiones (2e5*0.002/5) y un error de 0.5 %. A la primera: 10 puntos; tras un error: 5; con pista: 3. El progreso se
          guarda en este navegador.
        </p>
      </div>
    </MatrixFormatContext.Provider>
  );
}

function PracticeGrid({
  exercise,
  cells,
  active,
  onActivate,
  onChange,
  onCheck,
}: {
  exercise: IExercise;
  cells: Record<string, ICellState>;
  active: [number, number] | null;
  onActivate: (c: [number, number]) => void;
  onChange: (i: number, j: number, text: string) => void;
  onCheck: (i: number, j: number) => void;
}) {
  const { matrix, rowLabels, colLabels, caption } = exercise.target;
  const format = { digits: 2, scientific: false };
  return (
    <figure className="flex min-w-0 flex-col gap-1">
      <figcaption className="text-sm font-medium">{caption}: completa las celdas vacías</figcaption>
      <div className="max-h-[70vh] overflow-auto rounded-md border">
        <table className="border-separate border-spacing-0 font-mono text-[11px] sm:text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 border-b border-r bg-muted px-1.5" />
              {colLabels.map((c, j) => (
                <th key={j} className="sticky top-0 z-10 border-b bg-muted px-2 py-1.5 text-center font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                <th className="sticky left-0 z-10 border-r bg-muted px-2 py-1.5 text-center font-semibold">{rowLabels[i]}</th>
                {row.map((v, j) => {
                  const state = cells[key(i, j)];
                  // la simétrica de una celda oculta no debe regalar la respuesta
                  const partner = !state && i !== j ? cells[key(j, i)] : undefined;
                  if (partner && !partner.solved)
                    return (
                      <td key={j} className="px-2 py-1.5 text-center text-muted-foreground" title={`Simétrica de (${rowLabels[j]}, ${colLabels[i]})`}>
                        ↔
                      </td>
                    );
                  if (!state)
                    return (
                      <td key={j} className={cn("whitespace-nowrap px-2 py-1.5 text-right tabular-nums", Math.abs(v) < 1e-9 && "text-muted-foreground/50")}>
                        {formatCell(v, format)}
                      </td>
                    );
                  const isActive = active?.[0] === i && active?.[1] === j;
                  return (
                    <td key={j} className="p-0.5">
                      <input
                        value={state.text}
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`Celda ${rowLabels[i]}, ${colLabels[j]}`}
                        readOnly={state.solved}
                        onFocus={() => onActivate([i, j])}
                        onChange={(e) => onChange(i, j, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") onCheck(i, j);
                        }}
                        className={cn(
                          "h-9 w-24 rounded border-2 bg-background px-1.5 text-right font-mono text-xs outline-none",
                          state.solved
                            ? state.revealed
                              ? "border-slate-400 bg-slate-500/10"
                              : "border-green-500 bg-green-500/10"
                            : state.mistakes > 0
                              ? "border-red-500"
                              : isActive
                                ? "border-primary"
                                : "border-dashed border-amber-500",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
