
import { NavLink } from "react-router-dom";
import {
  Brain,
  LayoutDashboard,
  Bookmark,
  Network,
  Sparkles,
  Sun,
  Flame,
  LogOut,
  Puzzle
} from "lucide-react";

import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

const links = [
  { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { name: "My Snippets", path: "/snippets", icon: Bookmark },
  { name: "Research Graph", path: "/graph", icon: Network },
  { name: "AI Assistant", path: "/assistant", icon: Sparkles },
  { name: "Browser Extension", path: "/extension", icon: Puzzle },
];

export default function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();

  const isEmber = theme === "ember";

  return (
    <aside className="w-64 min-h-screen bg-[#171329] border-r border-white/10 flex flex-col p-5 shrink-0">

      {/* LOGO */}
      <div className="flex items-center gap-3 px-2 py-4 mb-10">
        <div className="bg-violet-600 p-2 rounded-xl">
          <Brain size={23} />
        </div>

        <span className="text-xl font-bold">
          Smart<span className="text-violet-400">Snip.</span>
        </span>
      </div>

      {/* WORKSPACE */}
      <p className="text-xs uppercase tracking-widest text-gray-500 mb-4 px-3">
        Workspace
      </p>

      <nav className="space-y-2">
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                isActive
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-900/30"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon size={19} />
            <span className="text-sm font-medium">{name}</span>
          </NavLink>
        ))}
      </nav>

      {/* BOTTOM SECTION */}
      <div className="mt-auto space-y-3">

        {/* RESEARCH CARD */}
        <div className="rounded-2xl bg-gradient-to-br from-violet-600/30 to-blue-600/20 border border-violet-400/20 p-4">
          <Sparkles className="text-violet-300 mb-3" size={21} />

          <p className="font-semibold text-sm">
            Research smarter.
          </p>

          <p className="text-xs text-gray-400 mt-1">
            Keep every discovery connected.
          </p>
        </div>

        {/* LOGOUT BUTTON */}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/15 rounded-xl w-full transition"
        >
          <LogOut size={19} />
          <span className="text-sm font-medium">
            Log out
          </span>
        </button>

        {/* THEME TOGGLE */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl w-full transition"
        >
          {isEmber ? (
            <Sun size={19} />
          ) : (
            <Flame size={19} />
          )}

          <span className="text-sm font-medium">
            {isEmber ? "Switch to Violet" : "Switch to Ember"}
          </span>
        </button>

      </div>
    </aside>
  );
}
