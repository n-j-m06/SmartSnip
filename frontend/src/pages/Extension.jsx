
import {
  Puzzle,
  Bookmark,
  MousePointerClick,
  RefreshCw,
  ShieldCheck,
  Globe
} from "lucide-react";

const features = [
  {
    icon: MousePointerClick,
    title: "One-click research capture",
    description: "Capture useful webpage content and selected text directly from your browser."
  },
  {
    icon: Bookmark,
    title: "Save everything in one place",
    description: "Organize articles, notes, and discoveries in your SmartSnip workspace."
  },
  {
    icon: RefreshCw,
    title: "Automatic synchronization",
    description: "Your saved snippets sync with your SmartSnip account."
  },
  {
    icon: ShieldCheck,
    title: "Secure account access",
    description: "Log in using the same credentials as your SmartSnip account."
  }
];

export default function Extension() {
  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto">

      <div className="mb-10">
        <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest mb-3">
          SmartSnip Companion
        </p>

        <h1 className="text-3xl md:text-4xl font-bold text-white">
          Browser Extension
        </h1>

        <p className="text-gray-400 mt-3 max-w-2xl">
          Your research companion, wherever you browse.
          Capture valuable information from webpages and
          send it directly to your SmartSnip workspace.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-600/20 via-[#171329] to-blue-600/10 p-8 md:p-12 mb-10">

        <div className="absolute -right-16 -top-16 w-64 h-64 bg-violet-600/10 blur-3xl rounded-full" />

        <div className="relative z-10 max-w-2xl">

          <div className="w-16 h-16 rounded-2xl bg-violet-600 flex items-center justify-center mb-6 shadow-lg shadow-violet-900/40">
            <Puzzle size={32} className="text-white" />
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Research smarter. Browse better.
          </h2>

          <p className="text-gray-300 leading-relaxed mb-8">
            Save articles, extract important content, add
            research notes, and keep everything synchronized
            with your SmartSnip account without leaving your browser.
          </p>

          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300">
            <Globe size={22} />
            <span className="font-medium">Google Chrome</span>
            <span className="text-xs bg-violet-500/20 text-violet-300 px-3 py-1 rounded-full">
              Coming soon
            </span>
          </div>

          <p className="text-gray-500 text-xs mt-4">
            The Chrome Web Store installation link will be available
            after the extension is published.
          </p>

        </div>
      </div>

      <h2 className="text-xl font-bold text-white mb-5">
        What you can do with the extension
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

        {features.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="p-6 rounded-2xl bg-[#171329] border border-white/10 hover:border-violet-500/40 transition"
          >
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 flex items-center justify-center mb-4">
              <Icon size={22} className="text-violet-400" />
            </div>

            <h3 className="text-white font-semibold mb-2">
              {title}
            </h3>

            <p className="text-sm text-gray-400 leading-relaxed">
              {description}
            </p>
          </div>
        ))}

      </div>

      <div className="mt-10 p-6 rounded-2xl border border-white/10 bg-white/[0.03]">
        <h3 className="text-white font-semibold mb-2">
          Getting started
        </h3>

        <ol className="text-sm text-gray-400 space-y-3 list-decimal pl-5">
          <li>Install SmartSnip from the Chrome Web Store once it is published.</li>
          <li>Pin the extension to your browser toolbar.</li>
          <li>Log in using your existing SmartSnip credentials.</li>
          <li>Visit any webpage and start capturing research.</li>
        </ol>
      </div>

    </div>
  );
}
