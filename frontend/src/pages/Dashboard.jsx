
import { useMemo } from "react";
import { useSnippets } from "../context/SnippetContext";

import {
  Bookmark,
  Globe,
  FolderOpen,
  Clock,
  ArrowUpRight,
  Plus,
  Sparkles,
  Star,
  ExternalLink,
  FileText,
  Tag,
  Loader2,
  AlertCircle,
  Link2,
  Radio
} from "lucide-react";

import { Link } from "react-router-dom";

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

export default function Dashboard() {
  const { snippets, loading, error } = useSnippets();

  const categories = useMemo(
    () => new Set(snippets.map((s) => s.category).filter(Boolean)),
    [snippets]
  );

  const recent = snippets.slice(0, 4);

  const favoriteCount = snippets.filter(
    (snippet) => snippet.favorite
  ).length;

  const sourceCount = new Set(
    snippets
      .map((snippet) => snippet.domain || extractDomain(snippet.url))
      .filter(Boolean)
  ).size;

  const sourceStats = useMemo(() => {
    const counts = {};

    snippets.forEach((snippet) => {
      const domain =
        snippet.domain || extractDomain(snippet.url);

      if (domain) {
        counts[domain] = (counts[domain] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [snippets]);

  const stats = [
    {
      title: "Total Snippets",
      value: snippets.length,
      icon: Bookmark,
      color: "text-violet-400",
      bg: "bg-violet-500/15"
    },
    {
      title: "Unique Sources",
      value: sourceCount,
      icon: Globe,
      color: "text-blue-400",
      bg: "bg-blue-500/15"
    },
    {
      title: "Categories",
      value: categories.size,
      icon: FolderOpen,
      color: "text-emerald-400",
      bg: "bg-emerald-500/15"
    },
    {
      title: "Favorites",
      value: favoriteCount,
      icon: Star,
      color: "text-yellow-400",
      bg: "bg-yellow-500/15"
    }
  ];

  const announcements = [
    "WELCOME ABOARD SMARTSNIP",
    "Every great discovery begins with curiosity.",
    "Capture ideas. Connect insights. Build knowledge.",
    "Your next big idea starts here.",
    "Save what inspires you. Remember what matters."
  ];

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">

      {/* ROLLING ANNOUNCEMENT HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-10">

        <div className="flex-1 min-w-0">

          <div className="flex items-center gap-2 mb-3">
            <Radio size={15} className="text-orange-400" />

            <span className="text-orange-400 text-xs font-semibold tracking-[0.25em] uppercase">
              Your Knowledge Space
            </span>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-orange-500/20 bg-[#1D1918] py-5 md:py-6">

            {/* LEFT AND RIGHT FADE */}
            <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#1D1918] to-transparent z-10 pointer-events-none" />

            <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#1D1918] to-transparent z-10 pointer-events-none" />

            {/* ANNOUNCEMENT */}
            <div className="flex items-center whitespace-nowrap animate-smart-marquee hover:[animation-play-state:paused]">

              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="flex items-center shrink-0"
                  aria-hidden={copy === 1}
                >
                  {announcements.map((message, index) => (
                    <div
                      key={`${copy}-${index}`}
                      className="flex items-center shrink-0"
                    >
                      <span
                        className={`mx-5 md:mx-8 text-lg md:text-2xl font-bold tracking-wide ${
                          index === 0
                            ? "text-orange-400"
                            : "text-orange-100"
                        }`}
                      >
                        {message}
                      </span>

                      <span className="text-orange-500 text-xl">
                        ✦
                      </span>
                    </div>
                  ))}
                </div>
              ))}

            </div>
          </div>

          <p className="text-gray-500 text-xs mt-2">
            A little inspiration for your next discovery.
          </p>

        </div>

        <Link
          to="/snippets"
          className="bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl text-sm font-semibold transition shrink-0"
        >
          <Plus size={17} className="inline mr-2" />
          Add Snippet
        </Link>

      </div>

      {/* MARQUEE ANIMATION */}
      <style>{`
        @keyframes smartSnipMarquee {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(-50%);
          }
        }

        .animate-smart-marquee {
          width: max-content;
          animation: smartSnipMarquee 38s linear infinite;
          will-change: transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-smart-marquee {
            animation: none;
          }
        }
      `}</style>

      {/* BACKEND ERROR */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 mb-6 flex items-center gap-3">
          <AlertCircle size={19} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* STATISTICS */}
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

                <ArrowUpRight size={18} className="text-gray-600" />
              </div>

              <h2 className="text-3xl font-bold mt-5">
                {loading ? "--" : stat.value}
              </h2>

              <p className="text-gray-400 text-sm mt-1">
                {stat.title}
              </p>
            </div>
          );
        })}
      </div>

      {/* RESEARCH COMPANION */}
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

        <Link
          to="/snippets"
          className="inline-flex items-center gap-2 mt-5 text-violet-300 text-sm hover:text-white"
        >
          Explore your research
          <ArrowUpRight size={15} />
        </Link>
      </div>

      {/* LOADING AND DASHBOARD CONTENT */}
      {loading ? (
        <div className="py-16 text-center">
          <Loader2
            size={30}
            className="animate-spin text-violet-400 mx-auto mb-3"
          />

          <p className="text-gray-400 text-sm">
            Loading your research dashboard...
          </p>
        </div>
      ) : (
        <>

          {/* MAIN DASHBOARD SECTIONS */}
          <div className="grid lg:grid-cols-3 gap-6 mb-10">

            {/* RECENTLY CAPTURED */}
            <div className="lg:col-span-2">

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
                  View all
                  <ArrowUpRight size={15} className="inline ml-1" />
                </Link>
              </div>

              {recent.length === 0 ? (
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
                    className="inline-block mt-5 bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl text-sm"
                  >
                    Create your first snippet
                  </Link>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5">
                  {recent.map((snippet) => {
                    const domain =
                      snippet.domain || extractDomain(snippet.url);

                    return (
                      <div
                        key={snippet.id}
                        className="bg-[#1B1730] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
                      >
                        <div className="flex justify-between items-center gap-2">

                          <span className="text-xs text-violet-300 bg-violet-500/10 px-3 py-1 rounded-full">
                            {snippet.category}
                          </span>

                          {snippet.favorite && (
                            <Star
                              size={16}
                              className="text-yellow-400"
                              fill="currentColor"
                            />
                          )}
                        </div>

                        <h3 className="font-semibold text-lg mt-4">
                          {snippet.title}
                        </h3>

                        {snippet.pageTitle && (
                          <p className="text-violet-300 text-xs mt-2 flex items-center gap-2">
                            <FileText size={13} />
                            <span className="line-clamp-1">
                              {snippet.pageTitle}
                            </span>
                          </p>
                        )}

                        <p className="text-gray-400 text-sm mt-3 line-clamp-3">
                          {snippet.content}
                        </p>

                        {snippet.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {snippet.tags.slice(0, 3).map((tag, index) => (
                              <span
                                key={`${tag}-${index}`}
                                className="text-xs bg-blue-500/10 text-blue-300 px-2 py-1 rounded-lg flex items-center gap-1"
                              >
                                <Tag size={10} />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="border-t border-white/10 mt-5 pt-4 space-y-3">

                          <p className="text-gray-500 text-xs flex items-center gap-2">
                            <Clock size={13} />
                            {formatDate(snippet.createdAt)}
                          </p>

                          {domain && (
                            <p className="text-emerald-400 text-xs flex items-center gap-2">
                              <Globe size={13} />
                              {domain}
                            </p>
                          )}

                          {snippet.url && (
                            <a
                              href={snippet.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-violet-400 text-xs hover:text-violet-300 flex items-center gap-2"
                            >
                              <Link2 size={13} />
                              Original source
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* TOP SOURCES */}
            <div>

              <div className="mb-5">
                <h2 className="text-xl font-bold">
                  Top Sources
                </h2>

                <p className="text-gray-500 text-sm mt-1">
                  Your most referenced domains
                </p>
              </div>

              <div className="bg-[#1B1730] border border-white/10 rounded-2xl p-5">

                {sourceStats.length === 0 ? (
                  <div className="text-center py-8">
                    <Globe
                      size={30}
                      className="text-gray-500 mx-auto mb-3"
                    />

                    <p className="text-gray-400 text-sm">
                      No sources recorded yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {sourceStats.map((source) => {
                      const percentage =
                        (source.count / snippets.length) * 100;

                      return (
                        <div key={source.domain}>

                          <div className="flex justify-between items-center gap-2 mb-2">
                            <span className="text-sm text-gray-200 truncate">
                              {source.domain}
                            </span>

                            <span className="text-xs text-violet-300">
                              {source.count}
                            </span>
                          </div>

                          <div className="w-full h-2 rounded-full bg-[#100D20] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                              style={{
                                width: `${percentage}%`
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* FAVORITES SUMMARY */}
              <div className="bg-[#1B1730] border border-white/10 rounded-2xl p-5 mt-5">

                <div className="flex items-center gap-3">

                  <div className="p-3 bg-yellow-500/10 rounded-xl">
                    <Star
                      className="text-yellow-400"
                      size={21}
                      fill="currentColor"
                    />
                  </div>

                  <div>
                    <h3 className="font-semibold">
                      Favorite Research
                    </h3>

                    <p className="text-gray-400 text-xs mt-1">
                      {favoriteCount} saved favorites
                    </p>
                  </div>
                </div>

                <Link
                  to="/snippets"
                  className="block text-violet-400 text-sm mt-4 hover:text-violet-300"
                >
                  Explore saved snippets
                  <ArrowUpRight size={14} className="inline ml-1" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
