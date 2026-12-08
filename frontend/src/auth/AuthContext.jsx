import { createContext, useContext, useEffect, useMemo, useState } from "react";
const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [loading, setLoading] = useState(true);
  async function request(path, options = {}, token = accessToken) {
    const response = await fetch(`${API}${path}`, { ...options, credentials: "include", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error?.message || "Request failed.");
    return body.data;
  }
  function applySession(data) {
    setUser(data.user); setOrganizations(data.organizations || []);
    setActiveOrganizationId(String(data.activeOrganizationId || data.organizations?.[0]?.organization?.id || ""));
    setAccessToken(data.accessToken || "");
  }
  async function register(values) { const data = await request("/auth/register-organization", { method: "POST", body: JSON.stringify(values) }, ""); applySession(data); }
  async function login(values) { const data = await request("/auth/login", { method: "POST", body: JSON.stringify(values) }, ""); applySession(data); }
  async function logout() { try { await request("/auth/logout", { method: "POST" }, ""); } finally { setUser(null); setOrganizations([]); setActiveOrganizationId(""); setAccessToken(""); } }
  async function refresh() { const data = await request("/auth/refresh", { method: "POST" }, ""); setAccessToken(data.accessToken); return data.accessToken; }
  async function apiRequest(path, options = {}) {
    try { return await request(path, { ...options, headers: { ...(options.headers || {}), ...(activeOrganizationId ? { "X-Organization-Id": activeOrganizationId } : {}) } }); }
    catch (error) { if (/token|authentication|unauthorized/i.test(error.message)) { const next = await refresh(); return request(path, { ...options, headers: { ...(options.headers || {}), ...(activeOrganizationId ? { "X-Organization-Id": activeOrganizationId } : {}) } }, next); } throw error; }
  }
  useEffect(() => { let mounted = true; (async () => { try { const token = await refresh(); const me = await request("/auth/me", {}, token); if (mounted) { setAccessToken(token); setUser(me.user); setOrganizations(me.organizations || []); setActiveOrganizationId(String(me.organizations?.[0]?.organization?.id || "")); } } catch { /* no existing session */ } finally { if (mounted) setLoading(false); } })(); return () => { mounted = false; }; }, []);
  const value = useMemo(() => ({ user, organizations, activeOrganizationId, setActiveOrganizationId, accessToken, loading, register, login, logout, apiRequest }), [user, organizations, activeOrganizationId, accessToken, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);