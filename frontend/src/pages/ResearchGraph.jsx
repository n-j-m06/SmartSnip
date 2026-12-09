
import { useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useSnippets } from "../context/SnippetContext";
import { Network, X, ExternalLink, Search } from "lucide-react";

function CategoryNode({ data }) {
  return (
    <div className="bg-violet-700 border border-violet-300/40 text-white px-5 py-4 rounded-2xl shadow-xl min-w-[170px] text-center">
      <Handle type="source" position={Position.Right} />
      <div className="text-xs text-violet-200 mb-1">RESEARCH TOPIC</div>
      <div className="font-bold">{data.label}</div>
      <div className="text-xs text-violet-200 mt-1">
        {data.count} snippets
      </div>
    </div>
  );
}

function SnippetNode({ data }) {
  return (
    <div className="bg-[#27203F] border border-blue-400/40 text-white rounded-xl p-4 w-[190px] shadow-lg">
      <Handle type="target" position={Position.Left} />
      <div className="text-xs text-blue-300 mb-2">SAVED DISCOVERY</div>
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
  snippet: SnippetNode,
};

export default function ResearchGraph() {
  const { snippets } = useSnippets();
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");

  const graph = useMemo(() => {
    const filtered = snippets.filter((s) =>
      `${s.title} ${s.content} ${s.category}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    const groups = {};

    filtered.forEach((snippet) => {
      const category = snippet.category || "Other";
      if (!groups[category]) groups[category] = [];
      groups[category].push(snippet);
    });

    const nodes = [];
    const edges = [];

    const categoryNames = Object.keys(groups);

    categoryNames.forEach((category, index) => {
      const group = groups[category];
      const x = 80 + index * 390;
      const y = 80;

      nodes.push({
        id: `category-${category}`,
        type: "category",
        position: { x, y },
        data: { label: category, count: group.length },
      });

      group.forEach((snippet, snippetIndex) => {
        const snippetId = `snippet-${snippet.id}`;

        nodes.push({
          id: snippetId,
          type: "snippet",
          position: {
            x: x + 20,
            y: 210 + snippetIndex * 155,
          },
          data: {
            label: snippet.title,
            category,
          },
        });

        edges.push({
          id: `edge-${category}-${snippet.id}`,
          source: `category-${category}`,
          target: snippetId,
          animated: true,
          style: { stroke: "#8B5CF6", strokeWidth: 2 },
        });
      });
    });

    return { nodes, edges };
  }, [snippets, search]);

  const handleNodeClick = (_, node) => {
    if (node.type === "snippet") {
      const id = node.id.replace("snippet-", "");
      setSelected(snippets.find((s) => s.id === id) || null);
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto">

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
            Explore how your saved discoveries are organized.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#1B1730] border border-white/10 rounded-xl px-4">
          <Search size={17} className="text-gray-500"/>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your knowledge..."
            className="bg-transparent py-3 outline-none text-sm w-52"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">Total snippets</p>
          <h2 className="text-2xl font-bold mt-2">{graph.nodes.filter(n => n.type === "snippet").length}</h2>
        </div>

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">Research topics</p>
          <h2 className="text-2xl font-bold mt-2">{graph.nodes.filter(n => n.type === "category").length}</h2>
        </div>

        <div className="bg-[#1B1730] rounded-xl p-4 border border-white/10">
          <p className="text-gray-400 text-xs">Connections</p>
          <h2 className="text-2xl font-bold mt-2">{graph.edges.length}</h2>
        </div>
      </div>

      <div className="h-[650px] rounded-2xl overflow-hidden border border-white/10 bg-[#141126] relative">
        {graph.nodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <Network size={48} className="text-violet-400 mb-5"/>
            <h2 className="text-xl font-bold">Your knowledge graph is waiting</h2>
            <p className="text-gray-400 mt-2 max-w-md">
              Add some snippets to see your research topics and their connections.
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
            <Background color="#39324E" gap={22}/>
            <Controls />
            <MiniMap
              nodeColor={(node) =>
                node.type === "category" ? "#8B5CF6" : "#3B82F6"
              }
              maskColor="rgba(16,13,32,0.7)"
            />
          </ReactFlow>
        )}
      </div>

      {selected && (
        <div className="mt-5 bg-[#1B1730] border border-violet-400/30 rounded-2xl p-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-violet-400 mb-2">
                SELECTED DISCOVERY
              </p>
              <h2 className="text-xl font-bold">{selected.title}</h2>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="text-gray-400 hover:text-white"
            >
              <X size={20}/>
            </button>
          </div>

          <p className="text-gray-400 text-sm mt-4">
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
                className="text-sm text-violet-400"
              >
                Visit original source <ExternalLink className="inline" size={14}/>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
