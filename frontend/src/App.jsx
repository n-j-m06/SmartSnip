
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Assistant from "./pages/Assistant";
import Dashboard from "./pages/Dashboard";
import Snippets from "./pages/Snippets";
import ResearchGraph from "./pages/ResearchGraph";

import { SnippetProvider } from "./context/SnippetContext";
import { ThemeProvider } from "./context/ThemeContext";

function Workspace() {
  return (
    <div className="min-h-screen bg-[#100D20] text-white flex">

      <Sidebar />

      <main className="flex-1 min-w-0 overflow-x-hidden">
        <Routes>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/snippets"
            element={<Snippets />}
          />

          <Route
            path="/graph"
            element={<ResearchGraph />}
          />

          <Route
            path="/assistant"
            element={<Assistant />}
          />

          <Route
            path="*"
            element={<Navigate to="/dashboard" replace />}
          />

        </Routes>
      </main>

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SnippetProvider>
        <BrowserRouter>
          <Workspace />
        </BrowserRouter>
      </SnippetProvider>
    </ThemeProvider>
  );
}
