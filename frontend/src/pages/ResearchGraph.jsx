
import { useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import { useSnippets } from "../context/SnippetContext";

import {
  Network,
  X,
  ExternalLink,
  Search,
  GitBranch,
  Layers,
  Sparkles
} from "lucide-react";

// ------------------------------------------
// TEXT SIMILARITY UTILITIES
// ------------------------------------------

const stopWords = new Set([
  "the", "is", "are", "was", "were", "a", "an",
  "and", "or", "but", "in", "on", "at", "to",
  "for", "of", "with", "by", "from", "as",
  "this", "that", "these", "those", "it",
  "its", "be", "been", "being", "have",
  "has", "had", "do", "does", "did",
  "will", "would", "can", "could", "should",
  "we", "you", "they", "he", "she", "them",
  "their", "our", "your", "i", "me", "my",
  "about", "into", "than", "then", "also",
  "not", "no", "if", "so", "such", "using",
  "use", "used", "which", "what", "when",
  "where", "who", "how", "why"
]);

function tokenize(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(
        (word) =>
          word.length > 2 &&
          !stopWords.has(word)
      )
  );
}

function calculateJaccard(textA, textB) {
  const wordsA = tokenize(textA);
  const wordsB = tokenize(textB);

  if (wordsA.size === 0 || wordsB.size === 0) {
    return 0;
  }

  const intersection = [...wordsA].filter(
    (word) => wordsB.has(word)
  ).length;

  const union = new Set([
    ...wordsA,
    ...wordsB
  ]).size;

  return union === 0 ? 0 : intersection / union;
}

// Compare titles and content separately.
function calculateSimilarity(snippetA, snippetB) {
  const titleSimilarity = calculateJaccard(
    snippetA.title,
    snippetB.title
  );

  const contentSimilarity = calculateJaccard(
    snippetA.content,
    snippetB.content
  );

  const tagSimilarity = calculateJaccard(
    (snippetA.tags || []).join(" "),
    (snippetB.tags || []).join(" ")
  );

  const score =
    titleSimilarity * 0.35 +
    contentSimilarity * 0.50 +
    tagSimilarity * 0.15;

  return Math.round(score * 100);
}

// ------------------------------------------
// CATEGORY NODE
// ------------------------------------------

function CategoryNode({ data }) {
  return (
    <div className="bg-violet-700 border border-violet-300/40 text-white px-5 py-4 rounded-2xl shadow-xl min-w-[170px] text-center">

      <Handle
        type="source"
        position={Position.Right}
      />

      <div className="text-xs text-violet-200 mb-1">
        RESEARCH TOPIC
      </div>

      <div className="font-bold">
        {data.label}
      </div>

      <div className="text-xs text-violet-200 mt-1">
        {data.count} snippets
      </div>
    </div>
  );
}

// ------------------------------------------
// SNIPPET NODE
// ------------------------------------------

function SnippetNode({ data }) {
  return (
    <div className="bg-[#27203F] border border-blue-400/40 text-white rounded-xl p-4 w-[190px] shadow-lg">

      <Handle
        type="target"
        position={Position.Left}
      />

      <Handle
        type="source"
        position={Position.Right}
      />

      <div className="text-xs text-blue-300 mb-2">
        SAVED DISCOVERY
      </div>

      <div className="font-semibold text-sm line-clamp-2">
        {data.label}
      </div>

      <div className="text-xs text-gray-400 mt-2">
        {data.category}
      </div>
    </div>
  );
}

const nodeTypes = {
  category: CategoryNode,
  snippet: SnippetNode
};

// ------------------------------------------
// MAIN RESEARCH GRAPH
// ------------------------------------------

