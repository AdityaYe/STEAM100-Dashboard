import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  Search,
  LogIn,
  ChevronDown,
} from "lucide-react";

import { searchGames } from "../../api/games";
import { useDebounce } from "../../hooks/useDebounce";
import { formatPrice } from "../../lib/format";

import { useAuth } from "../../features/auth/AuthContext";
import { useAuthModal } from "../../features/auth/AuthModalContext";

import Avatar from "../../features/auth/Avatar";
import ProfileMenu from "../../features/auth/ProfileMenu";
import ProfileSettingsModal from "../../features/auth/ProfileSettingsModal";

interface Props {
  search: string;

  setSearch: React.Dispatch<
    React.SetStateAction<string>
  >;

  onSelectGame?: (appId: number) => void;

  mobileThemeSwitcher?: React.ReactNode;
}

const LISTBOX_ID = "topbar-search-listbox";

const Topbar = ({
  search,
  setSearch,
  onSelectGame,
  mobileThemeSwitcher,
}: Props) => {
  const { user } = useAuth();
  const { openLogin } = useAuthModal();
  const [, setSearchParams] = useSearchParams();

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const comboboxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedSearch = search.trim();
  const debouncedSearch = useDebounce(search, 300);
  const trimmedDebounced = debouncedSearch.trim();

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: ["searchGames", trimmedDebounced],
    queryFn: () => searchGames(trimmedDebounced),
    enabled: trimmedDebounced.length >= 2,
    staleTime: 60_000,
  });

  const results = useMemo(
    () => (trimmedDebounced.length >= 2 ? (data?.data ?? []) : []),
    [trimmedDebounced, data]
  );

  const dropdownOpen = isOpen && trimmedSearch.length >= 2;
  const isDebouncing = trimmedSearch !== trimmedDebounced;
  const showLoading =
    isLoading ||
    (isFetching && results.length === 0) ||
    (isDebouncing && (!data || trimmedDebounced.length < 2));

  const safeActiveIndex =
    activeIndex >= 0 && activeIndex < results.length ? activeIndex : -1;

  const activeDescendant =
    dropdownOpen && safeActiveIndex >= 0
      ? `topbar-search-option-${results[safeActiveIndex].appId}`
      : undefined;

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const toggleMenu = () => {
    setMenuOpen((prev) => !prev);
  };

  const openSettings = () => {
    setSettingsOpen(true);
    setMenuOpen(false);
  };

  const closeSettings = () => {
    setSettingsOpen(false);
  };

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  const selectGame = useCallback(
    (appId: number) => {
      closeDropdown();

      if (onSelectGame) {
        onSelectGame(appId);
        return;
      }

      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("game", String(appId));
        return next;
      });
    },
    [closeDropdown, onSelectGame, setSearchParams]
  );

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(e.target as Node)
      ) {
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [closeDropdown]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // an open popup covers the search box
      if (document.querySelector('[aria-modal="true"], .auth-modal')) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        const isEditable =
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          Boolean(target?.isContentEditable);

        if (!isEditable) {
          e.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!activeDescendant) return;
    document
      .getElementById(activeDescendant)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeDescendant]);

  const handleInputKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Escape") {
      if (dropdownOpen) {
        e.preventDefault();
        e.stopPropagation();
        e.nativeEvent.stopPropagation();
        closeDropdown();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      if (trimmedSearch.length < 2) return;
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      }
      if (results.length > 0) {
        setActiveIndex((prev) =>
          prev >= 0 && prev < results.length - 1 ? prev + 1 : 0
        );
      }
      return;
    }

    if (e.key === "ArrowUp") {
      if (!dropdownOpen || results.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 && prev < results.length ? prev - 1 : results.length - 1
      );
      return;
    }

    if (e.key === "Enter") {
      if (dropdownOpen && safeActiveIndex >= 0) {
        e.preventDefault();
        selectGame(results[safeActiveIndex].appId);
      }
    }
  };

  const handleComboboxBlur = (
    e: React.FocusEvent<HTMLDivElement>
  ) => {
    if (
      !e.currentTarget.contains(
        e.relatedTarget as Node | null
      )
    ) {
      closeDropdown();
    }
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-brand">
          <h1 className="topbar-title">
            STEAM100
          </h1>

          <p className="topbar-subtitle">
            What&apos;s hot on Steam, and is it worth buying?
          </p>
        </div>

        <div className="topbar-actions">
          <div
            ref={comboboxRef}
            className="search-combobox"
            onBlur={handleComboboxBlur}
          >
            <div className="search-box">
              <Search size={16} aria-hidden="true" />

              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={dropdownOpen}
                aria-controls={LISTBOX_ID}
                aria-activedescendant={activeDescendant}
                value={search}
                onFocus={() => setIsOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setIsOpen(true);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="SEARCH..."
                aria-label="Search games"
                className="search-input"
              />

              <kbd className="search-kbd" aria-hidden="true">
                Ctrl+K
              </kbd>
            </div>

            {dropdownOpen && (
              <div className="search-dropdown">
                {showLoading ? (
                  <div
                    className="search-dropdown-state"
                    role="status"
                  >
                    Searching...
                  </div>
                ) : isError ? (
                  <div
                    className="search-dropdown-state search-dropdown-error"
                    role="alert"
                  >
                    Could not search games. Try again.
                  </div>
                ) : results.length === 0 ? (
                  <div
                    className="search-dropdown-state"
                    role="status"
                  >
                    No games found
                  </div>
                ) : (
                  <ul
                    id={LISTBOX_ID}
                    role="listbox"
                    aria-label="Steam games"
                    className="search-listbox"
                  >
                    {results.map((game, index) => {
                      const isActive = index === safeActiveIndex;
                      const isFewReviews =
                        game.reviewCount > 0 && game.reviewCount < 50;
                      const reviewLabel =
                        game.reviewCount === 0
                          ? "-"
                          : isFewReviews
                            ? "Few reviews"
                            : `${game.reviewScore}%`;
                      const reviewAriaLabel =
                        game.reviewCount === 0
                          ? "No reviews"
                          : isFewReviews
                            ? "Few reviews"
                            : `${game.reviewScore}% positive reviews`;

                      return (
                        <li
                          key={game.appId}
                          id={`topbar-search-option-${game.appId}`}
                          role="option"
                          aria-selected={isActive}
                          className={`search-option${
                            isActive ? " is-active" : ""
                          }`}
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => selectGame(game.appId)}
                        >
                          <img
                            src={game.image}
                            alt=""
                            className="search-option-thumb"
                            width={56}
                            height={32}
                            loading="lazy"
                          />

                          <span className="search-option-name">
                            {game.name}
                          </span>

                          <span className="search-option-meta">
                            <span
                              className={`search-option-review${
                                isFewReviews
                                  ? " search-option-review--few"
                                  : ""
                              }`}
                              aria-label={reviewAriaLabel}
                            >
                              {reviewLabel}
                            </span>

                            <span className="search-option-pricing">
                              {game.discount > 0 && (
                                <span className="search-option-discount">
                                  -{game.discount}%
                                </span>
                              )}
                              <span className="search-option-price">
                                {formatPrice(game)}
                              </span>
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {mobileThemeSwitcher && (
            <div className="mobile-theme-slot">
              {mobileThemeSwitcher}
            </div>
          )}

          {user ? (
            <div className="profile-wrap">
              <button
                className="profile-trigger"
                aria-label="Account menu"
                aria-expanded={menuOpen}
                onClick={toggleMenu}
              >
                <Avatar size="sm" />

                <span className="profile-trigger-name">
                  {user.username}
                </span>

                <ChevronDown
                  size={16}
                  className={menuOpen ? "rotate" : ""}
                />
              </button>

              {menuOpen && (
                <ProfileMenu
                  onManage={openSettings}
                  onClose={closeMenu}
                />
              )}
            </div>
          ) : (
            <button
              onClick={openLogin}
              className="login-btn"
            >
              <LogIn size={18} />
              LOGIN
            </button>
          )}
        </div>
      </div>

      {settingsOpen && user && (
        <ProfileSettingsModal
          onClose={closeSettings}
        />
      )}
    </>
  );
};

export default Topbar;
