# SmartSnip — Frontend

The SmartSnip frontend is a modern, responsive research-management interface built with React and Vite. It provides users with a centralized workspace to capture, organize, search, and explore their saved research.

## ✨ Features

- **Dashboard:** Displays an overview of saved research and activity.
- **Snippet Management:** Create, edit, delete, search, and categorize research snippets.
- **Research Graph:** Visualize relationships between saved snippets and categories.
- **AI Assistant:** Access AI-assisted research functionality.
- **Browser Extension Page:** Provides information about the SmartSnip browser extension.
- **Authentication:** Login and registration using the SmartSnip backend.
- **Theme Switching:** Violet and Ember visual themes.
- **Responsive Interface:** Tailwind CSS-based layouts for different screen sizes.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | UI development |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling |
| Framer Motion | Animations |
| React Router DOM | Application navigation |
| Axios | Backend API communication |
| Lucide React | Icons |

## 📁 Folder Structure

```text
frontend/
│
├── public/
│   └── smartsnip-icon.svg
│
├── src/
│   ├── components/
│   │   └── Sidebar.jsx
│   │
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── SnippetContext.jsx
│   │   └── ThemeContext.jsx
│   │
│   ├── pages/
│   │   ├── Auth.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Snippets.jsx
│   │   ├── ResearchGraph.jsx
│   │   ├── Assistant.jsx
│   │   └── Extension.jsx
│   │
│   ├── services/
│   │   └── api.js
│   │
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── index.html
├── package.json
└── vite.config.js
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- A running SmartSnip backend

### Installation

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

This variable specifies the backend API base URL.

### Run Development Server

```bash
npm run dev
```

Vite will display the local development URL, normally:

```text
http://localhost:5173
```

### Production Build

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## 🔌 API Integration

The frontend communicates with the Express backend using Axios.

The shared API service handles:

- API base URL configuration.
- Automatic JWT authorization headers.
- Authenticated snippet operations.
- User session verification.
- Research and metadata requests.

Authentication tokens are stored in browser local storage under:

```text
smartsnip_token
```

## 🎨 Themes

SmartSnip currently includes two interface themes:

- **Violet:** A dark interface with violet accents.
- **Ember:** A charcoal interface with orange and amber accents.

Theme preferences are managed through the Theme Context.

## 🔄 Data Synchronization

The Snippet Context manages the shared snippet state across the dashboard, snippets page, and research graph.

It communicates with the backend to fetch, create, update, and delete snippets. The website can periodically refresh the snippet collection to reflect changes made through the browser extension.

## 📦 Deployment

The planned frontend hosting platform is Vercel.

Before deployment, configure:

```env
VITE_API_URL=https://YOUR_BACKEND_URL/api
```

Add this variable in the hosting platform's environment settings and rebuild the application.

---

**SmartSnip Frontend — A unified workspace for your research.**