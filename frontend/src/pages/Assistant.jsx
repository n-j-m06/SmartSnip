
import { useState, useMemo, useRef, useEffect } from "react";
import { useSnippets } from "../context/SnippetContext";

import {
  Sparkles,
  Send,
  Bot,
  User,
  BookOpen,
  Search,
  FileText,
  ExternalLink,
  Loader2,
  Trash2,
  Lightbulb,
  MessageSquare,
  ChevronDown,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

// ------------------------------------------
// TEXT PROCESSING
// ------------------------------------------

const stopWords = new Set([
  "the", "is", "are", "was", "were", "a", "an",
  "and", "or", "but", "in", "on", "at", "to",
  "for", "of", "with", "by", "from", "as",
  "this", "that", "these", "those", "it", "its",
  "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "will", "would", "can",
  "could", "should", "we", "you", "they", "he",
  "she", "them", "their", "our", "your", "i",
  "me", "my", "about", "into", "than", "then",
  "also", "not", "no", "if", "so", "such",
  "using", "use", "used", "which", "what",
  "when", "where", "who", "how", "why",
  "explain", "tell", "give", "show", "please",
  "find", "saved", "save", "research", "my",
  "most", "important", "related", "information",
  "something", "anything", "have", "been",
  "discoveries", "discovery", "summarize",
  "summary", "everything", "all", "topics",
  "topic", "notes"
]);

function normalizeWord(word) {
  if (word.length > 5 && word.endsWith("ies")) {
    return word.slice(0, -3) + "y";
  }

  if (word.length > 4 && word.endsWith("ing")) {
    return word.slice(0, -3);
  }

  if (word.length > 4 && word.endsWith("ed")) {
    return word.slice(0, -2);
  }

  if (word.length > 3 && word.endsWith("s")) {
    return word.slice(0, -1);
  }

  return word;
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (word) =>
        word.length > 2 && !stopWords.has(word)
    )
    .map(normalizeWord);
}

function extractSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 25);
}

// ------------------------------------------
// SUMMARY GENERATION
// ------------------------------------------

function generateExtractiveSummary(
  text,
  query = "",
  maxSentences = 3
) {
  const sentences = extractSentences(text);

  if (sentences.length === 0) {
    return String(text || "").slice(0, 400);
  }

  const queryWords = [...new Set(tokenize(query))];

  const ranked = sentences.map((sentence, index) => {
    const words = tokenize(sentence);
    let score = 0;

    queryWords.forEach((word) => {
      if (words.includes(word)) {
        score += 3;
      }
    });

    score += Math.min(words.length / 20, 1);

    if (index === 0) score += 0.5;

    return { sentence, index, score };
  });

  return ranked
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence)
    .join(" ");
}

// ------------------------------------------
// QUERY INTENT
// ------------------------------------------

function getQueryIntent(query) {
  const text = query.toLowerCase();

  return {
    summarize:
      /summari[sz]e|overview|all my research|everything i saved|saved research/.test(text),

    topics:
      /what topics|which topics|topics have i researched|areas have i researched/.test(text),

    important:
      /important discoveries|most important|key discoveries|best discoveries|favourite|favorite/.test(text),

    category: (() => {
      const match = text.match(
        /(?:about|under|in|on)\s+([a-z0-9 &-]+?)(?:\?|$|\.)/
      );

      if (!match) return "";

      return match[1].trim();
    })()
  };
}

// ------------------------------------------
// RELEVANCE SCORING
// ------------------------------------------

