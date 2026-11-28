import { Check, Circle } from "lucide-react";
import { STAGES, stageIndex, fmtDate } from "@/lib/api";

const lastNote = (timeline, key) => [...(timeline || [])].reverse().find((t) => t.stage === key);

export const OrderTimeline = ({ order }) => {
  const current = stageIndex(order.stage);
  return (
    <ol className="relative" data-testid="order-timeline">
      {STAGES.map((s, i) => {
        const done = i < current || (i === current && s.key === "selesai");
        const active = i === current && !done;
        const note = lastNote(order.timeline, s.key);
        return (
          <li key={s.key} className="relative flex gap-4 pb-8 last:pb-0" aria-current={active ? "step" : undefined}
            data-testid={`timeline-step-${s.key}`}>
            {i < STAGES.length - 1 && (
              <span className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px ${i < current ? "bg-sage-600" : "bg-paper-300"}`} />
            )}
            <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${
              done ? "border-sage-600 bg-sage-600 text-white" : active ? "border-terracotta-600 bg-terracotta-50 text-terracotta-600" : "border-paper-300 bg-white text-paper-400"}`}>
              {done ? <Check className="h-4 w-4" /> : <Circle className={`h-2.5 w-2.5 ${active ? "fill-terracotta-600 animate-pulse" : "fill-paper-300"}`} />}
            </span>
            <div className="pt-1">
              <p className={`text-sm font-semibold ${active ? "text-terracotta-700" : done ? "text-ink-900" : "text-ink-400"}`}>
                {s.label} {active && <span className="ml-2 text-xs font-medium uppercase tracking-wider">• sedang berjalan</span>}
              </p>
              {note && i <= current && (
                <p className="mt-1 text-xs text-ink-500">{note.note} · {fmtDate(note.at)}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export const ProgressBar = ({ stage }) => {
  const pct = Math.round((stageIndex(stage) / (STAGES.length - 1)) * 100);
  return (
    <div className="h-1.5 w-full bg-paper-200" data-testid="order-progress-bar">
      <div className="h-full bg-terracotta-600 transition-[width] duration-700" style={{ width: `${pct}%` }} />
    </div>
  );
};
