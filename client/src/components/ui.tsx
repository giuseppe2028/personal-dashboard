import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

export const inp = "w-full rounded-xl border border-plum/15 bg-white px-3 py-2.5 transition focus:outline-2 focus:outline-plum/60";
export const btn = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition duration-200 active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum/60 disabled:opacity-50";
export const btnMain = `${btn} bg-basil text-plum shadow-[0_4px_14px_rgba(120,190,145,.45)] hover:brightness-95`;
export const btnSoft = `${btn} bg-plum/[.07] text-plum`;

type Toast = { id: number; msg: string; kind: "ok" | "err" };
const Ctx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed inset-x-0 bottom-24 z-50 md:bottom-4 mx-auto flex max-w-sm flex-col gap-2 px-4" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-plum shadow-lg animate-[toast_.3s_ease-out] ${t.kind === "ok" ? "bg-basil" : "bg-tomato"}`}>
            {t.kind === "ok" ? <CircleCheck size={18} /> : <CircleAlert size={18} />}{t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const Skeleton = () => <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-14 rounded-2xl" />)}</div>;
export const Empty = ({ text }: { text: string }) => <p className="rounded-2xl border border-dashed border-plum/25 p-8 text-center text-plum/70">{text}</p>;
export const clean = (s: string, max = 100) => s.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