function calculateRelevance(query, snippet) {
  const queryWords = [...new Set(tokenize(query))];

  if (queryWords.length === 0) return 0;

  const titleWords = tokenize(snippet.title);
  const contentWords = tokenize(snippet.content);
  const contextWords = tokenize(snippet.contextText);
  const tagWords = tokenize((snippet.tags || []).join(" "));
  const categoryWords = tokenize(snippet.category);
  const pageWords = tokenize(
    `${snippet.pageTitle || ""} ${snippet.domain || ""}`
  );

  let score = 0;

  queryWords.forEach((word) => {
    if (titleWords.includes(word)) score += 6;
    if (contentWords.includes(word)) score += 3;
    if (contextWords.includes(word)) score += 2;
    if (tagWords.includes(word)) score += 5;
    if (categoryWords.includes(word)) score += 7;
    if (pageWords.includes(word)) score += 2;
  });

  const maximumScore = queryWords.length * 25;

  return Math.min(
    100,
    Math.round((score / maximumScore) * 100)
  );
}

// ------------------------------------------
// RESEARCH RETRIEVAL
// ------------------------------------------

function findRelevantSnippets(query, snippets) {
  const intent = getQueryIntent(query);

  // Summarize the complete research library.
  if (intent.summarize) {
    return [...snippets]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
      )
      .slice(0, 10)
      .map((snippet) => ({
        ...snippet,
        relevance: 100
      }));
  }

  // Find important discoveries.
  if (intent.important) {
    return [...snippets]
      .sort((a, b) => {
        const score = (item) =>
          (item.favorite ? 5 : 0) +
          (item.tags?.length || 0) * 2 +
          Math.min((item.content || "").length / 300, 5) +
          (item.contextText ? 2 : 0);

        return score(b) - score(a);
      })
      .slice(0, 5)
      .map((snippet) => ({
        ...snippet,
        relevance: 100
      }));
  }

  // Category-based search.
  if (intent.category) {
    const category = normalizeWord(
      intent.category.toLowerCase()
    );

    const categoryMatches = snippets.filter((snippet) => {
      const snippetCategory = tokenize(snippet.category);
      const title = tokenize(snippet.title);
      const content = tokenize(snippet.content);
      const tags = tokenize((snippet.tags || []).join(" "));

      return (
        snippetCategory.includes(category) ||
        title.includes(category) ||
        content.includes(category) ||
        tags.includes(category)
      );
    });

    if (categoryMatches.length > 0) {
      return categoryMatches
        .slice(0, 5)
        .map((snippet) => ({
          ...snippet,
          relevance: 100
        }));
    }
  }

  // Normal keyword search.
  return snippets
    .map((snippet) => ({
      ...snippet,
      relevance: calculateRelevance(query, snippet)
    }))
    .filter((snippet) => snippet.relevance >= 3)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 5);
}

// ------------------------------------------
// ANSWER GENERATION
// ------------------------------------------

function generateAnswer(question, results, allSnippets) {
  const intent = getQueryIntent(question);

  if (allSnippets.length === 0) {
    return {
      answer:
        "Your research library is currently empty. Save some snippets first, and I'll help you explore them.",
      sources: []
    };
  }

  if (intent.topics) {
    const counts = {};

    allSnippets.forEach((snippet) => {
      const category = snippet.category || "Other";
      counts[category] = (counts[category] || 0) + 1;
    });

    const topicList = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) =>
        `**${category}** — ${count} saved snippet(s)`
      )
      .join("\n");

    return {
      answer:
        `You've researched ${Object.keys(counts).length} different topic(s):\n\n${topicList}`,
      sources: allSnippets.slice(0, 5)
    };
  }

  if (results.length === 0) {
    return {
      answer:
        "I couldn't find a close match in your saved research. Try using a topic, keyword, category, or a term from one of your saved snippets.",
      sources: []
    };
  }

  const answerParts = results.slice(0, 5).map((snippet) => {
    const sourceText = [
      snippet.content,
      snippet.contextText
    ]
      .filter(Boolean)
      .join(" ");

    const summary = generateExtractiveSummary(
      sourceText,
      question,
      intent.summarize ? 2 : 3
    );

    return {
      title: snippet.title,
      summary
    };
  });

  const answer = answerParts
    .filter((item) => item.summary)
    .map(
      (item) => `**${item.title}**\n${item.summary}`
    )
    .join("\n\n");

  if (!answer) {
    return {
      answer:
        "I found matching snippets, but they don't contain enough readable text to create a summary.",
      sources: results
    };
  }

  const introduction = intent.summarize
    ? `Here's an overview of your saved research, based on ${results.length} snippet(s):\n\n`
    : intent.important
      ? "Here are some of your notable saved discoveries:\n\n"
      : "Here's what I found in your saved research:\n\n";

  return {
    answer: introduction + answer,
    sources: results
  };
}

