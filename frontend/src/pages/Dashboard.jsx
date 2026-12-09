
import { useSnippets } from "../context/SnippetContext";

import {
  Bookmark,
  Globe,
  FolderOpen,
  Clock,
  ArrowUpRight,
  Plus,
  Sparkles,
  Loader2,
  AlertCircle,
  Star,
} from "lucide-react";

import { Link } from "react-router-dom";

export default function Dashboard() {
  const { snippets, loading, error } = useSnippets();

  // Calculate dashboard statistics
  const categories = new Set(
    snippets.map((s) => s.category).filter(Boolean)
  );

  const recent = snippets.slice(0, 4);

  const favoriteCount = snippets.filter(
    (s) => s.favorite
  ).length;

  const stats = [
    {
      title: "Total Snippets",
      value: snippets.length,
      icon: Bookmark,
      color: "text-violet-400",
      bg: "bg-violet-500/15",
    },
    {
      title: "Sources Saved",
      value: new Set(
        snippets.map((s) => s.url).filter(Boolean)
      ).size,
      icon: Globe,
      color: "text-blue-400",
      bg: "bg-blue-500/15",
    },
    {
      title: "Categories",
      value: categories.size,
      icon: FolderOpen,
      color: "text-emerald-400",
      bg: "bg-emerald-500/15",
    },
    {
      title: "Recent Snippets",
      value: recent.length,
      icon: Clock,
      color: "text-orange-400",
      bg: "bg-orange-500/15",
    },
  ];

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">

      {/* Header */}

      <div className="flex flex-wrap justify-between items-center gap-4 mb-10">

        <div>
          <p className="text-violet-400 text-sm mb-2">
            YOUR KNOWLEDGE SPACE
          </p>

          <h1 className="text-3xl font-bold">
            Welcome to SmartSnip <span>👋</span>
          </h1>

          <p className="text-gray-400 mt-2">
            Your research, organized in one place.
          </p>
        </div>

        <Link
          to="/snippets"
          className="bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl text-sm font-semibold transition"
        >
          <Plus size={17} className="inline mr-2" />
          Add Snippet
        </Link>

      </div>

      {/* Loading State */}

      {loading && (
        <div className="flex items-center gap-3 bg-violet-500/10 border border-violet-500/20 text-violet-300 rounded-xl p-4 mb-6">

          <Loader2 size={20} className="animate-spin" />

          <div>
            <p className="font-medium text-sm">
              Loading your dashboard...
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Fetching your research data from SmartSnip server.
            </p>
          </div>

        </div>
      )}

      {/* Backend Error */}

      {!loading && error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-6">

          <AlertCircle size={20} />

          <div>
            <p className="font-semibold text-sm">
              Unable to load dashboard data
            </p>

            <p className="text-xs mt-1">
              {error}
            </p>
          </div>

        </div>
      )}

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="bg-[#1B1730] border border-white/10 p-6 rounded-2xl hover:border-violet-500/40 transition"
            >

              <div className="flex justify-between items-center">

                <div className={`p-3 rounded-xl ${stat.bg}`}>
                  <Icon size={21} className={stat.color} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-gray-600"
                />

              </div>

              <h2 className="text-3xl font-bold mt-5">
                {loading ? (
                  <span className="text-gray-500">--</span>
                ) : (
                  stat.value
                )}
              </h2>

              <p className="text-gray-400 text-sm mt-1">
                {stat.title}
              </p>

            </div>
          );
        })}

      </div>

      {/* Research Companion Banner */}

      <div className="bg-gradient-to-r from-violet-700/30 to-blue-700/20 border border-violet-400/20 rounded-2xl p-7 mb-10">

        <div className="flex items-center gap-3 mb-3">

          <Sparkles className="text-violet-300" />

          <span className="font-semibold">
            Your Research Companion
          </span>

        </div>

        <h2 className="text-2xl font-bold">
          Every idea deserves its source.
        </h2>

        <p className="text-gray-300 mt-2 max-w-xl">
          Capture interesting discoveries, preserve their origins,
          and build your personal knowledge library.
        </p>

        <div className="mt-5">
          <Link
            to="/snippets"
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl text-sm font-semibold transition"
          >
            Start Capturing
            <ArrowUpRight size={16} />
          </Link>
        </div>

      </div>

      {/* Favorites Overview */}

      <div className="bg-[#1B1730] border border-white/10 rounded-2xl p-5 mb-10 flex items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <div className="bg-yellow-500/10 p-3 rounded-xl">
            <Star
              size={22}
              className="text-yellow-400"
              fill="currentColor"
            />
          </div>

          <div>
            <h3 className="font-semibold">
              Your Favorite Discoveries
            </h3>

            <p className="text-gray-400 text-sm mt-1">
              Important research you've bookmarked.
            </p>
          </div>

        </div>

        <div className="text-right">
          <h2 className="text-2xl font-bold text-yellow-400">
            {loading ? "--" : favoriteCount}
          </h2>

          <p className="text-gray-500 text-xs">
            Favorites
          </p>
        </div>

      </div>

      {/* Recently Captured Header */}

      <div className="flex justify-between items-center mb-5">

        <div>
          <h2 className="text-xl font-bold">
            Recently Captured
          </h2>

          <p className="text-gray-500 text-sm mt-1">
            Your latest research snippets
          </p>
        </div>

        <Link
          to="/snippets"
          className="text-violet-400 text-sm hover:text-violet-300"
        >
          View all <ArrowUpRight size={15} className="inline" />
        </Link>

      </div>

      {/* Recent Snippets */}

      {loading ? (

        <div className="bg-[#1B1730] border border-white/10 rounded-2xl p-12 text-center">

          <Loader2
            size={32}
            className="mx-auto text-violet-400 animate-spin mb-4"
          />

          <p className="text-gray-400">
            Loading your recent discoveries...
          </p>

        </div>

      ) : recent.length === 0 ? (

        <div className="bg-[#1B1730] border border-dashed border-white/20 rounded-2xl p-12 text-center">

          <Bookmark
            className="mx-auto text-violet-400 mb-4"
            size={35}
          />

          <h3 className="font-semibold text-lg">
            Nothing captured yet
          </h3>

          <p className="text-gray-400 text-sm mt-2">
            Start building your research library today.
          </p>

          <Link
            to="/snippets"
            className="inline-block mt-5 bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl text-sm transition"
          >
            Create your first snippet
          </Link>

        </div>

      ) : (

        <div className="grid md:grid-cols-2 gap-5">

          {recent.map((snippet) => (

            <div
              key={snippet.id}
              className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
            >

              <div className="flex justify-between items-center gap-3">

                <span className="text-xs text-violet-300 bg-violet-500/10 px-3 py-1 rounded-full">
                  {snippet.category}
                </span>

                {snippet.favorite && (
                  <Star
                    size={17}
                    className="text-yellow-400"
                    fill="currentColor"
                  />
                )}

              </div>

              <h3 className="font-semibold text-lg mt-4">
                {snippet.title}
              </h3>

              <p className="text-gray-400 text-sm mt-2 line-clamp-2">
                {snippet.content}
              </p>

              {/* Tags */}

              {(snippet.tags || []).length > 0 && (

                <div className="flex flex-wrap gap-2 mt-3">

                  {snippet.tags.slice(0, 4).map((tag, index) => (

                    <span
                      key={`${tag}-${index}`}
                      className="text-xs bg-blue-500/10 text-blue-300 px-2 py-1 rounded-lg"
                    >
                      #{tag}
                    </span>

                  ))}

                </div>

              )}

              <div className="flex flex-wrap justify-between items-center gap-3 mt-5">

                <p className="text-gray-500 text-xs">
                  {snippet.createdAt
                    ? new Date(snippet.createdAt).toLocaleDateString()
                    : "Date unavailable"}
                </p>

                {snippet.url && (
                  <a
                    href={snippet.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-violet-400 text-xs hover:text-violet-300"
                  >
                    Original Source
                    <Globe size={13} className="inline ml-1" />
                  </a>
                )}

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}
