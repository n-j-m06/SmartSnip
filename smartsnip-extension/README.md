# SmartSnip — Chrome Browser Extension

The SmartSnip Chrome Extension brings research capture directly into the browser.

It allows users to collect useful webpage information, extract selected text, add research notes, and save discoveries directly to their SmartSnip account.

## ✨ Features

- **Automatic Webpage Detection:** Detect the active webpage and retrieve its title and domain.
- **Content Extraction:** Extract relevant webpage text for research capture.
- **Selected Text Capture:** Capture highlighted webpage content.
- **Research Notes:** Add personal context and notes before saving.
- **Category Selection:** Organize captured research using categories.
- **AI Suggestions:** Request automatic category and tag suggestions when AI services are available.
- **Duplicate Detection:** Check for similar snippets before saving.
- **Account Authentication:** Log in using SmartSnip credentials.
- **Cloud Synchronization:** Save research to the shared SmartSnip backend.

## 🛠️ Technology Stack

- JavaScript
- Chrome Extension Manifest V3
- Chrome Tabs API
- Chrome Scripting API
- Chrome Storage API
- HTML5
- CSS3
- REST API
- JWT Authentication

## 📁 Folder Structure

```text
extension/
│
├── manifest.json
├── popup.html
├── popup.css
├── popup.js
└── README.md
```

## 🚀 Local Installation

The extension can be tested locally in Google Chrome.

### Step 1 — Extract the project

Make sure the extension files are available in a folder named `extension`.

### Step 2 — Open Chrome Extensions

Visit:

```text
chrome://extensions/
```

### Step 3 — Enable Developer Mode

Enable the Developer Mode toggle in the top-right corner.

### Step 4 — Load the Extension

1. Click **Load unpacked**.
2. Select the SmartSnip `extension` directory.
3. Chrome will load the extension.

### Step 5 — Pin SmartSnip

Open the Chrome Extensions menu and pin SmartSnip to the browser toolbar.

### Step 6 — Log In

Open the extension popup and sign in using your existing SmartSnip username and password.

## 📖 How to Use

1. Visit a webpage containing useful research.
2. Open the SmartSnip extension.
3. Allow the extension to detect and extract the webpage content.
4. Review the suggested title and extracted text.
5. Add research notes or edit the content.
6. Choose a category and add tags.
7. Check for possible duplicates.
8. Save the snippet.

Your saved research is associated with your SmartSnip account and can be accessed through the web application.

## 🔌 Backend Configuration

During local development, the extension connects to:

```js
const API_URL = "http://localhost:5000/api";
```

For production, this must be replaced with the deployed SmartSnip backend URL:

```js
const API_URL = "https://YOUR_BACKEND_URL/api";
```

The extension manifest must also contain the appropriate backend host permissions.

## 🔐 Permissions

The extension uses browser permissions to support its functionality.

| Permission | Purpose |
|---|---|
| `activeTab` | Access the active webpage after user interaction |
| `scripting` | Extract webpage content |
| `tabs` | Identify the active tab |
| `storage` | Persist the extension's authentication session |

Host permissions are configured for communication with the SmartSnip backend.

## 🔄 Synchronization

The extension communicates with the SmartSnip backend through authenticated API requests.

- Authentication uses JWT tokens.
- User credentials are verified by the backend.
- Snippets are stored in Neon PostgreSQL.
- Each user accesses their own research collection.
- Saved snippets are available in the SmartSnip web workspace.

## 🌐 Distribution

The current development installation method is Chrome's **Load unpacked** feature.

The planned public distribution method is the Chrome Web Store.

Once the extension is packaged, submitted, reviewed, and published, users will be able to install it directly from its public store listing.

---

**SmartSnip Extension — Capture research without interrupting your workflow.**