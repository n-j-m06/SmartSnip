# SmartSnip — Your Personal Research Memory

<p align="center">
  <strong>Capture. Organize. Connect. Remember.</strong>
</p>

SmartSnip is a research-memory platform designed to help users capture valuable information from the web, organize their discoveries, and build a connected knowledge library.

With a web-based workspace and a Chrome browser extension, SmartSnip makes it easier to save research without losing track of important information.

## ✨ Features

- **Research Capture:** Save webpage URLs, titles, content, and personal research notes.
- **Browser Extension:** Capture webpage content and selected text directly from your browser.
- **Smart Organization:** Organize snippets using categories and tags.
- **Duplicate Detection:** Identify potentially similar snippets before saving.
- **Research Graph:** Explore relationships between saved snippets and categories.
- **AI Assistant:** Get assistance with your research.
- **AI-Powered Summarization:** Generate summaries, key points, and takeaways when API access is configured.
- **User Authentication:** Secure account-based access to individual research libraries.
- **Cloud Database:** Store and retrieve research using PostgreSQL.

## 🖥️ Application Modules

| Module | Description |
|---|---|
| Dashboard | Overview of your research library and activity |
| My Snippets | Create, search, edit, categorize, and manage snippets |
| Research Graph | Visualize connections between research topics |
| AI Assistant | AI-assisted research interaction |
| Browser Extension | Capture research directly from webpages |

## 🛠️ Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- Framer Motion
- React Router DOM
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- PostgreSQL
- Neon Database
- JWT Authentication
- bcrypt
- OpenAI API

### Browser Extension
- Chrome Extension Manifest V3
- JavaScript
- Chrome Scripting API
- Chrome Storage API

## 📁 Project Structure

```text
SmartSnip/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── extension/
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
│
└── README.md
```

## ⚙️ Local Setup

### Prerequisites

- Node.js and npm
- Git
- A Neon PostgreSQL database
- An OpenAI API key for AI-powered functionality

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd SmartSnip
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=YOUR_NEON_DATABASE_URL
JWT_SECRET=YOUR_SECRET_KEY
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=gpt-5.4-mini
```

Start the backend:

```bash
npm run dev
```

Use the start script defined in your backend `package.json` if it differs.

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite, normally:

```text
http://localhost:5173
```

### 4. Load the browser extension

1. Open Google Chrome.
2. Visit `chrome://extensions/`.
3. Enable Developer Mode.
4. Select **Load unpacked**.
5. Choose the extracted `extension` folder.
6. Pin SmartSnip to your browser toolbar.
7. Log in using your SmartSnip account.

The extension's API URL must point to the running backend during local development.

## 🔐 Authentication and Data

- Users register and log in with their SmartSnip credentials.
- Passwords are hashed using bcrypt.
- JWT tokens are used to authenticate protected API requests.
- Each user's snippets are associated with their individual account.
- PostgreSQL stores user and research data.

## 🌐 Deployment

The planned deployment architecture is:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |
| Browser Extension | Chrome Web Store |

Deployment and public extension availability are separate from the local development setup.

## 🔮 Future Scope

- Cross-browser extension support.
- Improved research recommendations.
- Advanced knowledge graph exploration.
- More powerful AI-assisted organization.
- Enhanced research export and sharing.
- Mobile-friendly research capture.

## 🤝 Contributing

Contributions, suggestions, and feature requests are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a pull request.

## 📄 License

Add your chosen open-source license here before distributing the project. Until a license is added, the repository's code should not be assumed to be open for unrestricted reuse.

---

<p align="center">
  <strong>SmartSnip — Never lose a valuable discovery.</strong>
</p>