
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
} from "lucide-react";

const emptyForm = {
  title: "",
  content: "",
  url: "",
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

  // Search and category filtering
  const filtered = useMemo(() => {
    return snippets.filter((item) => {
      const matchesSearch = [
        item.title,
        item.content,
        item.category,
        item.url,
        ...(item.tags || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        filter === "All" || item.category === filter;

      return matchesSearch && matchesCategory;
    });
  }, [snippets, search, filter]);

  // Open add modal
  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setActionError("");
    setShowModal(true);
  };

  // Open edit modal
  const openEdit = (snippet) => {
    setEditingId(snippet.id);

    setForm({
      title: snippet.title,
      content: snippet.content,
      url: snippet.url || "",
      category: snippet.category || "Other",
      tags: (snippet.tags || []).join(", "),
      favorite: Boolean(snippet.favorite),
    });

    setActionError("");
    setShowModal(true);
  };

  // Add or update snippet
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setActionError("");

    const preparedData = {
      ...form,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await updateSnippet(editingId, preparedData);
      } else {
        await addSnippet(preparedData);
      }

      setShowModal(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      setActionError(
        err.response?.data?.error ||
          err.message ||
          "Could not save your snippet. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle favorite
  const toggleFavorite = async (item) => {
    setFavoriteLoading(item.id);

    try {
      await updateSnippet(item.id, {
        favorite: !item.favorite,
      });
    } catch (err) {
      alert(
        err.response?.data?.error ||
          "Could not update favorite status."
      );
    } finally {
      setFavoriteLoading(null);
    }
  };

  // Delete snippet
  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this snippet?"
      )
    ) {
      return;
    }

    setDeletingId(id);

    try {
      await deleteSnippet(id);
    } catch (err) {
      alert(
        err.response?.data?.error ||
          "Failed to delete snippet."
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

      {/* Backend Error */}

      {error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-6">
          <AlertCircle size={20} />
          <p className="text-sm">{error}</p>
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

      {/* Results Information */}

      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-400 text-sm">
          {filtered.length} snippets found
        </p>

        <span className="text-xs text-gray-500">
          {snippets.length} total saved
        </span>
      </div>

      {/* Loading State */}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Loader2
            size={38}
            className="text-violet-400 animate-spin mb-4"
          />
          <p className="text-gray-300 font-medium">
            Loading your research library...
          </p>
          <p className="text-gray-500 text-sm mt-2">
            Fetching your snippets from SmartSnip server.
          </p>
        </div>
      ) : filtered.length === 0 ? (

        /* Empty State */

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
          {filtered.map((item) => (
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

                  {/* Favorite */}

                  <button
                    onClick={() => toggleFavorite(item)}
                    disabled={favoriteLoading === item.id}
                    title="Toggle favorite"
                    className={
                      item.favorite
                        ? "text-yellow-400 disabled:opacity-50"
                        : "text-gray-400 hover:text-yellow-400 disabled:opacity-50"
                    }
                  >
                    {favoriteLoading === item.id ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Star
                        size={18}
                        fill={
                          item.favorite
                            ? "currentColor"
                            : "none"
                        }
                      />
                    )}
                  </button>

                  {/* Edit */}

                  <button
                    onClick={() => openEdit(item)}
                    title="Edit snippet"
                    className="text-gray-400 hover:text-violet-400 transition"
                  >
                    <Edit3 size={17} />
                  </button>

                  {/* Delete */}

                  <button
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    title="Delete snippet"
                    className="text-gray-400 hover:text-red-400 transition disabled:opacity-50"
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

              {/* Content */}

              <p className="text-gray-400 text-sm leading-relaxed mt-3 line-clamp-4 flex-1">
                {item.content}
              </p>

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

                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : "Date unavailable"}
                </div>

                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-violet-400 text-xs hover:text-violet-300"
                  >
                    <Globe size={14} />

                    <span className="truncate">
                      {item.url}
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
          ))}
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
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="text-gray-400 hover:text-white disabled:opacity-50"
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
                setForm({
                  ...form,
                  title: e.target.value,
                })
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
                setForm({
                  ...form,
                  content: e.target.value,
                })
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
                setForm({
                  ...form,
                  url: e.target.value,
                })
              }
              placeholder="https://example.com/article"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 mb-5 outline-none focus:border-violet-500"
            />

            {/* Category */}

            <label className="text-sm text-gray-300">
              Category
            </label>

            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value,
                })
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
                setForm({
                  ...form,
                  tags: e.target.value,
                })
              }
              placeholder="AI, Machine Learning, Research"
              className="w-full bg-[#100D20] border border-white/10 rounded-xl p-3 mt-2 outline-none focus:border-violet-500"
            />

            <p className="text-xs text-gray-500 mt-2 mb-5">
              Separate multiple tags with commas.
            </p>

            {/* Favorite option */}

            <label className="flex items-center gap-3 text-sm text-gray-300 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={form.favorite}
                onChange={(e) =>
                  setForm({
                    ...form,
                    favorite: e.target.checked,
                  })
                }
                className="accent-violet-500 w-4 h-4"
              />

              <Star size={16} className="text-yellow-400" />

              Mark as favorite
            </label>

            {/* Action Error */}

            {actionError && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4">
                <AlertCircle size={17} />
                {actionError}
              </div>
            )}

            {/* Submit */}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-xl py-3 font-semibold transition flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Saving...
                </>
              ) : editingId ? (
                "Save Changes"
              ) : (
                "Save Snippet"
              )}
            </button>

          </form>
        </div>
      )}

    </div>
  );
}
