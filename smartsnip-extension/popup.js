
const API_URL = "http://localhost:5000/api";

const elements = {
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

// --------------------------------------------------
// UI HELPERS
// --------------------------------------------------

function showMessage(message, type = "info") {
  elements.message.textContent = message;
  elements.message.className = `message ${type}`;
}

function hideMessage() {
  elements.message.textContent = "";
  elements.message.className = "message hidden";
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
    const response = await fetch(
      `${API_URL}/intelligence/suggest`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title,
          content,
          url: currentTab?.url || ""
        })
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "Could not generate suggestions."
      );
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
    console.error("Suggestion error:", error);

    showMessage(
      error.message || "Could not connect to SmartSnip.",
      "error"
    );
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
  const response = await fetch(
    `${API_URL}/snippets/check-duplicates`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.error || "Could not check for duplicate snippets."
    );
  }

  return data;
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
    showMessage(
      "Your research note is too long.",
      "error"
    );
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
        showDuplicateWarning(duplicateData.matches);
        pendingSave = true;
        return;
      }
    }

    const response = await fetch(
      `${API_URL}/snippets`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Failed to save your snippet."
      );
    }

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

elements.saveAnyway.addEventListener(
  "click",
  () => {
    if (pendingSave) {
      hideDuplicateWarning();
      saveSnippet(true);
    }
  }
);

elements.cancelSave.addEventListener(
  "click",
  () => {
    pendingSave = false;
    hideDuplicateWarning();
  }
);

// --------------------------------------------------
// INITIALIZE
// --------------------------------------------------

loadCurrentPage();
