import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout.jsx";
import SpesaDashboard from "./pages/SpesaDashboard.jsx";
import CaricaAlimentoPage from "./pages/CaricaAlimentoPage.jsx";
import ListaSpesaPage from "./pages/ListaSpesaPage.jsx";
import CaricaRicettaPage from "./pages/CaricaRicettaPage.jsx";
import ListaRicettePage from "./pages/ListaRicettePage.jsx";
import DettaglioPastoPage from "./pages/DettaglioPastoPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Redirect root to /spesa */}
        <Route path="/" element={<Navigate to="/spesa" replace />} />

        {/* Spesa section routes */}
        <Route path="/spesa" element={<SpesaDashboard />} />
        <Route path="/spesa/carica-alimento" element={<CaricaAlimentoPage />} />
        <Route path="/spesa/lista-spesa" element={<ListaSpesaPage />} />
        <Route path="/spesa/carica-ricetta" element={<CaricaRicettaPage />} />
        <Route path="/spesa/lista-ricette" element={<ListaRicettePage />} />
        <Route path="/spesa/ricetta/:id" element={<DettaglioPastoPage />} />

        {/* 404 fallback */}
        <Route path="*" element={<Navigate to="/spesa" replace />} />
      </Route>
    </Routes>
  );
}

