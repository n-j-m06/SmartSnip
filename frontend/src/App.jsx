

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Snippets from "./pages/Snippets";
import { SnippetProvider } from "./context/SnippetContext";
import ResearchGraph from "./pages/ResearchGraph";

function Placeholder({ title, description }) {
  return (
    <div className="p-10">
      <p className="text-violet-400 text-sm mb-2">COMING NEXT</p>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-gray-400 mt-3">{description}</p>
    </div>
  );
}

function Workspace() {
  return (
    <div className="min-h-screen bg-[#100D20] text-white flex">
      <Sidebar />

      <main className="flex-1 min-w-0 overflow-x-hidden">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/snippets" element={<Snippets />} />
          <Route
            path="/graph"
            element={
              <Placeholder
                title="Research Graph"
                description="Your connected knowledge network will appear here."
              />
            }
          />
          <Route
            path="/assistant"
            element={
              <Placeholder
                title="AI Research Assistant"
                description="Your intelligent research assistant is coming soon."
              />
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
          <Route path="/graph" element={<ResearchGraph />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <SnippetProvider>
      <BrowserRouter>
        <Workspace />
      </BrowserRouter>
    </SnippetProvider>
  );
}
