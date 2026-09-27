import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("bug-tracker-user") || "null"),
  );
  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener("auth:expired", expire);
    return () => window.removeEventListener("auth:expired", expire);
  }, []);
  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("bug-tracker-token", data.token);
    localStorage.setItem("bug-tracker-user", JSON.stringify(data.user));
    setUser(data.user);
  }
  function logout() {
    localStorage.removeItem("bug-tracker-token");
    localStorage.removeItem("bug-tracker-user");
    setUser(null);
  }
  function updateSession(nextUser, token) {
    localStorage.setItem("bug-tracker-token", token);
    localStorage.setItem("bug-tracker-user", JSON.stringify(nextUser));
    setUser(nextUser);
  }
  return (
    <AuthContext.Provider value={{ user, login, logout, updateSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
