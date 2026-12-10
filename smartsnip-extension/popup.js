const API_URL = "https://smartsnip-backend-q93i.onrender.com/api";
const TOKEN_KEY = "smartsnip_token";
const USER_KEY = "smartsnip_user";

const elements = {
  loginView: document.getElementById("loginView"),
  captureView: document.getElementById("captureView"),
  loginForm: document.getElementById("loginForm"),
  loginName: document.getElementById("loginName"),
  loginPassword: document.getElementById("loginPassword"),
  loginButton: document.getElementById("loginButton"),
  loginMessage: document.getElementById("loginMessage"),
  accountName: document.getElementById("accountName"),
  logoutButton: document.getElementById("logoutButton"),

  pageTitle: document.getElementById("pageTitle"),
  pageDomain: document.getElementById("pageDomain"),
  title: document.getElementById("snippetTitle"),
  content: document.getElementById("snippetContent"),
  note: document.getElementById("researchNote"),
  category: document.getElementById("category"),
  tags: document.getElementById("tags"),
  confidence: document.getElementById("confidence"),
  characterCount: document.getElementById("characterCount"),
  message: document.getElementById("message"),
  suggestButton: document.getElementById("suggestButton"),
  saveButton: document.getElementById("saveButton"),
  duplicatePanel: document.getElementById("duplicatePanel"),
  duplicateDescription: document.getElementById("duplicateDescription"),
  duplicateMatches: document.getElementById("duplicateMatches"),
  cancelSave: document.getElementById("cancelSave"),
  saveAnyway: document.getElementById("saveAnyway")
};

let currentTab = null;
let pendingSave = false;
let isSaving = false;
let authToken = null;

// --------------------------------------------------
// MESSAGE HELPERS
// --------------------------------------------------

function showMessage(message, type = "info") {
  elements.message.textContent = message;
  elements.message.className = `message ${type}`;
}

function hideMessage() {
  elements.message.textContent = "";
  elements.message.className = "message hidden";
}

function showLoginMessage(message, type = "error") {
  elements.loginMessage.textContent = message;
  elements.loginMessage.className = `message ${type}`;
}

function hideLoginMessage() {
  elements.loginMessage.textContent = "";
  elements.loginMessage.className = "message hidden";
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function updateCharacterCount() {
  elements.characterCount.textContent =
    `${elements.content.value.length} characters`;
}

function setLoading(button, loading, loadingText, normalText) {
  button.disabled = loading;
  button.textContent = loading ? loadingText : normalText;
}

// --------------------------------------------------
// AUTHENTICATED API REQUEST
// --------------------------------------------------

async function apiRequest(endpoint, options = {}) {
  if (!authToken) {
    throw new Error("Please sign in to SmartSnip.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      Authorization: `Bearer ${authToken}`
    }
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    await logout();
    throw new Error("Your session expired. Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.error || "SmartSnip request failed.");
  }

  return data;
}

// --------------------------------------------------
// LOGIN
// --------------------------------------------------

async function handleLogin(event) {
  event.preventDefault();

  const name = elements.loginName.value.trim();
  const password = elements.loginPassword.value;

  if (!name || !password) {
    showLoginMessage("Enter your name and password.");
    return;
  }

  setLoading(
    elements.loginButton,
    true,
    "Signing in...",
    "Sign In to SmartSnip"
  );

  hideLoginMessage();

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, password })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.token || !data.user) {
      throw new Error(data.error || "Login failed.");
    }

    authToken = data.token;

    await chrome.storage.session.set({
      [TOKEN_KEY]: data.token,
      [USER_KEY]: data.user
    });

    elements.loginPassword.value = "";

    await showCaptureView(data.user);

  } catch (error) {
    console.error("SmartSnip login error:", error);

    showLoginMessage(
      error.message || "Could not connect to SmartSnip."
    );

  } finally {
    setLoading(
      elements.loginButton,
      false,
      "Signing in...",
      "Sign In to SmartSnip"
    );
  }
}

// --------------------------------------------------
// LOGOUT
// --------------------------------------------------

async function logout() {
  authToken = null;

  await chrome.storage.session.remove([
    TOKEN_KEY,
    USER_KEY
  ]);

  elements.captureView.classList.add("hidden");
  elements.loginView.classList.remove("hidden");

  elements.loginPassword.value = "";

  hideLoginMessage();
}

// --------------------------------------------------
// RESTORE SESSION
// --------------------------------------------------

