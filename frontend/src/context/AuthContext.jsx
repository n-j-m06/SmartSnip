
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const token = sessionStorage.getItem("smartsnip_token");

      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");

        if (active) {
          setUser(response.data.user);
        }
      } catch {
        sessionStorage.removeItem("smartsnip_token");

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (name, password) => {
    const response = await api.post("/auth/login", {
      name,
      password,
    });

    sessionStorage.setItem("smartsnip_token", response.data.token);
    setUser(response.data.user);

    return response.data.user;
  };

  // Registration creates an account but does NOT log the user in.
  const register = async (name, password) => {
    const response = await api.post("/auth/register", {
      name,
      password,
    });

    return response.data;
  };

  const logout = () => {
    sessionStorage.removeItem("smartsnip_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
