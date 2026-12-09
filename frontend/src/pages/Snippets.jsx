
import { useMemo, useState } from "react";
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
} from "lucide-react";

const emptyForm = {
  title: "",
  content: "",
  url: "",
  pageTitle: "",
  contextText: "",
  category: "Technology",
  tags: "",
  favorite: false,
};

const categories = [
  "Technology",
  "Artificial Intelligence",
  "Research",
  "Programming",
  "Science",
  "Business",
  "Other",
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
        year: "numeric",
      });
}

export default function Snippets() {
  const {
    snippets,
    loading,
    error,
    addSnippet,
    deleteSnippet,
    updateSnippet,
  } = useSnippets();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [favoriteLoading, setFavoriteLoading] = useState(null);

  const domain = extractDomain(form.url);

  // Search and category filtering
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
        ...(item.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        search.toLowerCase()
      );

      const matchesCategory =
        filter === "All" || item.category === filter;

      return matchesSearch && matchesCategory;
    });
  }, [snippets, search, filter]);

  // Open add modal
  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setActionError("");
    setShowModal(true);
  };

  // Open edit modal
  const openEdit = (snippet) => {
    setEditingId(snippet.id);

    setForm({
      title: snippet.title || "",
      content: snippet.content || "",
      url: snippet.url || "",
      pageTitle: snippet.pageTitle || "",
      contextText: snippet.contextText || "",
      category: snippet.category || "Other",
      tags: (snippet.tags || []).join(", "),
      favorite: Boolean(snippet.favorite),
    });

    setActionError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setActionError("");
  };

  // Handle form changes
  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Add or update snippet
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setActionError("");

    const preparedData = {
      ...form,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      domain,
    };

    try {
      if (editingId) {
        await updateSnippet(editingId, preparedData);
      } else {
        await addSnippet(preparedData);
      }

      setShowModal(false);
      setEditingId(null);
      setForm({ ...emptyForm });
    } catch (err) {
      setActionError(
        err.response?.data?.error ||
          "Unable to save snippet. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle favorite
  const toggleFavorite = async (item) => {
    if (favoriteLoading === item.id) return;

    setFavoriteLoading(item.id);
    setActionError("");

    try {
      await updateSnippet(item.id, {
        ...item,
        favorite: !item.favorite,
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

  // Delete snippet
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

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">

      {/* Header */}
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

      {/* Backend error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-5 flex items-center gap-3">
          <AlertCircle size={19} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Action error */}
      {actionError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-5 flex items-center justify-between gap-3">
          <span className="text-sm">{actionError}</span>

          <button onClick={() => setActionError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Search and Filters */}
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

      {/* Results information */}
      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-400 text-sm">
          {filtered.length} snippets found
        </p>

        <span className="text-xs text-gray-500">
          {snippets.length} total saved
        </span>
      </div>

      {/* Loading state */}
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

        /* Empty state */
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

        /* Snippet Cards */
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const itemDomain =
              item.domain || extractDomain(item.url);

            return (
              <article
                key={item.id}
                className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 hover:border-violet-500/50 transition flex flex-col"
              >

                {/* Card Header */}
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

                {/* Title */}
                <h3 className="text-lg font-bold mt-5">
                  {item.title}
                </h3>

                {/* Page title */}
                {item.pageTitle && (
                  <div className="flex items-center gap-2 text-violet-300 text-xs mt-2">
                    <FileText size={14} />
                    <span className="line-clamp-1">
                      {item.pageTitle}
                    </span>
                  </div>
                )}

                {/* Content */}
                <p className="text-gray-400 text-sm leading-relaxed mt-3 line-clamp-4 flex-1">
                  {item.content}
                </p>

                {/* Context */}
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

                {/* Research Tags */}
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

                {/* Footer */}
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">

          <form
            onSubmit={handleSubmit}
            className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
          >

            {/* Modal Header */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold">
                  {editingId
                    ? "Edit Snippet"
                    : "Capture a Discovery"}
                </h2>

                <p className="text-gray-400 text-sm mt-1">
                  Preserve the information and its source.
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

            {/* Title */}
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

            {/* Content */}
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

            {/* Source URL */}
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

            {/* Automatic Domain */}
            {domain && (
              <div className="flex items-center gap-2 text-emerald-400 text-xs mt-3 mb-5">
                <Globe size={14} />
                Detected source: {domain}
              </div>
            )}

            {!domain && <div className="mb-5" />}

            {/* Page Title */}
            <label className="text-sm text-gray-300">
              Original Webpage Title
            </label>

            <input
              maxLength={300}
              value={form.pageTitle}
              onChange={(e) =>
                handleChange("pageTitle", e.target.value)
              }
              placeholder="Enter the original webpage title"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500"
            />

            {/* Research Context */}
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

            {/* Category */}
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

            {/* Research Tags */}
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

            {/* Favorite */}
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

            {/* Form error */}
            {actionError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-3 mb-4 text-sm">
                {actionError}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl py-3 font-semibold transition flex items-center justify-center gap-2"
            >
              {saving && (
                <Loader2 size={17} className="animate-spin" />
              )}

              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Save Snippet"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
