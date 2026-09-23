import { Outlet } from "react-router-dom";
import HamburgerMenu from "./HamburgerMenu.jsx";

export default function Layout() {
  return (
    <div className="min-h-screen bg-surface">
      <HamburgerMenu />
      <main className="max-w-3xl mx-auto px-4 py-6 pt-20">
        <Outlet />
      </main>
    </div>
  );
}
