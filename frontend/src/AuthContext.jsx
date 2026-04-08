import { createContext, useContext, useState, useEffect, use } from "react";
import api from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    if (token && username) {
      setUser({ username });
    }
    setLoading(false);
  }, [])

  const login = async (username, password) => {
    const res = await api.post('/auth/token', { username, password })
    localStorage.setItem('token', res.data.access_token)
    localStorage.setItem('username', username)
    setUser({ username })
  }

  const register = async (email, username, password) => {
    await api.post('/auth/register', { email, username, password })
    await login(username, password)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)