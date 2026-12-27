import { useEffect, useState } from "react";

import {
  Settings,
  LogOut,
} from "lucide-react";

import { useAuth } from "../../features/auth/AuthContext";
import { useEscape } from "../../hooks/useEscape";

interface Props {
  onManage: () => void;
  onClose: () => void;
}

const ProfileMenu = ({
  onManage,
  onClose,
}: Props) => {
  useEscape(onClose);

  useEffect(() => {
    const closeOutside = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".profile-wrap")) {
        onClose();
      }
    };

    document.addEventListener("mousedown", closeOutside);

    return () =>
      document.removeEventListener("mousedown", closeOutside);
  }, [onClose]);

  const { user, logout } =
    useAuth();

  const [
    isCompact,
    setIsCompact,
  ] = useState(
    window.innerWidth <= 1024
  );

  useEffect(() => {
    const handleResize =
      () => {
        setIsCompact(
          window.innerWidth <=
            1024
        );
      };

    window.addEventListener(
      "resize",
      handleResize
    );

    return () =>
      window.removeEventListener(
        "resize",
        handleResize
      );
  }, []);

  return (
    <div className="profile-dropdown">
      {isCompact && user && (
        <div className="profile-dropdown-user">
          {user.username}
        </div>
      )}

      <button
        className="profile-dropdown-item"
        onClick={onManage}
      >
        <Settings size={16} />
        Manage Profile
      </button>

      <button
        className="profile-dropdown-item"
        onClick={() => {
          onClose();
          logout();
        }}
      >
        <LogOut size={16} />
        Logout
      </button>
    </div>
  );
};

export default ProfileMenu;