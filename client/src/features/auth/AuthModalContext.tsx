import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import LoginModal from "./LoginModal";

export type AuthMode =
  | "login"
  | "register";

interface AuthModalContextType {
  mode: AuthMode;

  setMode: (
    mode: AuthMode
  ) => void;

  openLogin: () => void;
  openRegister: () => void;
}

const AuthModalContext =
  createContext<
    AuthModalContextType | null
  >(null);

export const AuthModalProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [open, setOpen] =
    useState(false);

  const [mode, setMode] =
    useState<AuthMode>(
      "login"
    );

  const closeModal =
    () => {
      setOpen(false);
    };

  const openLogin =
    () => {
      setMode("login");
      setOpen(true);
    };

  const openRegister =
    () => {
      setMode(
        "register"
      );
      setOpen(true);
    };

  return (
    <AuthModalContext.Provider
      value={{
        mode,
        setMode,
        openLogin,
        openRegister,
      }}
    >
      {children}

      {open && (
        <LoginModal
          onClose={
            closeModal
          }
        />
      )}
    </AuthModalContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthModal =
  () => {
    const context =
      useContext(
        AuthModalContext
      );

    if (!context) {
      throw new Error(
        "useAuthModal must be used within AuthModalProvider"
      );
    }

    return context;
  };
