import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useToast } from "./ui";

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

export default function InstallButton() {
  const toast = useToast();
  const [ev, setEv] = useState<BIPEvent | null>(null); const [done, setDone] = useState(standalone());
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEv(e as BIPEvent); };
    const inst = () => { setDone(true); setEv(null); };
    window.addEventListener("beforeinstallprompt", on); window.addEventListener("appinstalled", inst);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", inst); };
  }, []);
  if (done || (!ev && !isIOS)) return null;
  const click = async () => {
    if (ev) { await ev.prompt(); await ev.userChoice; setEv(null); }
    else toast("Su iPhone: tocca Condividi, poi «Aggiungi a Home»");
  };
  return (
    <button onClick={click} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-basil px-3.5 py-1.5 text-sm font-semibold transition active:scale-95">
      <Download size={16} />Installa
    </button>
  );
}
