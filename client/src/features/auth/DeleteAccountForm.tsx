import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";

import { deleteAccount } from "../../api/auth";
import { getErrorMessage } from "../../api/axios";
import { useAuth } from "./AuthContext";

const CONFIRM_WORD = "DELETE";

interface Props {
  onCancel: () => void;
  onDeleted: () => void;
}

const DeleteAccountForm = ({ onCancel, onDeleted }: Props) => {
  const { user, logout } = useAuth();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  const isGoogle = Boolean(user?.googleId);
  const isReady = isGoogle
    ? value.trim() === CONFIRM_WORD
    : value.length > 0;

  const label = isGoogle
    ? `Type ${CONFIRM_WORD} to confirm`
    : "Your password";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await deleteAccount(isGoogle ? "" : value);
      logout();
      toast.success("Your account was deleted");
      onDeleted();
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Could not delete your account")
      );
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <p className="delete-account-text">
        This deletes your account, favorites, ratings and recommendations
        for good. It cannot be undone.
      </p>

      <input
        type={isGoogle ? "text" : "password"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="auth-input"
        placeholder={label}
        aria-label={label}
        autoComplete={isGoogle ? "off" : "current-password"}
      />

      <button
        type="submit"
        disabled={!isReady || loading}
        className="auth-submit-btn delete-account-submit"
      >
        {loading ? "Deleting..." : "Delete my account"}
      </button>

      <button
        type="button"
        className="delete-account-link"
        onClick={onCancel}
      >
        Keep my account
      </button>
    </form>
  );
};

export default DeleteAccountForm;
