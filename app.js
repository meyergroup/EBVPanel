/* ------------------------------
   GALLERY ADMIN - VANILLA JS
------------------------------ */

// Set this to your deployed Express backend URL.
// Example: const API_BASE = "https://your-backend.com";
const API_BASE = "https://extensionsbyvserver-production.up.railway.app".replace(/\/$/, "");

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const elements = {
  loginScreen: document.getElementById("loginScreen"),
  dashboard: document.getElementById("dashboard"),
  loginForm: document.getElementById("loginForm"),
  apiKey: document.getElementById("apiKey"),
  connectButton: document.getElementById("connectButton"),
  loginError: document.getElementById("loginError"),
  galleryForm: document.getElementById("galleryForm"),
  galleryTitle: document.getElementById("galleryTitle"),
  imageInput: document.getElementById("imageInput"),
  addImageButton: document.getElementById("addImageButton"),
  imagePreviewGrid: document.getElementById("imagePreviewGrid"),
  imageCount: document.getElementById("imageCount"),
  formError: document.getElementById("formError"),
  publishButton: document.getElementById("publishButton"),
  galleryList: document.getElementById("galleryList"),
  galleryCount: document.getElementById("galleryCount"),
  itemCount: document.getElementById("itemCount"),
  refreshButton: document.getElementById("refreshButton"),
  logoutButton: document.getElementById("logoutButton"),
  globalError: document.getElementById("globalError"),
  globalSuccess: document.getElementById("globalSuccess"),
  loadingOverlay: document.getElementById("loadingOverlay"),
  loadingText: document.getElementById("loadingText")
};

let apiKey = "";
let selectedImages = [];
let galleryItems = [];

// ------------------------------
// UI HELPERS
// ------------------------------

function showMessage(element, message) {
  element.textContent = message;
  element.classList.remove("hidden");
}

function hideMessage(element) {
  element.textContent = "";
  element.classList.add("hidden");
}

function showLoading(message = "Loading...") {
  elements.loadingText.textContent = message;
  elements.loadingOverlay.classList.remove("hidden");
}

function hideLoading() {
  elements.loadingOverlay.classList.add("hidden");
}

function setButtonLoading(button, loading, loadingText, originalText) {
  button.disabled = loading;
  button.textContent = loading ? loadingText : originalText;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

// ------------------------------
// API REQUEST HELPER
// ------------------------------

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      "x-api-key": apiKey
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

// ------------------------------
// LOGIN / API KEY CHECK
// ------------------------------


elements.loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  hideMessage(elements.loginError);

  const enteredKey = elements.apiKey.value.trim();

  if (!enteredKey) {
    showMessage(elements.loginError, "Please enter your API key.");
    return;
  }

  if (!API_BASE || API_BASE.includes("your-backend-url")) {
    showMessage(elements.loginError, "Set your backend URL in app.js before connecting.");
    return;
  }

  elements.connectButton.disabled = true;
  elements.connectButton.textContent = "Connecting...";

  try {
    const response = await fetch(`${API_BASE}/api/getGalleryItems`, {
      headers: { "x-api-key": enteredKey }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Unable to authenticate.");
    }

    if (!Array.isArray(data)) {
      throw new Error("The gallery API returned an unexpected response.");
    }

    apiKey = enteredKey;
    galleryItems = data;
    elements.loginScreen.classList.add("hidden");
    elements.dashboard.classList.remove("hidden");
    renderGallery();
  } catch (error) {
    showMessage(elements.loginError, error.message || "Unable to connect to the API.");
  } finally {
    elements.connectButton.disabled = false;
    elements.connectButton.textContent = "Access Dashboard";
  }
});

// ------------------------------
// FETCH GALLERY
// ------------------------------

async function fetchGallery() {
  hideMessage(elements.globalError);

  try {
    const data = await apiRequest("/api/getGalleryItems");

    if (!Array.isArray(data)) {
      throw new Error("The gallery API returned an unexpected response.");
    }

    galleryItems = data;
    renderGallery();
  } catch (error) {
    showMessage(elements.globalError, error.message || "Failed to load gallery.");
  }
}

elements.refreshButton.addEventListener("click", async () => {
  elements.refreshButton.disabled = true;
  elements.refreshButton.innerHTML = '<span class="refresh-symbol">↻</span> Loading...';
  await fetchGallery();
  elements.refreshButton.disabled = false;
  elements.refreshButton.innerHTML = '<span class="refresh-symbol">↻</span> Refresh';
});

// ------------------------------
// IMAGE SELECTION / PREVIEWS
// ------------------------------

elements.addImageButton.addEventListener("click", () => {
  elements.imageInput.click();
});

elements.imageInput.addEventListener("change", event => {
  hideMessage(elements.formError);

  const files = Array.from(event.target.files || []);
  const remainingSlots = MAX_IMAGES - selectedImages.length;

  if (files.length > remainingSlots) {
    showMessage(elements.formError, `You can only add ${remainingSlots} more image(s). Maximum is 6.`);
    event.target.value = "";
    return;
  }

  const invalidFile = files.find(file =>
    !file.type.startsWith("image/") || file.size > MAX_FILE_SIZE
  );

  if (invalidFile) {
    showMessage(elements.formError, "Please select image files smaller than 10 MB each.");
    event.target.value = "";
    return;
  }

  selectedImages = selectedImages.concat(files);
  event.target.value = "";
  renderImagePreviews();
});

