
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import api from "../services/api";

const SnippetContext = createContext();

export const useSnippets = () => useContext(SnippetContext);

export function SnippetProvider({ children }) {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [captureNotice, setCaptureNotice] = useState(null);

  const knownIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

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

  // Update known snippet IDs
  const updateKnownIds = (items) => {
    knownIdsRef.current = new Set(
      items.map((item) => String(item.id))
    );
  };

  // Fetch snippets from backend
  const fetchSnippets = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/snippets");

      const normalized = response.data.map(normalizeSnippet);

      setSnippets(normalized);
      updateKnownIds(normalized);

      return normalized;
    } catch (err) {
      const message =
        err.response?.data?.error ||
        "Unable to connect to SmartSnip server.";

      setError(message);
      throw err;
    }
  }, []);

  // Initial loading, legacy migration and background synchronization
  useEffect(() => {
    let active = true;
    let pollingInterval;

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

        if (!active) return;

        const normalized = serverSnippets.map(normalizeSnippet);

        setSnippets(normalized);
        updateKnownIds(normalized);
        setError("");

        initializedRef.current = true;

        // Poll backend for snippets saved externally
        pollingInterval = setInterval(async () => {
          if (!active || document.visibilityState === "hidden") {
            return;
          }

          try {
            const latestResponse = await api.get("/snippets");

            if (!active) return;

            const latest = latestResponse.data.map(normalizeSnippet);

            const newCaptures = latest.filter(
              (item) =>
                !knownIdsRef.current.has(String(item.id))
            );

            if (newCaptures.length > 0) {
              const newestCapture = newCaptures[0];

              setCaptureNotice({
                id: `${newestCapture.id}-${Date.now()}`,
                title: newestCapture.title || "New snippet",
                source:
                  newestCapture.domain ||
                  newestCapture.url ||
                  "Chrome Extension",
                createdAt: newestCapture.createdAt,
              });
            }

            setSnippets(latest);
            updateKnownIds(latest);
            setError("");
          } catch (err) {
            if (active) {
              setError(
                err.response?.data?.error ||
                  "Unable to synchronize with SmartSnip server."
              );
            }
          }
        }, 10000);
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
      initializedRef.current = false;

      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, []);

  // Add snippet
  const addSnippet = async (snippet) => {
    try {
      setError("");

      const payload = normalizeSnippet(snippet);

      const response = await api.post("/snippets", payload);

      const savedSnippet = normalizeSnippet(response.data);

      setSnippets((prev) => {
        const updated = [savedSnippet, ...prev];

        updateKnownIds(updated);

        return updated;
      });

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
          String(item.id) === String(id)
            ? updatedSnippet
            : item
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

      setSnippets((prev) => {
        const updated = prev.filter(
          (item) => String(item.id) !== String(id)
        );

        updateKnownIds(updated);

        return updated;
      });
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to delete snippet."
      );

      throw err;
    }
  };

  // Dismiss capture notification
  const dismissCaptureNotice = () => {
    setCaptureNotice(null);
  };

  return (
    <SnippetContext.Provider
      value={{
        snippets,
        loading,
        error,
        captureNotice,
        dismissCaptureNotice,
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
