
import { useMemo, useState, useEffect } from "react";
import { useSnippets } from "../context/SnippetContext";

import {
  Search,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  X,
  Bookmark,
  Globe,
  CalendarDays,
  Star,
  Tag,
  Filter,
  Loader2,
  AlertCircle,
  FileText,
  Link2,
  Sparkles,
  Image as ImageIcon,
  Clock,
  User,
  Copy,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";

const emptyForm = {
  title: "",
  content: "",
  url: "",
  pageTitle: "",
  domain: "",
  contextText: "",
  category: "Other",
  tags: "",
  favorite: false
};

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

const categories = [
  "Technology",
  "Artificial Intelligence",
  "Research",
  "Programming",
  "Science",
  "Business",
  "Other"
];

function extractDomain(url) {
  if (!url) return "";

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "";
    }

    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : parsed.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
}

export default function Snippets() {
  const {
    snippets,
    loading,
    error,
    addSnippet,
    deleteSnippet,
    updateSnippet
  } = useSnippets();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [metadataLoading, setMetadataLoading] = useState(false);
  const [metadataError, setMetadataError] = useState("");
  const [metadataSuccess, setMetadataSuccess] = useState(false);
  const [metadataDetails, setMetadataDetails] = useState(null);

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [favoriteLoading, setFavoriteLoading] = useState(null);

  // DUPLICATE DETECTION STATES
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [pendingSnippetData, setPendingSnippetData] = useState(null);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  const domain = form.domain || extractDomain(form.url);

  // AUTOMATIC URL METADATA EXTRACTION
  useEffect(() => {
    if (
      !showModal ||
      editingId ||
      !form.url.trim()
    ) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      let parsed;

      try {
        parsed = new URL(form.url.trim());

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Only HTTP and HTTPS URLs are supported.");
        }
      } catch (err) {
        if (!cancelled) {
          setMetadataError(
            err.message || "Please enter a valid webpage URL."
          );
          setMetadataSuccess(false);
        }

        return;
      }

      setMetadataLoading(true);
      setMetadataError("");
      setMetadataSuccess(false);
      setMetadataDetails(null);

      try {
        const response = await fetch(`${API_URL}/metadata`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            url: parsed.href
          }),
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Metadata extraction failed."
          );
        }

        if (cancelled) return;

        const metadata = result.metadata || {};

        const sourceNotes = [
          metadata.author
            ? `Author: ${metadata.author}`
            : "",

          metadata.publishedAt
            ? `Published: ${metadata.publishedAt}`
            : "",

          metadata.readingTime
            ? `Estimated reading time: ${metadata.readingTime} min`
            : "",

          metadata.description
            ? `Description: ${metadata.description}`
            : "",

          metadata.extractedText
            ? `Extracted webpage text: ${metadata.extractedText.slice(0, 2500)}`
            : "",

          metadata.image
            ? `Preview image: ${metadata.image}`
            : ""
        ]
          .filter(Boolean)
          .join("\n\n");

        setForm((prev) => ({
          ...prev,

          title: prev.title.trim()
            ? prev.title
            : metadata.pageTitle || "",

          content: prev.content.trim()
            ? prev.content
            : metadata.suggestedContent ||
              metadata.description ||
              "",

          pageTitle:
            metadata.pageTitle || prev.pageTitle,

          domain:
            metadata.domain || extractDomain(parsed.href),

          contextText: prev.contextText.trim()
            ? prev.contextText
            : sourceNotes,

          category:
            prev.category === "Other" && metadata.category
              ? metadata.category
              : prev.category,

          tags:
            prev.tags.trim()
              ? prev.tags
              : Array.isArray(metadata.tags)
                ? metadata.tags.join(", ")
                : ""
        }));

        setMetadataDetails(metadata);
        setMetadataSuccess(true);
      } catch (err) {
        if (
          err.name !== "AbortError" &&
          !cancelled
        ) {
          setMetadataError(
            err.message || "Metadata extraction failed."
          );
        }
      } finally {
        if (!cancelled) {
          setMetadataLoading(false);
        }
      }
    }, 900);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.url, showModal, editingId]);

  // SEARCH AND CATEGORY FILTERING
  const filtered = useMemo(() => {
    return snippets.filter((item) => {
      const searchableText = [
        item.title,
        item.content,
        item.category,
        item.url,
        item.pageTitle,
        item.domain,
        item.contextText,
        ...(item.tags || [])
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        search.toLowerCase()
      );

      const matchesCategory =
        filter === "All" ||
        item.category === filter;

      return matchesSearch && matchesCategory;
    });
  }, [snippets, search, filter]);

  // RESET DUPLICATE DETECTION
  const resetDuplicateDetection = () => {
    setDuplicateMatches([]);
    setPendingSnippetData(null);
    setShowDuplicateWarning(false);
  };

  // OPEN ADD MODAL
  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });

    setActionError("");
    setMetadataError("");
    setMetadataSuccess(false);
    setMetadataDetails(null);
    resetDuplicateDetection();

    setShowModal(true);
  };

  // OPEN EDIT MODAL
  const openEdit = (snippet) => {
    setEditingId(snippet.id);

    setForm({
      title: snippet.title || "",
      content: snippet.content || "",
      url: snippet.url || "",
      pageTitle: snippet.pageTitle || "",
      domain: snippet.domain || "",
      contextText: snippet.contextText || "",
      category: snippet.category || "Other",
      tags: (snippet.tags || []).join(", "),
      favorite: Boolean(snippet.favorite)
    });

    setActionError("");
    setMetadataError("");
    setMetadataSuccess(false);
    setMetadataDetails(null);
    resetDuplicateDetection();

    setShowModal(true);
  };

  // CLOSE MODAL
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });

    setActionError("");
    setMetadataError("");
    setMetadataSuccess(false);
    setMetadataDetails(null);
    resetDuplicateDetection();
  };

  // HANDLE FORM CHANGES
  const handleChange = (field, value) => {
    setForm((prev) => {
      if (field === "url") {
        return {
          ...prev,
          url: value,
          pageTitle: "",
          domain: "",
          contextText: ""
        };
      }

      return {
        ...prev,
        [field]: value
      };
    });

    // Clear an earlier duplicate warning if the user changes the data.
    if (showDuplicateWarning) {
      resetDuplicateDetection();
    }

    if (field === "url") {
      setMetadataError("");
      setMetadataSuccess(false);
      setMetadataDetails(null);
    }
  };

  // ACTUALLY SAVE THE SNIPPET
  const saveSnippet = async (preparedData) => {
    if (editingId) {
      await updateSnippet(editingId, preparedData);
    } else {
      await addSnippet(preparedData);
    }

    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setActionError("");
    resetDuplicateDetection();
  };

  // CHECK FOR DUPLICATES BEFORE SAVING
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving || metadataLoading) return;

    setSaving(true);
    setActionError("");

    const preparedData = {
      ...form,

      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),

      domain
    };

    try {
      const duplicateResponse = await fetch(
        `${API_URL}/snippets/check-duplicates`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            title: preparedData.title,
            content: preparedData.content,
            url: preparedData.url,
            excludeId: editingId || undefined
          })
        }
      );

      const duplicateResult = await duplicateResponse.json();

      if (!duplicateResponse.ok) {
        throw new Error(
          duplicateResult.error ||
            "Unable to check for duplicate snippets."
        );
      }

      const matches = Array.isArray(duplicateResult.matches)
        ? duplicateResult.matches
        : [];

      if (duplicateResult.hasDuplicates && matches.length > 0) {
        setDuplicateMatches(matches);
        setPendingSnippetData(preparedData);
        setShowDuplicateWarning(true);
        return;
      }

      await saveSnippet(preparedData);
    } catch (err) {
      setActionError(
        err.message ||
          err.response?.data?.error ||
          "Unable to save snippet. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // USER CHOOSES TO SAVE DESPITE DUPLICATES
  const handleSaveAnyway = async () => {
    if (!pendingSnippetData || saving) return;

    setSaving(true);
    setActionError("");

    try {
      await saveSnippet(pendingSnippetData);
    } catch (err) {
      setActionError(
        err.response?.data?.error ||
          err.message ||
          "Unable to save snippet. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // CANCEL DUPLICATE WARNING
  const handleCancelDuplicateSave = () => {
    resetDuplicateDetection();
  };

  // TOGGLE FAVORITE
  const toggleFavorite = async (item) => {
    if (favoriteLoading === item.id) return;

    setFavoriteLoading(item.id);
    setActionError("");

    try {
      await updateSnippet(item.id, {
        ...item,
        favorite: !item.favorite
      });
    } catch (err) {
      setActionError(
        err.response?.data?.error ||
          "Unable to update favorite status."
      );
    } finally {
      setFavoriteLoading(null);
    }
  };

  // DELETE SNIPPET
  const handleDelete = async (id) => {
    if (
      deletingId ||
      !window.confirm("Are you sure you want to delete this snippet?")
    ) {
      return;
    }

    setDeletingId(id);
    setActionError("");

    try {
      await deleteSnippet(id);
    } catch (err) {
      setActionError(
        err.response?.data?.error ||
          "Unable to delete snippet."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // GET THE SNIPPET DATA FROM A DUPLICATE MATCH
  const getMatchedSnippet = (match) => {
    return match.snippet || match;
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">

      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-9">
        <div>
          <p className="text-violet-400 text-sm mb-2">
            YOUR KNOWLEDGE BASE
          </p>

          <h1 className="text-3xl font-bold">
            My Snippets
          </h1>

          <p className="text-gray-400 mt-2">
            Organize every piece of information you collect.
          </p>
        </div>

        <button
          onClick={openAdd}
          disabled={loading}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-3 rounded-xl font-semibold transition"
        >
          <Plus size={18} className="inline mr-2" />
          New Snippet
        </button>
      </div>

      {/* BACKEND ERROR */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-5 flex items-center gap-3">
          <AlertCircle size={19} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* ACTION ERROR */}
      {actionError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-5 flex items-center justify-between gap-3">
          <span className="text-sm">{actionError}</span>

          <button onClick={() => setActionError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* SEARCH AND FILTERS */}
      <div className="bg-[#1B1730] border border-white/10 rounded-2xl p-4 mb-8">
        <div className="flex flex-col md:flex-row gap-4">

          <div className="flex items-center flex-1 bg-[#100D20] rounded-xl px-4">
            <Search className="text-gray-500" size={19} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, content, sources and tags..."
              className="bg-transparent w-full outline-none px-3 py-3 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 bg-[#100D20] border border-white/10 rounded-xl px-3">
            <Filter size={16} className="text-gray-400" />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-transparent py-3 outline-none text-sm text-white"
            >
              <option value="All">All Categories</option>

              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                  className="bg-[#1B1730]"
                >
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* RESULTS INFORMATION */}
      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-400 text-sm">
          {filtered.length} snippets found
        </p>

        <span className="text-xs text-gray-500">
          {snippets.length} total saved
        </span>
      </div>

      {/* LOADING / EMPTY / SNIPPETS */}
      {loading ? (
        <div className="text-center py-20">
          <Loader2
            size={32}
            className="animate-spin text-violet-400 mx-auto mb-4"
          />

          <p className="text-gray-400">
            Loading your research library...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center border border-dashed border-white/20 rounded-2xl p-14">
          <Bookmark
            size={38}
            className="text-violet-400 mx-auto mb-4"
          />

          <h3 className="text-xl font-semibold">
            {snippets.length === 0
              ? "Your library is empty"
              : "No matching snippets"}
          </h3>

          <p className="text-gray-400 mt-2 text-sm">
            {snippets.length === 0
              ? "Save your first discovery to get started."
              : "Try another search or category."}
          </p>

          {snippets.length === 0 && (
            <button
              onClick={openAdd}
              className="bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl mt-5 transition"
            >
              Add your first snippet
            </button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const itemDomain =
              item.domain || extractDomain(item.url);

            return (
              <article
                key={item.id}
                className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 hover:border-violet-500/50 transition flex flex-col"
              >

                <div className="flex justify-between items-start gap-3">
                  <span className="text-xs text-violet-300 bg-violet-500/10 px-3 py-1.5 rounded-full">
                    {item.category}
                  </span>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleFavorite(item)}
                      disabled={favoriteLoading === item.id}
                      title="Toggle favorite"
                      className={
                        item.favorite
                          ? "text-yellow-400"
                          : "text-gray-400 hover:text-yellow-400"
                      }
                    >
                      <Star
                        size={18}
                        fill={
                          item.favorite
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>

                    <button
                      onClick={() => openEdit(item)}
                      title="Edit snippet"
                      className="text-gray-400 hover:text-violet-400 transition"
                    >
                      <Edit3 size={17} />
                    </button>

                    <button
                      onClick={() => handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      title="Delete snippet"
                      className="text-gray-400 hover:text-red-400 transition"
                    >
                      {deletingId === item.id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold mt-5">
                  {item.title}
                </h3>

                {item.pageTitle && (
                  <div className="flex items-center gap-2 text-violet-300 text-xs mt-2">
                    <FileText size={14} />

                    <span className="line-clamp-1">
                      {item.pageTitle}
                    </span>
                  </div>
                )}

                <p className="text-gray-400 text-sm leading-relaxed mt-3 line-clamp-4 flex-1">
                  {item.content}
                </p>

                {item.contextText && (
                  <div className="mt-4 p-3 bg-[#100D20] rounded-xl border border-white/5">
                    <p className="text-xs text-violet-300 mb-1">
                      RESEARCH CONTEXT
                    </p>

                    <p className="text-xs text-gray-400 line-clamp-3">
                      {item.contextText}
                    </p>
                  </div>
                )}

                {(item.tags || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {item.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="text-xs bg-blue-500/10 text-blue-300 px-2 py-1 rounded-lg flex items-center gap-1"
                      >
                        <Tag size={11} />
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="border-t border-white/10 mt-6 pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-gray-500 text-xs">
                    <CalendarDays size={14} />
                    {formatDate(item.createdAt)}
                  </div>

                  {itemDomain && (
                    <div className="flex items-center gap-2 text-emerald-400 text-xs">
                      <Globe size={14} />
                      <span>{itemDomain}</span>
                    </div>
                  )}

                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-violet-400 text-xs hover:text-violet-300"
                    >
                      <Link2 size={14} />

                      <span className="truncate">
                        Original source
                      </span>

                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <p className="text-gray-600 text-xs">
                      No source URL attached
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
          >

            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold">
                  {editingId
                    ? "Edit Snippet"
                    : "Capture a Discovery"}
                </h2>

                <p className="text-gray-400 text-sm mt-1">
                  Paste a URL and let SmartSnip fill in the details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="text-gray-400 hover:text-white"
              >
                <X size={21} />
              </button>
            </div>

            {/* SOURCE URL */}
            <label className="text-sm text-gray-300">
              Source URL
            </label>

            <input
              type="url"
              value={form.url}
              onChange={(e) =>
                handleChange("url", e.target.value)
              }
              placeholder="https://example.com/article"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 outline-none focus:border-violet-500"
            />

            {metadataLoading && (
              <div className="flex items-center gap-2 text-violet-300 text-xs mt-3">
                <Loader2 size={14} className="animate-spin" />
                SmartSnip is extracting webpage information...
              </div>
            )}

            {metadataSuccess && (
              <div className="flex items-center gap-2 text-emerald-400 text-xs mt-3">
                <Sparkles size={14} />
                Webpage information extracted successfully!
              </div>
            )}

            {metadataError && (
              <div className="flex items-start gap-2 text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs mt-3">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{metadataError}</span>
              </div>
            )}

            {domain && (
              <div className="flex items-center gap-2 text-emerald-400 text-xs mt-3 mb-5">
                <Globe size={14} />
                Detected source: {domain}
              </div>
            )}

            {!domain && <div className="mb-5" />}

            {/* TITLE */}
            <label className="text-sm text-gray-300">
              Snippet Title
            </label>

            <input
              required
              maxLength={120}
              value={form.title}
              onChange={(e) =>
                handleChange("title", e.target.value)
              }
              placeholder="Give your snippet a title"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500"
            />

            {/* CONTENT */}
            <label className="text-sm text-gray-300">
              Content
            </label>

            <textarea
              required
              maxLength={10000}
              rows={5}
              value={form.content}
              onChange={(e) =>
                handleChange("content", e.target.value)
              }
              placeholder="Paste your research or important information..."
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500 resize-y"
            />

            {/* ORIGINAL PAGE TITLE */}
            <label className="text-sm text-gray-300">
              Original Webpage Title
            </label>

            <input
              maxLength={300}
              value={form.pageTitle}
              onChange={(e) =>
                handleChange("pageTitle", e.target.value)
              }
              placeholder="Original webpage title"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500"
            />

            {/* METADATA PREVIEW */}
            {metadataDetails && (
              <div className="bg-[#100D20] border border-violet-500/20 rounded-xl p-4 mb-5 space-y-3">
                <p className="text-violet-300 text-xs font-semibold flex items-center gap-2">
                  <Sparkles size={14} />
                  EXTRACTED WEBPAGE DETAILS
                </p>

                {metadataDetails.author && (
                  <div className="flex gap-2 text-xs text-gray-300">
                    <User size={14} className="text-violet-400 shrink-0" />
                    Author: {metadataDetails.author}
                  </div>
                )}

                {metadataDetails.publishedAt && (
                  <div className="flex gap-2 text-xs text-gray-300">
                    <CalendarDays size={14} className="text-violet-400 shrink-0" />
                    Published: {metadataDetails.publishedAt}
                  </div>
                )}

                {metadataDetails.readingTime > 0 && (
                  <div className="flex gap-2 text-xs text-gray-300">
                    <Clock size={14} className="text-violet-400 shrink-0" />
                    Reading time: {metadataDetails.readingTime} min
                  </div>
                )}

                {metadataDetails.image && (
                  <div className="space-y-2">
                    <div className="flex gap-2 text-xs text-gray-300">
                      <ImageIcon size={14} className="text-violet-400" />
                      Preview image
                    </div>

                    <img
                      src={metadataDetails.image}
                      alt="Webpage preview"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-40 object-cover rounded-lg"
                    />
                  </div>
                )}

                {metadataDetails.keywords?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {metadataDetails.keywords.map((keyword, index) => (
                      <span
                        key={`${keyword}-${index}`}
                        className="text-xs bg-violet-500/10 text-violet-300 rounded-lg px-2 py-1"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* RESEARCH CONTEXT */}
            <label className="text-sm text-gray-300">
              Research Context
            </label>

            <textarea
              maxLength={5000}
              rows={3}
              value={form.contextText}
              onChange={(e) =>
                handleChange("contextText", e.target.value)
              }
              placeholder="Why did you save this? Add surrounding context or your own notes..."
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500 resize-y"
            />

            {/* CATEGORY */}
            <label className="text-sm text-gray-300">
              Category
            </label>

            <select
              value={form.category}
              onChange={(e) =>
                handleChange("category", e.target.value)
              }
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none"
            >
              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                  className="bg-[#1B1730]"
                >
                  {category}
                </option>
              ))}
            </select>

            {/* TAGS */}
            <label className="text-sm text-gray-300">
              Research Tags
            </label>

            <input
              value={form.tags}
              onChange={(e) =>
                handleChange("tags", e.target.value)
              }
              placeholder="AI, Machine Learning, Research"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 outline-none focus:border-violet-500"
            />

            <p className="text-xs text-gray-500 mt-2 mb-5">
              Separate multiple tags with commas.
            </p>

            {/* FAVORITE */}
            <label className="flex items-center gap-3 text-sm text-gray-300 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={form.favorite}
                onChange={(e) =>
                  handleChange("favorite", e.target.checked)
                }
                className="accent-violet-500 w-4 h-4"
              />

              <Star size={16} className="text-yellow-400" />

              Mark as favorite
            </label>

            {/* DUPLICATE WARNING */}
            {showDuplicateWarning && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    size={21}
                    className="text-amber-400 shrink-0 mt-0.5"
                  />

                  <div>
                    <h3 className="font-semibold text-amber-300">
                      Possible duplicate snippets found
                    </h3>

                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      SmartSnip found existing snippets that look similar
                      to the one you're trying to save. Review them before
                      continuing.
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {duplicateMatches.map((match, index) => {
                    const matchedSnippet = getMatchedSnippet(match);

                    const similarity = Number(
                      match.similarity ?? match.similarityScore ?? 0
                    );

                    return (
                      <div
                        key={matchedSnippet.id || index}
                        className="bg-[#100D20] border border-white/10 rounded-lg p-3"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-white break-words">
                              {matchedSnippet.title || "Untitled snippet"}
                            </h4>

                            <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                              {matchedSnippet.content ||
                                "No content preview available."}
                            </p>
                          </div>

                          <span className="shrink-0 text-xs font-semibold text-amber-300 bg-amber-500/10 px-2 py-1 rounded-lg">
                            {similarity.toFixed(1)}%
                          </span>
                        </div>

                        <div className="flex flex-wrap justify-between items-center gap-2 mt-3">
                          <span className="text-xs text-gray-500">
                            {matchedSnippet.category || "Other"}
                            {matchedSnippet.createdAt
                              ? ` • ${formatDate(matchedSnippet.createdAt)}`
                              : ""}
                          </span>

                          {matchedSnippet.url && (
                            <a
                              href={matchedSnippet.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
                            >
                              Review source
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-gray-400 mt-3">
                  Similarity is based on title and content comparison.
                  You can still save this snippet if it contains different
                  information.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    type="button"
                    onClick={handleCancelDuplicateSave}
                    disabled={saving}
                    className="border border-white/15 hover:bg-white/5 rounded-xl py-2.5 text-sm font-medium transition disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAnyway}
                    disabled={saving}
                    className="bg-violet-600 hover:bg-violet-500 rounded-xl py-2.5 text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={15} />
                    )}

                    Save Anyway
                  </button>
                </div>
              </div>
            )}

            {actionError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-3 mb-4 text-sm flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {/* SAVE */}
            {!showDuplicateWarning && (
              <button
                type="submit"
                disabled={saving || metadataLoading}
                className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl py-3 font-semibold transition flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Checking for duplicates...
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    {editingId ? "Check & Save Changes" : "Check & Save Snippet"}
                  </>
                )}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
