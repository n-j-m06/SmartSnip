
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

export function SnippetProvider({ children }) {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch snippets from SQLite through Express
  const fetchSnippets = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/snippets");

      setSnippets(response.data);

      return response.data;
    } catch (err) {
      const message =
        err.response?.data?.error ||
        "Unable to connect to SmartSnip server.";

      setError(message);
      throw err;
    }
  }, []);

  // Load database records and migrate existing browser data
  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const response = await api.get("/snippets");

        if (!active) return;

        let serverSnippets = response.data;

        const legacyData = JSON.parse(
          localStorage.getItem("smartsnip_data") || "[]"
        );

        // Migrate old LocalStorage snippets only if
        // the backend database is empty.
        if (
          serverSnippets.length === 0 &&
          Array.isArray(legacyData) &&
          legacyData.length > 0
        ) {
          for (const item of legacyData) {
            const migrated = await api.post("/snippets", {
              title: item.title,
              content: item.content,
              url: item.url || "",
              category: item.category || "Other",
              tags: Array.isArray(item.tags) ? item.tags : [],
              favorite: Boolean(item.favorite),
            });
          }

          localStorage.removeItem("smartsnip_data");

          const updated = await api.get("/snippets");
          serverSnippets = updated.data;
        }

        if (active) {
          setSnippets(serverSnippets);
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
        if (active) setLoading(false);
      }
    };

    initialize();

    return () => {
      active = false;
    };
  }, []);

  // Add snippet
  const addSnippet = async (snippet) => {
    try {
      setError("");

      const response = await api.post("/snippets", snippet);

      setSnippets((prev) => [
        response.data,
        ...prev,
      ]);

      return response.data;
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to save snippet."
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

  // Update snippet
  const updateSnippet = async (id, updatedData) => {
    try {
      setError("");

      const response = await api.put(
        `/snippets/${id}`,
        updatedData
      );

      setSnippets((prev) =>
        prev.map((item) =>
          item.id === id ? response.data : item
        )
      );

      return response.data;
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to update snippet."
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
        deleteSnippet,
        updateSnippet,
        fetchSnippets,
      }}
    >
      {children}
    </SnippetContext.Provider>
  );
}
