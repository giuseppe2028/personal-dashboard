import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Spesa from "./pages/Spesa";
import AddFood from "./pages/AddFood";
import ShoppingList from "./pages/ShoppingList";
import RecipeNew from "./pages/RecipeNew";
import Recipes from "./pages/Recipes";
import RecipeDetail from "./pages/RecipeDetail";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="spesa" element={<Spesa />} />
        <Route path="spesa/alimento" element={<AddFood />} />
        <Route path="spesa/lista" element={<ShoppingList />} />
        <Route path="spesa/ricette/nuova" element={<RecipeNew />} />
        <Route path="spesa/ricette" element={<Recipes />} />
        <Route path="spesa/ricette/:id" element={<RecipeDetail />} />
        <Route path="*" element={<p>Pagina non trovata</p>} />
      </Route>
    </Routes>
  );
}