function renderImagePreviews() {
  elements.imageCount.textContent = `${selectedImages.length}/${MAX_IMAGES}`;
  elements.imagePreviewGrid.innerHTML = "";

  selectedImages.forEach((file, index) => {
    const tile = document.createElement("div");
    tile.className = "preview-tile";

    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = `Selected image ${index + 1}`;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-image";
    removeButton.setAttribute("aria-label", `Remove image ${index + 1}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      selectedImages.splice(index, 1);
      renderImagePreviews();
    });

    const number = document.createElement("span");
    number.className = "preview-number";
    number.textContent = String(index + 1);

    tile.append(image, removeButton, number);
    elements.imagePreviewGrid.appendChild(tile);
  });

  if (selectedImages.length < MAX_IMAGES) {
    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "add-image-tile";
    addButton.innerHTML = '<span class="upload-icon" aria-hidden="true">⇧</span><span>Add Image</span>';
    addButton.addEventListener("click", () => elements.imageInput.click());
    elements.imagePreviewGrid.appendChild(addButton);
  }
}

// ------------------------------
// CREATE / PUBLISH GALLERY ITEM
// ------------------------------

elements.galleryForm.addEventListener("submit", async event => {
  event.preventDefault();
  hideMessage(elements.formError);
  hideMessage(elements.globalError);
  hideMessage(elements.globalSuccess);

  const title = elements.galleryTitle.value.trim();

  if (!title) {
    showMessage(elements.formError, "Please enter a gallery title.");
    return;
  }

  if (selectedImages.length === 0) {
    showMessage(elements.formError, "Please upload at least one image.");
    return;
  }

  const formData = new FormData();
  formData.append("title", title);
  selectedImages.forEach(file => formData.append("images", file));

  setButtonLoading(
    elements.publishButton,
    true,
    "Publishing...",
    "＋ Publish Gallery Item"
  );

  try {
    await apiRequest("/api/createGalleryItem", {
      method: "POST",
      body: formData
    });

    elements.galleryForm.reset();
    selectedImages = [];
    renderImagePreviews();

    showMessage(elements.globalSuccess, "Gallery item published successfully!");
    await fetchGallery();
  } catch (error) {
    showMessage(elements.formError, error.message || "Failed to publish gallery item.");
  } finally {
    setButtonLoading(
      elements.publishButton,
      false,
      "Publishing...",
      "＋ Publish Gallery Item"
    );
  }
});

// ------------------------------
// DELETE GALLERY ITEM
// ------------------------------

async function deleteGalleryItem(item) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${item.title}"? This action cannot be undone.`
  );

  if (!confirmed) return;

  hideMessage(elements.globalError);
  hideMessage(elements.globalSuccess);

  const button = elements.galleryList.querySelector(
    `[data-delete-id="${CSS.escape(item.id)}"]`
  );

  if (button) {
    button.disabled = true;
    button.textContent = "…";
  }

  try {
    await apiRequest(`/api/deleteGalleryItem/${encodeURIComponent(item.id)}`, {
      method: "DELETE"
    });

    galleryItems = galleryItems.filter(entry => entry.id !== item.id);
    renderGallery();
    showMessage(elements.globalSuccess, "Gallery item deleted successfully!");
  } catch (error) {
    showMessage(elements.globalError, error.message || "Failed to delete gallery item.");
    if (button) {
      button.disabled = false;
      button.textContent = "×";
    }
  }
}

// ------------------------------
// RENDER GALLERY LIST
// ------------------------------

function renderGallery() {
  const total = galleryItems.length;
  elements.galleryCount.textContent = `${total} gallery item${total === 1 ? "" : "s"} published`;
  elements.itemCount.textContent = `${total} item${total === 1 ? "" : "s"}`;

  if (!total) {
    elements.galleryList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">▧</div>
        <h3>No gallery items yet</h3>
        <p>Add your first gallery item using the form.</p>
      </div>
    `;
    return;
  }

  elements.galleryList.innerHTML = "";

  galleryItems.forEach(item => {
    const card = document.createElement("article");
    card.className = "gallery-item";

    const header = document.createElement("div");
    header.className = "gallery-item-header";

    const info = document.createElement("div");
    info.className = "gallery-item-info";

    const title = document.createElement("h3");
    title.textContent = item.title || "Untitled gallery item";

    const meta = document.createElement("p");
    const imageTotal = Array.isArray(item.images) ? item.images.length : 0;
    meta.className = "gallery-item-meta";
    meta.textContent = `${imageTotal} image${imageTotal === 1 ? "" : "s"}`;

    info.append(title, meta);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.deleteId = item.id;
    deleteButton.setAttribute("aria-label", `Delete ${item.title || "gallery item"}`);
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteGalleryItem(item));

    header.append(info, deleteButton);
    card.appendChild(header);

    const thumbnails = document.createElement("div");
    thumbnails.className = "gallery-thumbnails";

    (Array.isArray(item.images) ? item.images : []).forEach((url, index) => {
      const image = document.createElement("img");
      image.src = url;
      image.alt = `${item.title || "Gallery item"} image ${index + 1}`;
      image.loading = "lazy";
      image.onerror = () => { image.style.visibility = "hidden"; };
      thumbnails.appendChild(image);
    });

    card.appendChild(thumbnails);
    elements.galleryList.appendChild(card);
  });
}

// ------------------------------
// LOGOUT
// ------------------------------

elements.logoutButton.addEventListener("click", () => {
  apiKey = "";
  galleryItems = [];
  selectedImages = [];
  elements.apiKey.value = "";
  elements.galleryTitle.value = "";
  renderImagePreviews();
  hideMessage(elements.globalError);
  hideMessage(elements.globalSuccess);
  hideMessage(elements.loginError);
  elements.dashboard.classList.add("hidden");
  elements.loginScreen.classList.remove("hidden");
});

// Initial empty preview state
renderImagePreviews();
