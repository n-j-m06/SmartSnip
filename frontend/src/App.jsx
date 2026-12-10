
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SnippetProvider } from "./context/SnippetContext";
import Extension from "./pages/Extension";
import Sidebar from "./components/Sidebar";
import Assistant from "./pages/Assistant";
import Dashboard from "./pages/Dashboard";
import Snippets from "./pages/Snippets";
import ResearchGraph from "./pages/ResearchGraph";
import Auth from "./pages/Auth";

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#100D20] text-white flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin mx-auto mb-4" />

        <p className="text-gray-400 text-sm">
          Preparing your SmartSnip workspace...
        </p>
      </div>
    </div>
  );
}

function Workspace() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <SnippetProvider key={user.id}>
      <div className="min-h-screen bg-[#100D20] text-white flex">

        {/* SIDEBAR */}
        <Sidebar />

        {/* MAIN CONTENT */}
        <main className="flex-1 min-w-0 overflow-x-hidden">

          {/* USER INFORMATION */}
          <div className="flex justify-end items-center px-6 md:px-10 pt-5">
            <span className="text-sm text-gray-400">
              Signed in as{" "}
              <strong className="text-white">
                {user.name}
              </strong>
            </span>
          </div>

          {/* APPLICATION ROUTES */}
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
            <Route
  path="/extension"
  element={<Extension />}
/>
          </Routes>

        </main>
      </div>
    </SnippetProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Workspace />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
