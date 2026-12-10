
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import api from "../services/api";

const SnippetContext = createContext();

export const useSnippets = () => useContext(SnippetContext);

function normalizeSnippet(snippet) {
  return {
    ...snippet,
    url: snippet.url || "",
    category: snippet.category || "Other",
    tags: Array.isArray(snippet.tags) ? snippet.tags : [],
    favorite: Boolean(snippet.favorite),
    pageTitle: snippet.pageTitle || "",
    domain: snippet.domain || "",
    contextText: snippet.contextText || "",
    aiSummary: snippet.aiSummary || "",
    aiKeyPoints: Array.isArray(snippet.aiKeyPoints)
      ? snippet.aiKeyPoints
      : [],
    aiTakeaways: Array.isArray(snippet.aiTakeaways)
      ? snippet.aiTakeaways
      : [],
    summarizedAt: snippet.summarizedAt || null,
  };
}

export function SnippetProvider({ children }) {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch authenticated user's snippets
  const fetchSnippets = useCallback(async () => {
    try {
      const response = await api.get("/snippets");
      const normalized = response.data.map(normalizeSnippet);

      setSnippets(normalized);
      setError("");

      return normalized;
    } catch (err) {
      const message =
        err.response?.data?.error ||
        "Unable to connect to SmartSnip server.";

      setError(message);
      throw err;
    }
  }, []);

  // Initial loading and automatic synchronization
  useEffect(() => {
    let active = true;
    let intervalId;

    const initialize = async () => {
      try {
        const response = await api.get("/snippets");

        if (active) {
          setSnippets(response.data.map(normalizeSnippet));
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
            "Unable to load snippets. Check whether the backend is running."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initialize();

    // Check for extension-created snippets every 5 seconds
    intervalId = setInterval(() => {
      if (!document.hidden && active) {
        fetchSnippets().catch((err) => {
          console.error("Automatic snippet sync failed:", err);
        });
      }
    }, 5000);

    // Refresh when the user returns to the website tab
    const handleVisibilityChange = () => {
      if (!document.hidden && active) {
        fetchSnippets().catch((err) => {
          console.error("Snippet refresh failed:", err);
        });
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      active = false;
      clearInterval(intervalId);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [fetchSnippets]);

  // Add snippet
  const addSnippet = async (snippet) => {
    try {
      setError("");

      const response = await api.post(
        "/snippets",
        normalizeSnippet(snippet)
      );

      const savedSnippet = normalizeSnippet(response.data);

      setSnippets((prev) => [savedSnippet, ...prev]);

      return savedSnippet;
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to save snippet."
      );
      throw err;
    }
  };

  // Update snippet
  const updateSnippet = async (id, updatedData) => {
    try {
      setError("");

      const response = await api.put(
        `/snippets/${id}`,
        normalizeSnippet(updatedData)
      );

      const updatedSnippet = normalizeSnippet(response.data);

      setSnippets((prev) =>
        prev.map((item) =>
          item.id === id ? updatedSnippet : item
        )
      );

      return updatedSnippet;
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to update snippet."
      );
      throw err;
    }
  };

  // Delete snippet
  const deleteSnippet = async (id) => {
    try {
      setError("");

      await api.delete(`/snippets/${id}`);

      setSnippets((prev) =>
        prev.filter((item) => item.id !== id)
      );
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to delete snippet."
      );
      throw err;
    }
  };

  return (
    <SnippetContext.Provider
      value={{
        snippets,
        loading,
        error,
        addSnippet,
        updateSnippet,
        deleteSnippet,
        fetchSnippets,
      }}
    >
      {children}
    </SnippetContext.Provider>
  );
}
