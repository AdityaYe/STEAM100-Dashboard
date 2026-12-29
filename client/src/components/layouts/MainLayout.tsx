import { lazy, Suspense, useCallback, useState } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  Heart,
  Home,
  Sparkles,
  Tag,
} from "lucide-react";

import RegionPicker from "./RegionPicker";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const GameModal = lazy(
  () => import("../../features/game-modal/GameModal")
);

interface Props {
  desktopThemeSwitcher?: React.ReactNode;
  mobileThemeSwitcher?: React.ReactNode;
}

const MOBILE_TABS = [
  { icon: Home, label: "Top 100", path: "/" },
  { icon: Tag, label: "Deals", path: "/deals" },
  { icon: Sparkles, label: "New", path: "/new" },
  { icon: Heart, label: "Favorites", path: "/favorites" },
] as const;

const parseGameId = (raw: string | null): number | null => {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const value = Number(raw);
  return value > 0 ? value : null;
};

const MainLayout = ({
  desktopThemeSwitcher,
  mobileThemeSwitcher,
}: Props) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const [
    selectedGenres,
    setSelectedGenres,
  ] = useState<string[]>(
    () =>
      searchParams
        .get("genres")
        ?.split(",")
        .filter(Boolean) ?? []
  );

  const [search, setSearch] =
    useState(
      () =>
        searchParams.get("search") ??
        ""
    );

  const openGameId = parseGameId(
    searchParams.get("game")
  );

  const openGame = useCallback(
    (appId: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("game", String(appId));
        return next;
      });
    },
    [setSearchParams]
  );

  const closeGame = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("game");
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const selectGameInModal = useCallback(
    (appId: number) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("game", String(appId));
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const isActive = (
    path: string
  ) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname === path;

  return (
    <div className="flex w-full h-screen overflow-hidden crt relative min-h-screen">
      <Sidebar
        selectedGenres={
          selectedGenres
        }
        setSelectedGenres={
          setSelectedGenres
        }
        desktopThemeSwitcher={
          desktopThemeSwitcher
        }
      />

      <div className="flex-1 flex flex-col relative crt min-w-0 w-full">
        <div className="px-5 pt-5">
          <Topbar
            search={search}
            setSearch={
              setSearch
            }
            onSelectGame={openGame}
            mobileThemeSwitcher={
              mobileThemeSwitcher
            }
          />

          <nav
            className="mobile-route-tabs"
            aria-label="Primary navigation"
          >
            {MOBILE_TABS.map(({ icon: Icon, label, path }) => {
              const active = isActive(path);
              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => navigate(path)}
                  aria-current={active ? "page" : undefined}
                  className={`mobile-route-tab ${
                    active
                      ? "active-item glow"
                      : "hover-retro"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4 min-w-0 w-full mobile-content-wrap">
          <Outlet
            context={{
              selectedGenres,
              setSelectedGenres,
              search,
              setSearch,
              openGame,
            }}
          />

          <footer className="page-footer">
            <RegionPicker />

            <Link to="/privacy" className="privacy-link">
              Privacy
            </Link>
          </footer>
        </div>
      </div>

      {openGameId !== null && (
        <Suspense fallback={null}>
          <GameModal
            selectedGameId={openGameId}
            onClose={closeGame}
            onSelectGame={selectGameInModal}
          />
        </Suspense>
      )}
    </div>
  );
};

export default MainLayout;
