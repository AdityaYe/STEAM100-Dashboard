import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import api, { AUTH_EXPIRED_EVENT } from "../../api/axios";
import { logoutUser } from "../../api/auth";

interface User {
  _id: string;
  username: string;
  email: string;
  /** set for Google accounts, which have no password */
  googleId?: string;
}

interface LoginPayload {
  user: User;
  token: string;
}

interface AuthContextType {
  user: User | null;
  login: (data: LoginPayload) => void;
  logout: () => void;
  setUserData: (user: User) => void;
}

const TOKEN_KEY = "token";
const USER_KEY = "user";

const AuthContext =
  createContext<AuthContextType | null>(null);

const setStoredUser = (user: User) =>
  localStorage.setItem(USER_KEY, JSON.stringify(user));

const clearStoredAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// Show the last known user at once; /me confirms it in the background.
const getStoredUser = (): User | null => {
  if (!localStorage.getItem(TOKEN_KEY)) return null;

  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? "null");
  } catch {
    return null;
  }
};

// Google login returns with the token in the URL.
const takeTokenFromUrl = () => {
  const token =
    window.location.href.match(/[?#&]token=([^&#]+)/)?.[1];

  if (!token) return;

  clearStoredAuth();
  localStorage.setItem(TOKEN_KEY, token);
  window.history.replaceState({}, document.title, "/");
};

takeTokenFromUrl();

export const AuthProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [user, setUser] =
    useState<User | null>(getStoredUser);

  const setUserData = (value: User) => {
    setUser(value);
    setStoredUser(value);
  };

  const clearUser = () => {
    clearStoredAuth();
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, clearUser);

    if (localStorage.getItem(TOKEN_KEY)) {
      api
        .get<User>("/api/auth/me")
        .then((res) => {
          // ignore the reply if the user logged out meanwhile
          if (localStorage.getItem(TOKEN_KEY)) {
            setUserData(res.data);
          }
        })
        // an expired session is handled by AUTH_EXPIRED_EVENT
        .catch(() => {});
    }

    return () =>
      window.removeEventListener(AUTH_EXPIRED_EVENT, clearUser);
  }, []);

  const login = ({ user, token }: LoginPayload) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUserData(user);
  };

  const logout = () => {
    clearUser();
    // best effort: clears the refresh cookie
    logoutUser().catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout, setUserData }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
};