async function initializeAuthentication() {
  elements.loginView.classList.add("hidden");
  elements.captureView.classList.add("hidden");

  try {
    const stored = await chrome.storage.session.get([
      TOKEN_KEY,
      USER_KEY
    ]);

    if (!stored[TOKEN_KEY]) {
      elements.loginView.classList.remove("hidden");
      return;
    }

    authToken = stored[TOKEN_KEY];

    const response = await apiRequest("/auth/me", {
      method: "GET"
    });

    await chrome.storage.session.set({
      [USER_KEY]: response.user
    });

    await showCaptureView(response.user);

  } catch (error) {
    console.error("Session verification error:", error);

    authToken = null;

    await chrome.storage.session.remove([
      TOKEN_KEY,
      USER_KEY
    ]);

    elements.loginView.classList.remove("hidden");

    showLoginMessage(
      "Please sign in again to connect your SmartSnip account."
    );
  }
}

// --------------------------------------------------
// SHOW CAPTURE VIEW
// --------------------------------------------------

async function showCaptureView(user) {
  elements.loginView.classList.add("hidden");
  elements.captureView.classList.remove("hidden");

  elements.accountName.textContent = user.name;

  await loadCurrentPage();
}

// --------------------------------------------------
// GET CURRENT WEBPAGE
// --------------------------------------------------

async function loadCurrentPage() {
  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    currentTab = tabs[0];

    if (!currentTab || !currentTab.id) {
      throw new Error("Could not identify the active browser tab.");
    }

    const url = currentTab.url || "";

    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      throw new Error(
        "SmartSnip cannot capture browser internal pages. Open a normal website."
      );
    }

    elements.pageTitle.textContent =
      currentTab.title || "Untitled webpage";

    elements.pageDomain.textContent = getDomain(url);

    const results = await chrome.scripting.executeScript({
      target: { tabId: currentTab.id },
      func: () => {
        const clean = text =>
          String(text || "")
            .replace(/\s+/g, " ")
            .trim();

        const selectedText = clean(window.getSelection()?.toString());

        const contentRoot =
          document.querySelector("article") ||
          document.querySelector("main") ||
          document.querySelector('[role="main"]') ||
          document.body;

        const pageText = clean(contentRoot?.innerText);

        return {
          title: document.title || "",
          selectedText: selectedText.slice(0, 5000),
          pageText: pageText.slice(0, 5000)
        };
      }
    });

    const extracted = results?.[0]?.result;

    if (!extracted) {
      throw new Error("Could not extract webpage content.");
    }

    const initialContent =
      extracted.selectedText || extracted.pageText || "";

    elements.title.value =
      extracted.title || currentTab.title || "";

    elements.content.value = initialContent;

    updateCharacterCount();

    if (!initialContent) {
      showMessage(
        "No readable content found. You can enter your snippet manually.",
        "info"
      );
      return;
    }

    await suggestIntelligence();

  } catch (error) {
    console.error("Page capture error:", error);

    showMessage(
      error.message || "Could not capture this webpage.",
      "error"
    );
  }
}

// --------------------------------------------------
// AUTOMATIC CATEGORY AND TAG SUGGESTIONS
// --------------------------------------------------

async function suggestIntelligence() {
  const title = elements.title.value.trim();
  const content = elements.content.value.trim();

  if (!title || !content) {
    showMessage(
      "Enter a title and content before requesting suggestions.",
      "error"
    );
    return;
  }

  setLoading(
    elements.suggestButton,
    true,
    "Analysing...",
    "✦ Suggest"
  );

  try {
    const data = await apiRequest("/intelligence/suggest", {
      method: "POST",
      body: JSON.stringify({
        title,
        content,
        url: currentTab?.url || ""
      })
    });

    if (!data.success || !data.suggestions) {
      throw new Error("Suggestions unavailable.");
    }

    const suggestions = data.suggestions;

    const categoryExists = [...elements.category.options]
      .some(option => option.value === suggestions.category);

    if (categoryExists) {
      elements.category.value = suggestions.category;
    }

    elements.tags.value = (suggestions.tags || []).join(", ");

    elements.confidence.textContent =
      suggestions.confidence > 0
        ? `Category match score: ${suggestions.confidence}%`
        : "No strong category match. Please choose manually.";

    hideMessage();

  } catch (error) {
    // AI suggestions are optional. Fail silently.
    console.warn("AI suggestions unavailable:", error.message);

    elements.category.value =
      elements.category.value || "Other";

    elements.confidence.textContent =
      "Choose a category manually.";

    hideMessage();

  } finally {
    setLoading(
      elements.suggestButton,
      false,
      "Analysing...",
      "✦ Suggest"
    );
  }
}

