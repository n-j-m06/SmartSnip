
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

  // Normalize snippet data
  const normalizeSnippet = (snippet) => ({
    ...snippet,
    url: snippet.url || "",
    category: snippet.category || "Other",
    tags: Array.isArray(snippet.tags) ? snippet.tags : [],
    favorite: Boolean(snippet.favorite),
    pageTitle: snippet.pageTitle || "",
    domain: snippet.domain || "",
    contextText: snippet.contextText || "",
  });

  // Fetch snippets from backend
  const fetchSnippets = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/snippets");

      const normalized = response.data.map(normalizeSnippet);

      setSnippets(normalized);

      return normalized;
    } catch (err) {
      const message =
        err.response?.data?.error ||
        "Unable to connect to SmartSnip server.";

      setError(message);
      throw err;
    }
  }, []);

  // Initial loading and legacy data migration
  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        setError("");

        const response = await api.get("/snippets");

        let serverSnippets = response.data;

        const legacyData = JSON.parse(
          localStorage.getItem("smartsnip_data") || "[]"
        );

        if (
          serverSnippets.length === 0 &&
          Array.isArray(legacyData) &&
          legacyData.length > 0
        ) {
          for (const item of legacyData) {
            await api.post("/snippets", {
              title: item.title,
              content: item.content,
              url: item.url || "",
              category: item.category || "Other",
              tags: Array.isArray(item.tags) ? item.tags : [],
              favorite: Boolean(item.favorite),
              pageTitle: item.pageTitle || "",
              domain: item.domain || "",
              contextText: item.contextText || "",
            });
          }

          localStorage.removeItem("smartsnip_data");

          const updated = await api.get("/snippets");

          serverSnippets = updated.data;
        }

        if (active) {
          setSnippets(serverSnippets.map(normalizeSnippet));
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

    return () => {
      active = false;
    };
  }, []);

  // Add snippet
  const addSnippet = async (snippet) => {
    try {
      setError("");

      const payload = normalizeSnippet(snippet);

      const response = await api.post("/snippets", payload);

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

      const payload = normalizeSnippet(updatedData);

      const response = await api.put(
        `/snippets/${id}`,
        payload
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
