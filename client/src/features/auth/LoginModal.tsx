import {
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import {
  loginUser,
  registerUser,
} from "../../api/auth";

import {
  API_URL,
  getErrorMessage,
} from "../../api/axios";

import { useAuth } from "./AuthContext";
import { useAuthModal } from "./AuthModalContext";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useEscape } from "../../hooks/useEscape";

interface LoginModalProps {

  onClose: () => void;
}

type AuthMode =
  | "login"
  | "register";

interface LoginForm {
  username: string;
  email: string;
  password: string;
}

type FormField =
  keyof LoginForm;

const GOOGLE_URL =
  `${API_URL}/api/auth/google`;

const initialForm: LoginForm = {
  username: "",
  email: "",
  password: "",
};

const LoginModal = ({

  onClose,
}: LoginModalProps) => {
  const { login } =
    useAuth();

  const {
    mode,
    setMode,
  } =
    useAuthModal();

  useEscape(onClose);

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const isRegister =
    mode === "register";

  const [form, setForm] =
    useState<LoginForm>(
      initialForm
    );

  const updateField = (
    key: FormField,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleInput =
    (field: FormField) =>
    (
      e: ChangeEvent<HTMLInputElement>
    ) => {
      updateField(
        field,
        e.target.value
      );
    };

  const switchMode = (
    nextMode: AuthMode
  ) => {
    setMode(nextMode);
  };

  const handleSubmit =
    async (
      e: FormEvent
    ) => {
      e.preventDefault();

      try {
        setIsSubmitting(
          true
        );

        const res =
          isRegister
            ? await registerUser(
                form
              )
            : await loginUser(
                form
              );

        login(res);
        onClose();
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            "Authentication failed"
          )
        );

        setIsSubmitting(
          false
        );
      }
    };

  return (
    <div className="auth-modal-overlay">
      <form
        className="auth-modal"
        onSubmit={handleSubmit}
      >
        <div className="auth-modal-topbar">
          <button
            type="button"
            onClick={onClose}
            className="auth-close-btn"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <h2 className="auth-title">
          {isRegister
            ? "Register"
            : "Login"}
        </h2>

        {isRegister && (
          <input
            value={
              form.username
            }
            placeholder="Username"
            aria-label="Username"
            autoComplete="username"
            required
            minLength={3}
            maxLength={30}
            className="auth-input"
            onChange={handleInput(
              "username"
            )}
          />
        )}

        <input
          value={form.email}
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
          className="auth-input"
          onChange={handleInput(
            "email"
          )}
        />

        <input
          value={
            form.password
          }
          type="password"
          placeholder="Password"
          aria-label="Password"
          autoComplete={
            isRegister
              ? "new-password"
              : "current-password"
          }
          required
          minLength={
            isRegister ? 6 : undefined
          }
          className="auth-input"
          onChange={handleInput(
            "password"
          )}
        />

        <button
          type="submit"
          disabled={
            isSubmitting
          }
          className="auth-submit-btn"
        >
          {isSubmitting
            ? "PLEASE WAIT..."
            : isRegister
            ? "Register"
            : "Login"}
        </button>

        <a
          href={GOOGLE_URL}
          className="auth-google-btn"
        >
          Continue with Google
        </a>

        <p className="auth-google-note">
          We only save your name, email and Google ID. We never see your
          Google password. Google may email you to confirm the sign-in.{" "}
          <Link
            to="/privacy"
            onClick={onClose}
            className="privacy-link"
          >
            Privacy
          </Link>
        </p>

        <p className="auth-switch">
          {isRegister ? (
            <>
              Already have an
              account?{" "}
              <button
                type="button"
                className="auth-switch-action"
                onClick={() =>
                  switchMode(
                    "login"
                  )
                }
              >
                Login
              </button>
            </>
          ) : (
            <>
              New user?{" "}
              <button
                type="button"
                className="auth-switch-action"
                onClick={() =>
                  switchMode(
                    "register"
                  )
                }
              >
                Register
              </button>
            </>
          )}
        </p>
      </form>
    </div>
  );
};

export default LoginModal;