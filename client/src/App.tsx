import { Route, Routes } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { AuthProvider, useAuth } from "./auth";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Spesa from "./pages/Spesa";
import AddFood from "./pages/AddFood";
import ShoppingLists from "./pages/ShoppingLists";
import ListDetail from "./pages/ListDetail";
import RecipeNew from "./pages/RecipeNew";
import Recipes from "./pages/Recipes";
import RecipeDetail from "./pages/RecipeDetail";
import Finanze from "./pages/Finanze";
import Login from "./pages/Login";
import { btnMain } from "./components/ui";

function AppGate() {
  const { user, loading, error, retryInit } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <Loader2 size={32} className="animate-spin text-plum/70" />
        <p className="text-sm font-semibold text-plum/75">
          Connessione al server in corso…
        </p>
        <p className="max-w-xs text-xs text-plum/50">
          Al primo accesso dopo inattività il server gratuito può impiegare fino a 45 secondi per svegliarsi.
        </p>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="rounded-2xl bg-tomato/70 px-5 py-3 font-semibold text-plum">
          {error}
        </p>
        <button type="button" onClick={retryInit} className={btnMain}>
          <RefreshCw size={16} /> Riprova
        </button>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="spesa" element={<Spesa />} />
        <Route path="spesa/alimento" element={<AddFood />} />
        <Route path="spesa/lista" element={<ShoppingLists />} />
        <Route path="spesa/lista/:id" element={<ListDetail />} />
        <Route path="spesa/ricette/nuova" element={<RecipeNew />} />
        <Route path="spesa/ricette" element={<Recipes />} />
        <Route path="spesa/ricette/:id" element={<RecipeDetail />} />
        <Route path="finanze" element={<Finanze />} />
        <Route path="*" element={<p>Pagina non trovata</p>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}
