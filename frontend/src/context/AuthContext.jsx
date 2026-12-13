import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect
} from "react";

import api, {
  setAccessToken,
  clearAccessToken,
  getApiError
} from "../lib/api";

const AuthContext = createContext(null);
const SESSION_KEY = "codeatlas_dev_session";

function removeSavedSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    try {
      const savedPersistentSession = localStorage.getItem(SESSION_KEY);
      const savedTabSession = sessionStorage.getItem(SESSION_KEY);
      const saved = savedPersistentSession || savedTabSession;

      if (saved) {
        const session = JSON.parse(saved);

        if (session.demoMode && session.user) {
          setDemoMode(true);
          setUser(session.user);
        } else if (session.accessToken && session.user) {
          if (!savedPersistentSession) {
            localStorage.setItem(SESSION_KEY, saved);
          }
          sessionStorage.removeItem(SESSION_KEY);
          setAccessToken(session.accessToken);
          setUser(session.user);
        } else {
          removeSavedSession();
        }
      }
    } catch {
      removeSavedSession();
    }

    setSessionLoading(false);
  }, []);

  const saveSession = useCallback((data) => {
    if (!data?.accessToken || !data?.user) {
      throw new Error("The server returned an incomplete login response.");
    }

    setAccessToken(data.accessToken);
    setUser(data.user);
    setDemoMode(false);

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        accessToken: data.accessToken,
        user: data.user,
        demoMode: false
      })
    );
    sessionStorage.removeItem(SESSION_KEY);
  }, []);

  const startDemo = useCallback(() => {
    clearAccessToken();

    const demoUser = {
      _id: "codeatlas-demo-user",
      name: "Demo Developer",
      username: "demo_developer",
      email: "demo@codeatlas.local"
    };

    setUser(demoUser);
    setDemoMode(true);

    localStorage.removeItem(SESSION_KEY);
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        user: demoUser,
        demoMode: true
      })
    );
  }, []);

  const googleLogin = useCallback(async ({ credential, username }) => {
    setLoading(true);

    try {
      const response = await api.post("/auth/google", { credential, username });
      saveSession(response.data);

      return { success: true, user: response.data.user };
    } catch (error) {
      return {
        success: false,
        message: getApiError(error),
        requiresUsername: Boolean(error.response?.data?.requiresUsername)
      };
    } finally {
      setLoading(false);
    }
  }, [saveSession]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Local logout must still work if the server is unavailable.
    }

    clearAccessToken();
    removeSavedSession();
    setUser(null);
    setDemoMode(false);
  }, []);

  const updateUser = useCallback((updates) => {
    if (!user) return;
    const updatedUser = {
      ...user,
      ...updates,
      id: user.id || updates.id || updates._id
    };
    setUser(updatedUser);
    const storage = demoMode ? sessionStorage : localStorage;
    const saved = storage.getItem(SESSION_KEY);
    if (saved) {
      const session = JSON.parse(saved);
      storage.setItem(SESSION_KEY, JSON.stringify({
        ...session,
        user: updatedUser
      }));
    }
  }, [demoMode, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionLoading,
        demoMode,
        isAuthenticated: Boolean(user),
        updateUser,
        googleLogin,
        logout,
        startDemo
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}


