import { useCallback, useState } from "react";

import {
  Search,
  LogIn,
  ChevronDown,
} from "lucide-react";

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

  mobileThemeSwitcher?: React.ReactNode;
}

const Topbar = ({
  search,
  setSearch,
  mobileThemeSwitcher,
}: Props) => {
  const { user } =
    useAuth();

  const { openLogin } =
    useAuthModal();

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [
    settingsOpen,
    setSettingsOpen,
  ] = useState(false);


  const closeMenu = useCallback(
    () => setMenuOpen(false),
    []
  );

  const toggleMenu =
    () => {
      setMenuOpen(
        (prev) => !prev
      );
    };

  const openSettings =
    () => {
      setSettingsOpen(true);
      setMenuOpen(false);
    };

  const closeSettings =
    () => {
      setSettingsOpen(false);
    };

  return (
    <>
      <div className="topbar">
        <div className="topbar-brand">
          <h1 className="topbar-title">
            STEAM100
          </h1>

          <p className="topbar-subtitle">
            PLAYER ACTIVITY & PERFORMANCE INDEX
          </p>
        </div>

        <div className="topbar-actions">
          <div className="search-box">
            <Search size={16} />

            <input
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
              placeholder="SEARCH..."
              aria-label="Search games"
              className="search-input"
            />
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
                onClick={
                  toggleMenu
                }
              >
                <Avatar size="sm" />

                <span className="profile-trigger-name">
                  {user.username}
                </span>

                <ChevronDown
                  size={16}
                  className={
                    menuOpen
                      ? "rotate"
                      : ""
                  }
                />
              </button>

              {menuOpen && (
                <ProfileMenu
                  onManage={
                    openSettings
                  }
                  onClose={closeMenu}
                />
              )}
            </div>
          ) : (
            <button
              onClick={
                openLogin
              }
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
          onClose={
            closeSettings
          }
        />
      )}
    </>
  );
};

export default Topbar;
