import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authChannel } from "../services/authChannel";
import {
  logoutUser,
  logoutUserFromAllDevices,
  refreshToken,
} from "../services/authService";
import { setAuthExpiredHandler } from "../services/axios.interceptors";
import { clearToken, setToken } from "../services/token.manager";
import { socket } from "../socket/socket.js";

const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await refreshToken();
        const token = response.data.token;

        // call token manager.js
        setToken(token);
        setUser(response.data.user);
      } catch {
        setUser(null);
        clearToken();
      } finally {
        setLoading(false);
      }
    };

    void restoreSession();
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    clearToken();
    void navigate("/login");
  }, [navigate]);

  // event listener setup
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === "LOGOUT") clearAuth();
    };

    // wait for a message from another tab
    authChannel.addEventListener("message", handleMessage);

    return () => {
      // removes listener during cleanup
      authChannel.removeEventListener("message", handleMessage);
    };
  }, [clearAuth]);

  useEffect(() => {
    setAuthExpiredHandler(() => {
      setUser(null);
      clearToken();
      void navigate("/login");
    });
  }, [navigate]);

  // logout single devices
  const logout = useCallback(async () => {
    try {
      await logoutUser();
      toast.success("Logged out successfully");
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      clearAuth();

      authChannel.postMessage({
        type: "LOGOUT",
      });
    }
  }, [clearAuth]);

  // logout all devices
  const logoutAll = useCallback(async () => {
    try {
      await logoutUserFromAllDevices();
      toast.success("Logged out from all devices successfully");
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Could not log out other devices");
    } finally {
      clearAuth();
      authChannel.postMessage({
        type: "LOGOUT",
      });
    }
  }, [clearAuth]);

  // when the server forces logout
  const isLoggedIn = Boolean(user);

  useEffect(() => {
    if (!isLoggedIn) return;

    const handleProfileUpdated = (updatedUser) => {
      if (updatedUser) {
        setUser(updatedUser);
      }
    };

    const events = ["logout:all", "password:changed", "password:reset"];
    events.forEach((name) => socket.on(name, clearAuth));
    socket.on("profile:updated", handleProfileUpdated);
    socket.connect();

    return () => {
      events.forEach((name) => socket.off(name, clearAuth));
      socket.off("profile:updated", handleProfileUpdated);
      socket.disconnect();
    };
  }, [isLoggedIn, clearAuth]);

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      logout,
      logoutAll,
    }),
    [user, loading, logout, logoutAll],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAuth = () => {
  return useContext(AppContext);
};
