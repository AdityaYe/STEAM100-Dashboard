import { Navigate, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Privacy from "./pages/Privacy";
import Discover from "./pages/Discover";
import MainLayout from "./components/layouts/MainLayout";
import { useEffect, useLayoutEffect, useState } from "react";

type Theme = "light" | "dark" | "retro";

const getSavedTheme = (): Theme => {
  const saved = localStorage.getItem("theme");

  return saved === "light" || saved === "dark"
    ? saved
    : "retro";
};

function App() {
  const [theme, setTheme] = useState<Theme>(getSavedTheme);

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const renderThemeSwitcher =
    (placement: "desktop" | "mobile") => (
      <div
        className={`theme-switcher theme-switcher--${placement}`}
      >

        {/* LIGHT */}
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={`theme-key theme-btn--light ${
            theme === "light" ? "active" : ""
          }`}
          aria-label="Light Theme"
          title="Light Theme"
        >
          <img
            src={
              theme === "light"
                ? "/icons/blue-sun.png"
                : "/icons/white-sun.png"
            }
            alt=""
          />
        </button>

        {/* DARK */}
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={`theme-key theme-btn--dark ${
            theme === "dark" ? "active" : ""
          }`}
          aria-label="Dark Theme"
          title="Dark Theme"
        >
          <img
            src={
              theme === "dark"
                ? "/icons/blue-moon.png"
                : theme === "light"
                ? "/icons/soft-blue-moon.png"
                : "/icons/white-moon.png"
            }
            alt=""
          />
        </button>

        {/* RETRO */}
        <button
          type="button"
          onClick={() => setTheme("retro")}
          className={`theme-key theme-btn--retro ${
            theme === "retro" ? "active" : ""
          }`}
          aria-label="Retro Theme"
          title="Retro Theme"
        >
          <span className="crt-ring"></span>

          <img
            src={
              theme === "retro"
                ? "/icons/light-crt.png"
                : "/icons/dark-crt.png"
            }
            alt=""
          />
        </button>

      </div>
    );

  useEffect(() => {
  const burn =
    document.getElementById(
      "cursor-burn"
    );

  if (!burn) return;

  burn.className =
    "cursor-burn";

  const move = (
    e: MouseEvent
  ) => {
    // transform moves the layer without a layout pass
    burn.style.transform =
      `translate(${e.clientX - 75}px, ${e.clientY - 75}px)`;
  };

  window.addEventListener(
    "mousemove",
    move
  );

  return () =>
    window.removeEventListener(
      "mousemove",
      move
    );
}, []);


  return (
    <>
    <div id="cursor-dot" className="arrow"></div>
    
    <Routes>
      <Route
        path="/"
        element={
          <MainLayout
            desktopThemeSwitcher={
              renderThemeSwitcher("desktop")
            }
            mobileThemeSwitcher={
              renderThemeSwitcher("mobile")
            }
          />
        }
      >
      <Route index element={<Dashboard />}/>
      <Route path="deals" element={<Discover mode="deals" />}/>
      <Route path="new" element={<Discover mode="new" />}/>
      <Route path="favorites" element={<Dashboard />}/>
          <Route path="privacy" element={<Privacy />}/>
          <Route path="*" element={<Navigate to="/" replace />}/>
      </Route>
    </Routes>
  </>
  );
}
export default App;