export default function ResearchGraph() {
  const { snippets } = useSnippets();

  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");

  // ----------------------------------------
  // GENERATE GRAPH
  // ----------------------------------------

  const graph = useMemo(() => {
    const filtered = snippets.filter((snippet) => {
      const searchableText = [
        snippet.title,
        snippet.content,
        snippet.category,
        snippet.url,
        snippet.pageTitle,
        snippet.contextText,
        ...(snippet.tags || [])
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(
        search.toLowerCase()
      );
    });

    const groups = {};

    filtered.forEach((snippet) => {
      const category = snippet.category || "Other";

      if (!groups[category]) {
        groups[category] = [];
      }

      groups[category].push(snippet);
    });

    const nodes = [];
    const edges = [];

    const categoryNames = Object.keys(groups);

    // --------------------------------------
    // CATEGORY AND SNIPPET NODES
    // --------------------------------------

    categoryNames.forEach((category, index) => {
      const group = groups[category];

      const x = 80 + index * 390;
      const y = 80;

      nodes.push({
        id: `category-${category}`,
        type: "category",
        position: { x, y },
        data: {
          label: category,
          count: group.length
        }
      });

      group.forEach((snippet, snippetIndex) => {
        const snippetId = `snippet-${snippet.id}`;

        nodes.push({
          id: snippetId,
          type: "snippet",

          position: {
            x: x + 20,
            y: 210 + snippetIndex * 155
          },

          data: {
            label: snippet.title,
            category
          }
        });

        // Category-to-snippet connection
        edges.push({
          id: `category-edge-${category}-${snippet.id}`,

          source: `category-${category}`,
          target: snippetId,

          animated: true,

          style: {
            stroke: "#8B5CF6",
            strokeWidth: 2
          }
        });
      });
    });

    // --------------------------------------
    // CONTENT-BASED SNIPPET CONNECTIONS
    // --------------------------------------

    const possibleConnections = [];

    for (let i = 0; i < filtered.length; i++) {
      for (let j = i + 1; j < filtered.length; j++) {
        const snippetA = filtered[i];
        const snippetB = filtered[j];

        const similarity = calculateSimilarity(
          snippetA,
          snippetB
        );

        // Minimum similarity for a graph connection.
        if (similarity >= 20) {
          possibleConnections.push({
            snippetA,
            snippetB,
            similarity
          });
        }
      }
    }

    // Strongest connections are considered first.
    possibleConnections.sort(
      (a, b) => b.similarity - a.similarity
    );

    // Limit connections per snippet to keep graph readable.
    const connectionCounts = {};

    possibleConnections.forEach((connection) => {
      const { snippetA, snippetB, similarity } = connection;

      const idA = String(snippetA.id);
      const idB = String(snippetB.id);

      const countA = connectionCounts[idA] || 0;
      const countB = connectionCounts[idB] || 0;

      if (countA >= 3 || countB >= 3) {
        return;
      }

      connectionCounts[idA] = countA + 1;
      connectionCounts[idB] = countB + 1;

      edges.push({
        id: `related-${idA}-${idB}`,

        source: `snippet-${snippetA.id}`,
        target: `snippet-${snippetB.id}`,

        label: `${similarity}% similar`,

        type: "default",

        animated: false,

        style: {
          stroke: "#2DD4BF",
          strokeWidth: 2,
          strokeDasharray: "5 5"
        },

        labelStyle: {
          fill: "#5EEAD4",
          fontSize: 11,
          fontWeight: 600
        },

        labelBgStyle: {
          fill: "#141126",
          fillOpacity: 0.9
        }
      });
    });

    const relatedConnections = edges.filter(
      (edge) => edge.id.startsWith("related-")
    );

    return {
      nodes,
      edges,
      relatedConnections
    };
  }, [snippets, search]);

  // ----------------------------------------
  // NODE CLICK HANDLER
  // ----------------------------------------

  const handleNodeClick = (_, node) => {
    if (node.type === "snippet") {
      const id = node.id.replace("snippet-", "");

      setSelected(
        snippets.find(
          (snippet) => String(snippet.id) === id
        ) || null
      );
    } else {
      setSelected(null);
    }
  };

  // ----------------------------------------
  // SELECTED SNIPPET CONNECTIONS
  // ----------------------------------------

  const relatedSnippets = useMemo(() => {
    if (!selected) return [];

    return graph.relatedConnections
      .filter((edge) => {
        const selectedId = `snippet-${selected.id}`;

        return (
          edge.source === selectedId ||
          edge.target === selectedId
        );
      })
      .map((edge) => {
        const otherId =
          edge.source === `snippet-${selected.id}`
            ? edge.target
            : edge.source;

        const snippetId = otherId.replace("snippet-", "");

        const snippet = snippets.find(
          (item) => String(item.id) === snippetId
        );

        return {
          snippet,
          similarity: Number(
            String(edge.label).replace("% similar", "")
          )
        };
      })
      .filter((item) => item.snippet);
  }, [selected, graph.relatedConnections, snippets]);

  const snippetCount = graph.nodes.filter(
    (node) => node.type === "snippet"
  ).length;

  const categoryCount = graph.nodes.filter(
    (node) => node.type === "category"
  ).length;

  // ----------------------------------------
  // UI
  // ----------------------------------------

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto">

      {/* HEADER */}

      <div className="flex flex-wrap justify-between gap-4 items-center mb-7">

        <div>
          <p className="text-violet-400 text-sm mb-2">
            KNOWLEDGE VISUALIZATION
          </p>

          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Network className="text-violet-400" />
            Research Graph
          </h1>

          <p className="text-gray-400 mt-2">
            Discover connections between your saved research.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#1B1730] border border-white/10 rounded-xl px-4">
          <Search size={17} className="text-gray-500" />

          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelected(null);
            }}
            placeholder="Search your knowledge..."
            className="bg-transparent py-3 outline-none text-sm w-52"
          />
        </div>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">
            Total snippets
          </p>

          <h2 className="text-2xl font-bold mt-2">
            {snippetCount}
          </h2>
        </div>

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">
            Research topics
          </p>

          <h2 className="text-2xl font-bold mt-2">
            {categoryCount}
          </h2>
        </div>

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">
            Topic connections
          </p>

          <h2 className="text-2xl font-bold mt-2">
            {graph.relatedConnections.length}
          </h2>
        </div>

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">
            Total graph links
          </p>

          <h2 className="text-2xl font-bold mt-2">
            {graph.edges.length}
          </h2>
        </div>
      </div>

      {/* GRAPH LEGEND */}

      <div className="flex flex-wrap items-center gap-5 mb-5 text-xs text-gray-400">

        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-violet-500" />
          Research category
        </div>

        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-blue-500" />
          Saved snippet
        </div>

        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-teal-400" />
          Content-based connection
        </div>

      </div>

      {/* GRAPH CANVAS */}

      <div className="h-[650px] rounded-2xl overflow-hidden border border-white/10 bg-[#141126] relative">

        {graph.nodes.length === 0 ? (

          <div className="h-full flex flex-col items-center justify-center text-center p-8">

            <Network
              size={48}
              className="text-violet-400 mb-5"
            />

            <h2 className="text-xl font-bold">
              Your knowledge graph is waiting
            </h2>

            <p className="text-gray-400 mt-2 max-w-md">
              Add some snippets to see your research topics
              and their connections.
            </p>

          </div>

        ) : (

          <ReactFlow
            nodes={graph.nodes}
            edges={graph.edges}
            nodeTypes={nodeTypes}
            onNodeClick={handleNodeClick}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.2}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
          >

            <Background
              color="#39324E"
              gap={22}
            />

            <Controls />

            <MiniMap
              nodeColor={(node) =>
                node.type === "category"
                  ? "#8B5CF6"
                  : "#3B82F6"
              }
              maskColor="rgba(16,13,32,0.7)"
            />

          </ReactFlow>
        )}

      </div>

      {/* SELECTED SNIPPET DETAILS */}

      {selected && (

        <div className="mt-5 bg-[#1B1730] border border-violet-400/30 rounded-2xl p-6">

          <div className="flex justify-between items-start">

            <div>
              <p className="text-xs text-violet-400 mb-2">
                SELECTED DISCOVERY
              </p>

              <h2 className="text-xl font-bold">
                {selected.title}
              </h2>
            </div>

            <button
              onClick={() => setSelected(null)}
              className="text-gray-400 hover:text-white"
            >
              <X size={20} />
            </button>

          </div>

          <p className="text-gray-400 text-sm mt-4 whitespace-pre-wrap">
            {selected.content}
          </p>

          <div className="flex flex-wrap justify-between gap-3 mt-5">

            <span className="text-xs text-violet-300">
              {selected.category}
            </span>

            {selected.url && (
              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-violet-400 hover:text-violet-300"
              >
                Visit original source{" "}
                <ExternalLink
                  className="inline"
                  size={14}
                />
              </a>
            )}

          </div>

          {/* RELATED SNIPPETS */}

          <div className="border-t border-white/10 mt-6 pt-5">

            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <GitBranch
                size={17}
                className="text-teal-400"
              />

              Related research
            </h3>

            {relatedSnippets.length === 0 ? (

              <p className="text-sm text-gray-500">
                No strong content-based connections found yet.
                Save more related research to discover connections.
              </p>

            ) : (

              <div className="grid md:grid-cols-2 gap-3">

                {relatedSnippets.map((item) => (

                  <button
                    key={item.snippet.id}
                    onClick={() => setSelected(item.snippet)}
                    className="text-left bg-[#100D20] border border-white/10 hover:border-teal-400/50 rounded-xl p-4 transition"
                  >

                    <div className="flex justify-between gap-3">

                      <span className="text-sm font-semibold">
                        {item.snippet.title}
                      </span>

                      <span className="text-xs text-teal-300 shrink-0">
                        {item.similarity}%
                      </span>

                    </div>

                    <p className="text-xs text-gray-500 mt-2">
                      {item.snippet.category || "Other"}
                    </p>

                  </button>

                ))}

              </div>

            )}

          </div>

        </div>

      )}

      {/* EXPLANATION */}

      <div className="mt-6 bg-[#1B1730] border border-white/10 rounded-2xl p-5">

        <div className="flex items-center gap-2 mb-2">
          <Sparkles
            size={18}
            className="text-violet-400"
          />

          <h3 className="font-semibold">
            How SmartSnip connects your research
          </h3>
        </div>

        <p className="text-sm text-gray-400 leading-relaxed">
          SmartSnip compares the words in your snippet titles,
          content, and tags using Jaccard similarity. It creates
          connections when the similarity score reaches 20% or
          higher. Each snippet can have up to three connections
          to keep the graph readable. These are algorithmic
          text similarities, not AI-generated semantic judgments.
        </p>

      </div>

    </div>
  );
}