// --------------------------------------------------
// BUILD SNIPPET PAYLOAD
// --------------------------------------------------

function buildSnippetPayload() {
  const title = elements.title.value.trim();
  const content = elements.content.value.trim();

  const tags = elements.tags.value
    .split(",")
    .map(tag => tag.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map(tag => tag.slice(0, 50));

  const url = currentTab?.url || "";
  const domain = getDomain(url);

  return {
    title,
    content,
    url,
    category: elements.category.value,
    tags,
    favorite: false,
    pageTitle: currentTab?.title || title,
    domain,
    contextText: elements.note.value.trim()
  };
}

// --------------------------------------------------
// DUPLICATE CHECK
// --------------------------------------------------

async function checkDuplicates(payload) {
  return apiRequest("/snippets/check-duplicates", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

function showDuplicateWarning(matches) {
  elements.duplicateMatches.innerHTML = "";

  elements.duplicateDescription.textContent =
    `${matches.length} similar snippet(s) already exist in your research library.`;

  matches.forEach(match => {
    const item = document.createElement("div");
    item.className = "duplicate-match";

    const title = document.createElement("strong");
    title.textContent = match.title || "Untitled snippet";

    const details = document.createElement("span");
    details.textContent =
      `${match.similarity}% similarity` +
      (match.domain ? ` • ${match.domain}` : "");

    item.appendChild(title);
    item.appendChild(details);

    elements.duplicateMatches.appendChild(item);
  });

  elements.duplicatePanel.classList.remove("hidden");
  elements.saveButton.classList.add("hidden");
}

function hideDuplicateWarning() {
  elements.duplicatePanel.classList.add("hidden");
  elements.saveButton.classList.remove("hidden");
}

// --------------------------------------------------
// SAVE SNIPPET
// --------------------------------------------------

async function saveSnippet(skipDuplicateCheck = false) {
  if (isSaving) return;

  const payload = buildSnippetPayload();

  if (!payload.title || !payload.content) {
    showMessage(
      "A title and extracted content are required.",
      "error"
    );
    return;
  }

  if (payload.content.length > 5000) {
    showMessage(
      "Please keep the extracted content within 5,000 characters.",
      "error"
    );
    return;
  }

  if (payload.contextText.length > 5000) {
    showMessage("Your research note is too long.", "error");
    return;
  }

  isSaving = true;
  elements.saveButton.disabled = true;
  elements.saveButton.textContent = "Saving...";

  hideMessage();

  try {
    if (!skipDuplicateCheck) {
      const duplicateData = await checkDuplicates(payload);

      if (duplicateData.hasDuplicates) {
        showDuplicateWarning(duplicateData.matches || []);
        pendingSave = true;
        return;
      }
    }

    await apiRequest("/snippets", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    pendingSave = false;
    hideDuplicateWarning();

    elements.saveButton.textContent = "✓ Saved successfully";
    elements.saveButton.classList.add("saved");

    showMessage(
      "Your research snippet has been saved to SmartSnip!",
      "success"
    );

  } catch (error) {
    console.error("Save error:", error);

    showMessage(
      error.message || "Could not save the snippet.",
      "error"
    );

  } finally {
    isSaving = false;

    if (!elements.saveButton.classList.contains("saved")) {
      elements.saveButton.disabled = false;
      elements.saveButton.textContent = "✦ Save to SmartSnip";
    }
  }
}

// --------------------------------------------------
// EVENT LISTENERS
// --------------------------------------------------

elements.loginForm.addEventListener("submit", handleLogin);

elements.logoutButton.addEventListener("click", logout);

elements.content.addEventListener(
  "input",
  updateCharacterCount
);

elements.suggestButton.addEventListener(
  "click",
  suggestIntelligence
);

elements.saveButton.addEventListener(
  "click",
  () => saveSnippet(false)
);

elements.saveAnyway.addEventListener("click", () => {
  if (pendingSave) {
    hideDuplicateWarning();
    saveSnippet(true);
  }
});

elements.cancelSave.addEventListener("click", () => {
  pendingSave = false;
  hideDuplicateWarning();
});

// --------------------------------------------------
// INITIALIZE
// --------------------------------------------------

initializeAuthentication();