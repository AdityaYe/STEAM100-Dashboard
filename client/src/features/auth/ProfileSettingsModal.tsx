import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";

import { getErrorMessage } from "../../api/axios";

import {
  updateProfile,
  updatePassword,
} from "../../api/auth";

import { useEscape } from "../../hooks/useEscape";
import { useAuth } from "./AuthContext";
import DeleteAccountForm from "./DeleteAccountForm";

interface Props {

  onClose: () => void;
}

const ProfileSettingsModal = ({

  onClose,
}: Props) => {
  const {
    user,
    setUserData,
    logout,
  } = useAuth();

  useEscape(onClose);

  const [tab, setTab] =
    useState<
      "profile" | "security" | "delete"
    >("profile");

  const [username, setUsername] =
    useState(
      user?.username || ""
    );

  const [
    currentPassword,
    setCurrentPassword,
  ] = useState("");

  const [
    newPassword,
    setNewPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [loading, setLoading] =
    useState(false);


  const handleProfileSave =
    async (e: FormEvent) => {
      e.preventDefault();

      if (
        username.trim()
          .length < 3
      ) {
        toast.error(
          "Username must be at least 3 characters"
        );
        return;
      }

      try {
        setLoading(true);

        const res =
          await updateProfile(
            username.trim()
          );

        setUserData(
          res.user
        );

        toast.success(
          "Profile updated"
        );
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            "Failed to update profile"
          )
        );
      } finally {
        setLoading(false);
      }
    };

  const handlePasswordSave =
    async (e: FormEvent) => {
      e.preventDefault();

      if (
        !currentPassword
      ) {
        toast.error(
          "Current password required"
        );
        return;
      }

      if (
        newPassword.length <
        6
      ) {
        toast.error(
          "New password must be at least 6 characters"
        );
        return;
      }

      if (
        newPassword !==
        confirmPassword
      ) {
        toast.error(
          "Passwords do not match"
        );
        return;
      }

      try {
        setLoading(true);

        await updatePassword(
          currentPassword,
          newPassword
        );

        toast.success(
          "Password updated. Please login again."
        );

        setTimeout(() => {
          logout();
          onClose();
        }, 900);
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            "Failed to update password"
          )
        );
      } finally {
        setLoading(false);
      }
    };


  const isProfileTab =
    tab === "profile";

  return (
    <div className="auth-modal-overlay">
      <div className="auth-modal profile-modal-shell">
        <div className="auth-modal-topbar">
          <button
            onClick={onClose}
            className="auth-close-btn"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="profile-body">
          <h2 className="auth-title">
            {tab === "delete"
              ? "Delete account"
              : "Manage Profile"}
          </h2>

          {tab === "delete" ? (
            <DeleteAccountForm
              onCancel={() => setTab("profile")}
              onDeleted={onClose}
            />
          ) : (
          <>
          <div className="profile-tabs">
            <button
              onClick={() =>
                setTab(
                  "profile"
                )
              }
              className={`profile-tab ${
                isProfileTab
                  ? "active"
                  : ""
              }`}
            >
              New Username
            </button>

            <button
              onClick={() =>
                setTab(
                  "security"
                )
              }
              className={`profile-tab ${
                !isProfileTab
                  ? "active"
                  : ""
              }`}
            >
              New Password
            </button>
          </div>

          {isProfileTab ? (
            <form onSubmit={handleProfileSave}>
              <input
                value={
                  username
                }
                onChange={(e) =>
                  setUsername(
                    e.target
                      .value
                  )
                }
                className="auth-input"
                placeholder="Username"
                aria-label="Username"
                maxLength={30}
              />

              <button
              type="submit"
              disabled={loading}
              className="auth-submit-btn"
              >
                {loading
                  ? "Saving..."
                  : "Save Changes"}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSave}>
              <input
                type="password"
                value={
                  currentPassword
                }
                onChange={(e) =>
                  setCurrentPassword(
                    e.target
                      .value
                  )
                }
                className="auth-input"
                placeholder="Current Password"
                aria-label="Current Password"
                autoComplete="current-password"
              />

              <input
                type="password"
                value={
                  newPassword
                }
                onChange={(e) =>
                  setNewPassword(
                    e.target
                      .value
                  )
                }
                className="auth-input"
                placeholder="New Password"
                aria-label="New Password"
                autoComplete="new-password"
              />

              <input
                type="password"
                value={
                  confirmPassword
                }
                onChange={(e) =>
                  setConfirmPassword(
                    e.target
                      .value
                  )
                }
                className="auth-input"
                placeholder="Confirm Password"
                aria-label="Confirm Password"
                autoComplete="new-password"
              />


              <button
              type="submit"
              disabled={loading}
              className="auth-submit-btn"
              >
                {loading
                  ? "Updating..."
                  : "Update Password"}
              </button>
            </form>
          )}

          <button
            type="button"
            className="delete-account-link"
            onClick={() => setTab("delete")}
          >
            Delete account
          </button>
          </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileSettingsModal;