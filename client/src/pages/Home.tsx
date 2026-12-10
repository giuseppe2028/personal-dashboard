import { Link } from "react-router-dom";
import { Hand, ShoppingBasket, Wallet } from "lucide-react";
import { useAuth } from "../auth";
import { btn, btnMain } from "../components/ui";

export default function Home() {
  const { user } = useAuth();
  const name = user?.displayName || user?.username || "Giuseppe";

  return (
    <section className="relative flex min-h-[65vh] flex-col items-center justify-center gap-5 overflow-hidden rounded-[2rem] text-center">
      <div aria-hidden className="absolute -left-10 top-4 size-48 rounded-full bg-basil/50 blur-3xl" />
      <div aria-hidden className="absolute -right-10 bottom-4 size-56 rounded-full bg-sky/60 blur-3xl" />
      <div className="relative grid size-28 animate-[float_4s_ease-in-out_infinite] place-items-center rounded-full bg-lemon shadow-lg">
        <Hand size={56} strokeWidth={1.6} className="origin-[70%_80%] animate-[wave_1.6s_ease-in-out_.5s_1]" />
      </div>
      <h1 className="relative animate-[enter_.6s_ease-out_.1s_backwards] text-4xl font-extrabold">
        Benvenuto, {name}
      </h1>
      <p className="relative animate-[enter_.6s_ease-out_.25s_backwards] text-plum/70">
        Gestisci spesa, ricette e finanze personali in un unico posto.
      </p>
      <div className="relative flex flex-wrap justify-center gap-3 animate-[enter_.6s_ease-out_.4s_backwards]">
        <Link to="/spesa" className={btnMain}>
          <ShoppingBasket size={18} />
          Vai alla spesa
        </Link>
        <Link
          to="/finanze"
          className={`${btn} bg-sky text-plum shadow-[0_4px_14px_rgba(125,175,220,.45)] hover:brightness-95`}
        >
          <Wallet size={18} />
          Vai alle finanze
        </Link>
      </div>
    </section>
  );
}