// ------------------------------------------
// SUGGESTED QUESTIONS
// ------------------------------------------

const defaultQuestions = [
  "Summarize my saved research",
  "What topics have I researched?",
  "Find my most important discoveries",
  "Show my recent research"
];

// ------------------------------------------
// MAIN COMPONENT
// ------------------------------------------

export default function Assistant() {
  const {
    snippets,
    loading: snippetsLoading,
    error: snippetsError,
    fetchSnippets
  } = useSnippets();

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedSources, setExpandedSources] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loading]);

  // ----------------------------------------
  // ASK QUESTION
  // ----------------------------------------

  const askQuestion = (input) => {
    const query = input.trim();

    if (!query || loading || snippetsLoading) return;

    setQuestion("");
    setLoading(true);

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: query
    };

    setMessages((prev) => [...prev, userMessage]);

    // Local research retrieval.
    setTimeout(() => {
      const results = findRelevantSnippets(query, snippets);

      const response = generateAnswer(
        query,
        results,
        snippets
      );

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        createdAt: new Date().toISOString()
      };

      setMessages((prev) => [
        ...prev,
        assistantMessage
      ]);

      setLoading(false);
    }, 250);
  };

  // ----------------------------------------
  // REFRESH RESEARCH
  // ----------------------------------------

  const refreshResearch = async () => {
    try {
      setRefreshing(true);
      await fetchSnippets();
    } catch (error) {
      console.error("Refresh failed:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // ----------------------------------------
  // CLEAR CHAT
  // ----------------------------------------

  const clearChat = () => {
    if (loading) return;

    setMessages([]);
    setExpandedSources({});
  };

  // ----------------------------------------
  // SUGGESTIONS
  // ----------------------------------------

  const suggestions = useMemo(() => {
    if (snippets.length === 0) {
      return defaultQuestions;
    }

    const categories = [
      ...new Set(
        snippets
          .map((snippet) => snippet.category)
          .filter(Boolean)
      )
    ];

    return [
      "Summarize my saved research",
      "Find my most important discoveries",
      "What topics have I researched?",
      ...(categories.length
        ? [`What have I saved about ${categories[0]}?`]
        : [])
    ].slice(0, 4);
  }, [snippets]);

  // ----------------------------------------
  // ANSWER RENDERING
  // ----------------------------------------

  function renderAnswer(content) {
    return String(content || "")
      .split("\n")
      .map((line, index) => {
        const parts = line.split(/(\*\*.*?\*\*)/g);

        return (
          <p
            key={index}
            className="mb-3 last:mb-0"
          >
            {parts.map((part, partIndex) => {
              if (
                part.startsWith("**") &&
                part.endsWith("**")
              ) {
                return (
                  <strong
                    key={partIndex}
                    className="text-white"
                  >
                    {part.slice(2, -2)}
                  </strong>
                );
              }

              return part;
            })}
          </p>
        );
      });
  }

  // ----------------------------------------
  // UI
  // ----------------------------------------

  return (
    <div className="min-h-screen p-5 md:p-8 max-w-7xl mx-auto">

      {/* HEADER */}

      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="text-violet-400 text-sm mb-2">
            YOUR PERSONAL RESEARCH COMPANION
          </p>

          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Sparkles className="text-violet-400" />
            Research Assistant
          </h1>

          <p className="text-gray-400 mt-2">
            Ask questions and explore your saved knowledge.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={refreshResearch}
            disabled={refreshing || snippetsLoading}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-violet-300 disabled:opacity-40 transition"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={clearChat}
            disabled={messages.length === 0 || loading}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-400 disabled:opacity-40 transition"
          >
            <Trash2 size={16} />
            Clear chat
          </button>
        </div>
      </div>

      {/* ERROR */}

      {snippetsError && (
        <div className="mb-5 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-300 flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              Unable to load your research
            </p>
            <p className="text-xs mt-1">
              {snippetsError}
            </p>
          </div>
        </div>
      )}

      {/* STATS */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

        <div className="bg-[#1B1730] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <BookOpen size={15} />
            Saved snippets
          </div>

          <p className="text-2xl font-bold mt-2">
            {snippets.length}
          </p>
        </div>

        <div className="bg-[#1B1730] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <MessageSquare size={15} />
            Questions asked
          </div>

          <p className="text-2xl font-bold mt-2">
            {messages.filter(
              (message) => message.role === "user"
            ).length}
          </p>
        </div>

        <div className="bg-[#1B1730] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <Sparkles size={15} />
            Processing mode
          </div>

          <p className="text-lg font-semibold text-emerald-400 mt-2">
            Local research search
          </p>
        </div>

      </div>

      {/* CHAT CONTAINER */}

      <div className="bg-[#1B1730] border border-white/10 rounded-2xl overflow-hidden">

        {/* CHAT HEADER */}

        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">

          <div className="flex items-center gap-3">

            <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center">
              <Bot
                size={22}
                className="text-violet-400"
              />
            </div>

            <div>
              <h2 className="font-semibold">
                SmartSnip Assistant
              </h2>

              <p className="text-xs text-emerald-400">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2" />
                {snippetsLoading
                  ? "Loading your research..."
                  : "Ready to explore your research"}
              </p>
            </div>

          </div>

          <span className="text-xs text-gray-500">
            Private local search
          </span>

        </div>

        {/* CHAT MESSAGES */}

        <div className="h-[480px] overflow-y-auto p-5 space-y-6">

          {/* INITIAL SCREEN */}

          {messages.length === 0 && (

            <div className="max-w-2xl mx-auto text-center py-10">

              <div className="w-16 h-16 rounded-2xl bg-violet-600/20 flex items-center justify-center mx-auto mb-5">
                <Sparkles
                  size={30}
                  className="text-violet-400"
                />
              </div>

              <h2 className="text-xl font-bold">
                What would you like to explore?
              </h2>

              <p className="text-sm text-gray-400 mt-2">
                Ask questions about your saved research.
                I'll search your snippets and show the sources
                used to construct the response.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mt-8">

                {suggestions.map((suggestion, index) => (

                  <button
                    key={index}
                    onClick={() => askQuestion(suggestion)}
                    disabled={loading || snippetsLoading}
                    className="text-left bg-[#100D20] border border-white/10 hover:border-violet-500/50 rounded-xl p-4 transition text-sm disabled:opacity-50"
                  >

                    <div className="flex items-center gap-2 text-violet-400 mb-2">
                      <Lightbulb size={15} />
                      Suggested question
                    </div>

                    {suggestion}

                  </button>

                ))}

              </div>

            </div>
          )}

          {/* MESSAGE LIST */}

          {messages.map((message) => (

            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >

              {message.role === "assistant" && (

                <div className="w-9 h-9 rounded-xl bg-violet-600/20 flex items-center justify-center shrink-0">
                  <Bot
                    size={19}
                    className="text-violet-400"
                  />
                </div>

              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 ${
                  message.role === "user"
                    ? "bg-violet-600 text-white"
                    : "bg-[#100D20] border border-white/10 text-gray-300"
                }`}
              >

                {message.role === "assistant" ? (
                  <div className="text-sm leading-relaxed">
                    {renderAnswer(message.content)}
                  </div>
                ) : (
                  <p className="text-sm">
                    {message.content}
                  </p>
                )}

                {/* SOURCES */}

                {message.role === "assistant" &&
                  message.sources?.length > 0 && (

                    <div className="border-t border-white/10 mt-5 pt-4">

                      <button
                        onClick={() =>
                          setExpandedSources((prev) => ({
                            ...prev,
                            [message.id]: !prev[message.id]
                          }))
                        }
                        className="flex items-center justify-between w-full text-sm text-violet-300"
                      >

                        <span className="flex items-center gap-2">
                          <FileText size={15} />
                          Sources ({message.sources.length})
                        </span>

                        <ChevronDown
                          size={16}
                          className={`transition ${
                            expandedSources[message.id]
                              ? "rotate-180"
                              : ""
                          }`}
                        />

                      </button>

                      {expandedSources[message.id] && (

                        <div className="mt-3 space-y-3">

                          {message.sources.map((source) => (

                            <div
                              key={source.id}
                              className="bg-[#1B1730] border border-white/10 rounded-xl p-3"
                            >

                              <div className="flex justify-between gap-3">

                                <h4 className="text-sm font-semibold text-white">
                                  {source.title}
                                </h4>

                                <span className="text-xs text-teal-300 shrink-0">
                                  {source.relevance}% match
                                </span>

                              </div>

                              <p className="text-xs text-gray-400 mt-2 line-clamp-3">
                                {source.content}
                              </p>

                              {source.url && (

                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-violet-400 mt-3 hover:text-violet-300"
                                >
                                  Open source
                                  <ExternalLink size={12} />
                                </a>

                              )}

                            </div>

                          ))}

                        </div>

                      )}

                    </div>

                  )}

              </div>

              {message.role === "user" && (

                <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                  <User
                    size={18}
                    className="text-blue-400"
                  />
                </div>

              )}

            </div>

          ))}

          {/* LOADING INDICATOR */}

          {loading && (

            <div className="flex items-center gap-3">

              <div className="w-9 h-9 rounded-xl bg-violet-600/20 flex items-center justify-center">
                <Bot
                  size={19}
                  className="text-violet-400"
                />
              </div>

              <div className="bg-[#100D20] border border-white/10 rounded-xl px-4 py-3 flex items-center gap-2 text-sm text-gray-400">
                <Loader2
                  size={16}
                  className="animate-spin text-violet-400"
                />
                Searching your research...
              </div>

            </div>

          )}

          <div ref={chatEndRef} />

        </div>

        {/* QUESTION INPUT */}

        <div className="border-t border-white/10 p-4">

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(question);
            }}
            className="flex items-center gap-3 bg-[#100D20] border border-white/10 rounded-xl p-2 focus-within:border-violet-500/60 transition"
          >

            <Search
              size={19}
              className="text-gray-500 ml-2 shrink-0"
            />

            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask something about your saved research..."
              className="flex-1 bg-transparent outline-none text-sm py-2 min-w-0"
            />

            <button
              type="submit"
              disabled={!question.trim() || loading || snippetsLoading}
              className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed p-3 rounded-lg transition"
            >
              <Send size={17} />
            </button>

          </form>

          <p className="text-center text-xs text-gray-500 mt-3">
            Answers are extracted from your saved snippets.
            Results may be incomplete if your research doesn't contain the answer.
          </p>

        </div>

      </div>

      {/* EMPTY LIBRARY NOTICE */}

      {snippets.length === 0 && !snippetsLoading && (

        <div className="mt-5 bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">

          <Lightbulb
            size={19}
            className="text-amber-400 shrink-0"
          />

          <div>
            <p className="text-sm font-semibold text-amber-300">
              Your research library is empty
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Save some snippets first. The assistant uses
              your saved research to answer questions.
            </p>
          </div>

        </div>

      )}

    </div>
  );
}
