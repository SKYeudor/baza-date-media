const ADMIN_PASSWORD = "bra$ov4";
const SUPABASE_URL = "https://pkonooojzkngdyrvgvhp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrb25vb29qemtuZ2R5cnZndmhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1MzkxMTUsImV4cCI6MjEwNjExNTExNX0.vHPjzyuPEvmJ24Sx3tH7WRYkNyru559pGt3JgGymBL8";
const STORAGE_BUCKET = "media-covers";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

window.MEDRAF_CATEGORIES = window.MEDRAF_CATEGORIES || {};

let isAdmin = false;
let currentCategory = "filme";
let activeFilters = {};
let currentSortKey = "titlu";
let currentSortOrder = "asc";
let currentDetailsIndex = null;
let currentViewMode = "table";
let database = { filme: [], muzica: [], carti: [] };

/* --- Utilitare generale --- */

function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function safeExternalUrl(url) {
    if (!url) return null;
    const trimmed = String(url).trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function cleanTextOrNull(val) {
    if (val === null || val === undefined) return null;
    const trimmed = String(val).trim();
    return trimmed === "" || trimmed === "-" ? null : trimmed;
}

function cleanYearOrNull(val) {
    const cleaned = cleanTextOrNull(val);
    return cleaned ? cleaned.slice(0, 15) : null;
}

function cleanPositiveIntOrNull(val) {
    const cleaned = cleanTextOrNull(val);
    if (!cleaned) return null;
    const match = cleaned.match(/\d+/);
    if (!match) return null;
    const num = parseInt(match[0], 10);
    return Number.isFinite(num) && num > 0 ? num : null;
}

function normalizeForMatch(str) {
    return String(str || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function matchOption(val, options, fallback) {
    const norm = normalizeForMatch(val);
    if (!norm || norm === "-") return fallback;
    const exact = options.find(opt => normalizeForMatch(opt) === norm);
    if (exact) return exact;
    const partial = options.find(opt => normalizeForMatch(opt).includes(norm) || norm.includes(normalizeForMatch(opt)));
    return partial || fallback;
}

function getUniqueSortedValues(list, field, numericDesc = false) {
    const set = new Set();
    (list || []).forEach(item => {
        const val = cleanTextOrNull(item[field]);
        if (val) set.add(val);
    });
    const arr = Array.from(set);
    if (numericDesc) {
        return arr.sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0) || b.localeCompare(a, "ro"));
    }
    return arr.sort((a, b) => a.localeCompare(b, "ro", { sensitivity: "base" }));
}

function generateNextCode(list, prefix) {
    let maxNum = 0;
    (list || []).forEach(item => {
        if (item.cod && item.cod.startsWith(prefix)) {
            const numPart = parseInt(item.cod.slice(prefix.length), 10);
            if (!isNaN(numPart) && numPart > maxNum) maxNum = numPart;
        }
    });
    return prefix + String(maxNum + 1).padStart(3, "0");
}

function buildSelectOptionsHTML(options, selected = "Toate", includeAll = true) {
    let html = includeAll ? `<option value="Toate">Toate</option>` : "";
    options.forEach(opt => {
        const safe = escapeHtml(opt);
        const sel = opt === selected ? " selected" : "";
        html += `<option value="${safe}"${sel}>${safe}</option>`;
    });
    return html;
}

function getCategoryHandler(cat = currentCategory) {
    return window.MEDRAF_CATEGORIES[cat] || null;
}

/* --- Operații Supabase pe cele 3 tabele dedicate --- */

async function loadDatabase() {
    const [resFilme, resMuzica, resCarti] = await Promise.all([
        sb.from("filme").select("*").order("cod", { ascending: true }),
        sb.from("muzica").select("*").order("cod", { ascending: true }),
        sb.from("carti").select("*").order("cod", { ascending: true })
    ]);

    const firstError = resFilme.error || resMuzica.error || resCarti.error;
    if (firstError) {
        alert("Eroare la încărcarea datelor din Supabase: " + firstError.message);
        return false;
    }

    database = {
        filme: resFilme.data || [],
        muzica: resMuzica.data || [],
        carti: resCarti.data || []
    };
    return true;
}

async function persistItem(categorie, item) {
    const { data, error } = await sb
        .from(categorie)
        .upsert(item, { onConflict: "cod" })
        .select()
        .single();

    if (error) {
        alert("Eroare la salvarea datelor în Supabase:\n" + error.message);
        return { ok: false, error };
    }
    return { ok: true, data: data || item };
}

async function persistBatch(categorie, items) {
    const { data, error } = await sb
        .from(categorie)
        .upsert(items, { onConflict: "cod" })
        .select();

    if (error) {
        alert("Eroare la importul datelor în Supabase:\n" + error.message);
        return { ok: false, error };
    }
    return { ok: true, data: data || items };
}

async function removeItem(categorie, cod) {
    const { error } = await sb
        .from(categorie)
        .delete()
        .eq("cod", cod);

    if (error) {
        alert("Eroare la ștergerea din Supabase:\n" + error.message);
        return { ok: false, error };
    }
    return { ok: true };
}

/* --- Navigare, Filtrare și Sortare --- */

function resetFiltersObject() {
    const handler = getCategoryHandler();
    activeFilters = handler ? handler.defaultFilters() : {};
}

function switchCategory(cat) {
    currentCategory = cat;
    const handler = getCategoryHandler(cat);

    ["filme", "muzica", "carti"].forEach(c => {
        const btn = document.getElementById(`btn-${c}`);
        if (!btn) return;
        btn.className = c === cat
            ? "px-5 py-2 rounded-lg text-sm font-bold uppercase transition whitespace-nowrap bg-blue-600 text-white shadow-md cursor-pointer"
            : "px-5 py-2 rounded-lg text-sm font-bold uppercase transition whitespace-nowrap bg-gray-750 text-gray-400 hover:bg-gray-700 cursor-pointer";
    });

    currentSortKey = handler ? handler.defaultSortKey : "titlu";
    currentSortOrder = "asc";

    resetFiltersObject();
    buildFiltersUI();
    buildTableHeaderUI();
    renderTable();
}

function buildFiltersUI() {
    const container = document.getElementById("filters-container");
    const handler = getCategoryHandler();
    if (!container || !handler) return;
    handler.buildFiltersUI(container, activeFilters);
}

function getSortIndicator(key) {
    if (currentSortKey !== key) return '<span class="text-gray-600 ml-1 text-[10px]">▲▼</span>';
    return currentSortOrder === "asc"
        ? '<span class="text-blue-400 ml-1">▲</span>'
        : '<span class="text-blue-400 ml-1">▼</span>';
}

function buildTableHeaderUI() {
    const headerRow = document.getElementById("table-header-row");
    const handler = getCategoryHandler();
    if (!headerRow || !handler) return;
    handler.buildTableHeaderUI(headerRow, isAdmin);
}

function handleHeaderSort(key) {
    if (currentSortKey === key) {
        currentSortOrder = currentSortOrder === "asc" ? "desc" : "asc";
    } else {
        currentSortKey = key;
        currentSortOrder = "asc";
    }
    buildTableHeaderUI();
    renderTable();
}

function handleSearch(event) {
    event.preventDefault();
    const handler = getCategoryHandler();
    if (handler && handler.readFilters) {
        activeFilters = handler.readFilters();
    }
    renderTable();
}

function resetCriteria() {
    resetFiltersObject();
    buildFiltersUI();
    renderTable();
}

function getInitialViewMode() {
    try {
        const saved = localStorage.getItem("medraf_view_mode");
        if (saved === "table" || saved === "cards") return saved;
    } catch (_) {}
    return window.innerWidth < 640 ? "cards" : "table";
}

function updateViewModeUI() {
    const tableBtn = document.getElementById("view-btn-table");
    const cardsBtn = document.getElementById("view-btn-cards");
    const tableContainer = document.getElementById("table-container");
    const cardsContainer = document.getElementById("cards-container");
    if (!tableBtn || !cardsBtn || !tableContainer || !cardsContainer) return;

    const activeCls = "px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1.5 bg-blue-600 text-white shadow";
    const idleCls = "px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1.5 text-gray-400 hover:text-white";

    if (currentViewMode === "cards") {
        cardsBtn.className = activeCls;
        tableBtn.className = idleCls;
        tableContainer.classList.add("hidden");
        cardsContainer.classList.remove("hidden");
        cardsContainer.classList.add("grid");
    } else {
        tableBtn.className = activeCls;
        cardsBtn.className = idleCls;
        tableContainer.classList.remove("hidden");
        cardsContainer.classList.add("hidden");
        cardsContainer.classList.remove("grid");
    }
}

function setViewMode(mode, persist = true) {
    currentViewMode = mode === "cards" ? "cards" : "table";
    if (persist) {
        try {
            localStorage.setItem("medraf_view_mode", currentViewMode);
        } catch (_) {}
    }
    updateViewModeUI();
    renderTable();
}

function buildMediaCardHTML({ originalIndex, admin, isSquare, imgUrl, title, subtitle, badgesHTML, metaHTML, footerHTML = "" }) {
    const frameClass = isSquare ? "w-24 h-24 sm:w-28 sm:h-28" : "w-24 h-36";
    const editBtn = admin ? `
        <button type="button" onclick="openModal('edit', ${originalIndex})" class="px-2.5 py-1 bg-gray-700 hover:bg-gray-600 text-blue-400 hover:text-blue-300 text-xs font-bold rounded-lg transition cursor-pointer" title="Modifică">
            <i class="fa-solid fa-pen-to-square"></i>
        </button>
    ` : "";

    return `
        <article class="bg-gray-900/70 border border-gray-700/80 hover:border-blue-500/50 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-md transition">
            <div class="flex gap-4 items-start">
                <button type="button" onclick="showDetails(${originalIndex})" class="${frameClass} shrink-0 bg-gray-900 border border-gray-700 rounded-xl overflow-hidden flex items-center justify-center relative cursor-pointer group" title="Vezi detalii">
                    <i class="card-img-placeholder fa-regular fa-image text-2xl text-gray-600 group-hover:text-blue-400 transition"></i>
                    <img class="card-img hidden absolute inset-0 w-full h-full object-cover" data-img-url="${escapeHtml(imgUrl || "")}" src="" alt="${escapeHtml(title)}">
                </button>
                <div class="flex-1 min-w-0 space-y-1.5">
                    <button type="button" onclick="showDetails(${originalIndex})" class="text-left text-sm sm:text-base font-bold text-white hover:text-blue-400 transition leading-snug line-clamp-2 cursor-pointer">
                        ${escapeHtml(title || "-")}
                    </button>
                    ${subtitle ? `<p class="text-xs text-gray-300 font-medium truncate">${escapeHtml(subtitle)}</p>` : ""}
                    ${badgesHTML ? `<div class="flex flex-wrap items-center gap-1.5 pt-0.5">${badgesHTML}</div>` : ""}
                    ${metaHTML ? `<div class="text-xs text-gray-400 space-y-0.5 pt-1">${metaHTML}</div>` : ""}
                </div>
            </div>
            <div class="border-t border-gray-800 pt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">${footerHTML}</div>
                <div class="flex items-center gap-1.5 ml-auto">
                    <button type="button" onclick="showDetails(${originalIndex})" class="px-3 py-1 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-bold rounded-lg transition cursor-pointer">
                        <i class="fa-solid fa-eye mr-1"></i> Vezi
                    </button>
                    ${editBtn}
                </div>
            </div>
        </article>
    `;
}

function renderTable() {
    const tbody = document.getElementById("data-tbody");
    const cardsContainer = document.getElementById("cards-container");
    const handler = getCategoryHandler();
    if (!tbody || !cardsContainer || !handler) return;

    tbody.innerHTML = "";
    cardsContainer.innerHTML = "";

    const list = [...(database[currentCategory] || [])];
    const filteredList = list.filter(item => handler.matchesFilter(item, activeFilters));

    filteredList.sort((a, b) => {
        const valA = a[currentSortKey] ? String(a[currentSortKey]).trim() : "";
        const valB = b[currentSortKey] ? String(b[currentSortKey]).trim() : "";

        if (currentSortKey === "durata" || currentSortKey === "nr_pagini") {
            const numA = parseInt(valA, 10) || 0;
            const numB = parseInt(valB, 10) || 0;
            return currentSortOrder === "asc" ? numA - numB : numB - numA;
        }

        return currentSortOrder === "asc"
            ? valA.localeCompare(valB, "ro", { sensitivity: "base" })
            : valB.localeCompare(valA, "ro", { sensitivity: "base" });
    });

    if (filteredList.length === 0) {
        if (currentViewMode === "cards") {
            cardsContainer.innerHTML = `
                <div class="col-span-full text-center py-8 text-sm text-gray-400 bg-gray-900/40 rounded-xl border border-gray-700/60">
                    Nu există elemente care să corespundă criteriilor selectate.
                </div>
            `;
        } else {
            tbody.innerHTML = `
                <tr>
                    <td colspan="12" class="p-6 text-center text-sm text-gray-400">
                        Nu există elemente care să corespundă criteriilor selectate.
                    </td>
                </tr>
            `;
        }
    } else if (currentViewMode === "cards" && handler.renderCard) {
        filteredList.forEach(item => {
            const originalIndex = database[currentCategory].findIndex(x => x.cod === item.cod);
            const wrapper = document.createElement("div");
            wrapper.innerHTML = handler.renderCard(item, originalIndex, isAdmin).trim();
            const cardEl = wrapper.firstElementChild;
            if (!cardEl) return;

            const imgEl = cardEl.querySelector(".card-img");
            const placeholderEl = cardEl.querySelector(".card-img-placeholder");
            const imgUrl = imgEl ? imgEl.getAttribute("data-img-url") : "";
            if (imgEl) applyImageLoader(imgEl, [placeholderEl], imgUrl);

            cardsContainer.appendChild(cardEl);
        });
    } else {
        filteredList.forEach(item => {
            const originalIndex = database[currentCategory].findIndex(x => x.cod === item.cod);
            const tr = document.createElement("tr");
            tr.className = "hover:bg-gray-750/40 transition border-b border-gray-700/40 align-middle";
            tr.innerHTML = handler.renderRow(item, originalIndex, isAdmin);
            tbody.appendChild(tr);
        });
    }

    document.getElementById("item-count").textContent = `${filteredList.length} elemente identificate`;
}

/* --- Mod Admin --- */

function toggleAdminMode() {
    if (!isAdmin) {
        document.getElementById("password-modal").classList.remove("hidden");
        document.getElementById("password-input").value = "";
        setTimeout(() => document.getElementById("password-input").focus(), 100);
    } else {
        isAdmin = false;
        setAdminUI(false);
        buildTableHeaderUI();
        renderTable();
    }
}

function closePasswordModal() {
    document.getElementById("password-modal").classList.add("hidden");
    document.getElementById("password-input").value = "";
}

function verifyAdminPassword() {
    const pass = document.getElementById("password-input").value;
    if (pass === ADMIN_PASSWORD) {
        isAdmin = true;
        setAdminUI(true);
        closePasswordModal();
        buildTableHeaderUI();
        renderTable();
    } else {
        alert("Parolă incorectă!");
        document.getElementById("password-input").value = "";
        document.getElementById("password-input").focus();
    }
}

function setAdminUI(enabled) {
    const toggleBtn = document.getElementById("admin-toggle-btn");
    const addBtn = document.getElementById("add-new-btn");
    const badge = document.getElementById("admin-badge");

    if (enabled) {
        toggleBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket mr-1.5"></i> Blocare date';
        toggleBtn.className = "px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-red-950/30 whitespace-nowrap cursor-pointer";
        addBtn.classList.remove("hidden");
        badge.classList.remove("hidden");
    } else {
        toggleBtn.innerHTML = '<i class="fa-solid fa-lock-open mr-1.5"></i> Actualizare date';
        toggleBtn.className = "px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-blue-950/30 whitespace-nowrap cursor-pointer";
        addBtn.classList.add("hidden");
        badge.classList.add("hidden");
        closeModal();
    }
}

/* --- Geometrie și Încărcare Inteligentă Imagini (Varianta C) --- */

function applyImageGeometry(wrapperEl, labelEl = null, badgeEl = null) {
    const geometries = {
        filme: { width: "160px", height: "225px", label: "Afiș (160×225)", badge: "Filme & Seriale" },
        carti: { width: "160px", height: "225px", label: "Copertă carte (160×225)", badge: "Cărți" },
        muzica: { width: "175px", height: "175px", label: "Copertă disc (175×175)", badge: "Muzică" }
    };
    const cfg = geometries[currentCategory] || geometries.filme;

    if (wrapperEl) {
        wrapperEl.style.minWidth = cfg.width;
        wrapperEl.style.maxWidth = cfg.width;
        wrapperEl.style.width = cfg.width;
        wrapperEl.style.height = cfg.height;
    }
    if (labelEl) labelEl.textContent = cfg.label;
    if (badgeEl) badgeEl.textContent = cfg.badge;
}

function setImageStatus(message, tone = "neutral") {
    const el = document.getElementById("image-status-msg");
    if (!el) return;
    el.textContent = message || "";
    el.className = "text-[11px] text-center mt-2 min-h-[16px] " + (
        tone === "error" ? "text-amber-400" :
        tone === "success" ? "text-green-400" :
        "text-gray-400"
    );
}

function applyImageLoader(imgEl, placeholderEls, rawUrl, statusCallback = null) {
    const clean = safeExternalUrl(rawUrl);
    const clearBtn = document.getElementById("image-clear-btn");

    if (!clean) {
        imgEl.onload = null;
        imgEl.onerror = null;
        imgEl.src = "";
        imgEl.classList.add("hidden");
        placeholderEls.forEach(p => p && p.classList.remove("hidden"));
        if (clearBtn && imgEl.id === "image-preview-element") clearBtn.classList.add("hidden");
        if (statusCallback) statusCallback("");
        return;
    }

    if (clearBtn && imgEl.id === "image-preview-element") clearBtn.classList.remove("hidden");
    const isOwnStorage = clean.includes("/storage/v1/object/public/" + STORAGE_BUCKET + "/");
    let triedProxy = false;

    imgEl.referrerPolicy = "no-referrer";

    imgEl.onload = () => {
        imgEl.classList.remove("hidden");
        placeholderEls.forEach(p => p && p.classList.add("hidden"));
        if (statusCallback) statusCallback("");
    };

    imgEl.onerror = () => {
        if (!isOwnStorage && !triedProxy) {
            triedProxy = true;
            imgEl.src = "https://images.weserv.nl/?url=" + encodeURIComponent(clean.replace(/^https?:\/\//i, ""));
            return;
        }
        imgEl.classList.add("hidden");
        placeholderEls.forEach(p => p && p.classList.remove("hidden"));
        if (statusCallback) {
            statusCallback("Linkul nu a putut fi afișat direct. Folosește «Încarcă poză».", "error");
        }
    };

    imgEl.src = clean;
}

function updateImagePreview(url) {
    const img = document.getElementById("image-preview-element");
    const icon = document.getElementById("image-placeholder-icon");
    const text = document.getElementById("image-placeholder-text");
    applyImageLoader(img, [icon, text], url, setImageStatus);
}

function clearImageField() {
    const input = document.getElementById("form-url-img");
    if (input) input.value = "";
    updateImagePreview("");
}

function resizeImageToJpegBlob(file, maxDimension = 900, quality = 0.85) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Nu s-a putut citi fișierul selectat."));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error("Fișierul selectat nu este o imagine validă."));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDimension || height > maxDimension) {
                    const ratio = Math.min(maxDimension / width, maxDimension / height);
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                    blob => (blob ? resolve(blob) : reject(new Error("Eroare la procesarea imaginii."))),
                    "image/jpeg",
                    quality
                );
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleImageFileUpload(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    const uploadBtn = document.getElementById("image-upload-btn");
    uploadBtn.disabled = true;
    uploadBtn.classList.add("opacity-60");
    setImageStatus("Se încarcă imaginea...", "neutral");

    try {
        const blob = await resizeImageToJpegBlob(file);
        const codVal = (document.getElementById("form-cod")?.value || "item").replace(/[^a-zA-Z0-9_-]/g, "");
        const filePath = `${currentCategory}/${codVal}-${Date.now()}.jpg`;

        const { error: uploadError } = await sb.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, blob, { contentType: "image/jpeg", upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
        const publicUrl = urlData?.publicUrl;
        if (!publicUrl) throw new Error("Nu s-a putut obține linkul imaginii.");

        const urlInput = document.getElementById("form-url-img");
        if (urlInput) urlInput.value = publicUrl;
        updateImagePreview(publicUrl);
        setImageStatus("Imagine încărcată cu succes!", "success");
    } catch (err) {
        setImageStatus("Eroare la încărcare: " + (err.message || err), "error");
    } finally {
        uploadBtn.disabled = false;
        uploadBtn.classList.remove("opacity-60");
    }
}

/* --- Modal Vezi Detalii --- */

function showDetails(index) {
    const item = database[currentCategory]?.[index];
    const handler = getCategoryHandler();
    if (!item || !handler) return;

    currentDetailsIndex = index;

    const badge = document.getElementById("details-category-badge");
    const wrapper = document.getElementById("details-image-wrapper");
    applyImageGeometry(wrapper, null, badge);

    document.getElementById("details-modal-title").innerHTML = `
        <i class="fa-solid fa-circle-info text-blue-500"></i>
        <span>${escapeHtml(item.titlu || "Detalii element")}</span>
    `;

    const img = document.getElementById("details-image-element");
    const placeholder = document.getElementById("details-image-placeholder");
    applyImageLoader(img, [placeholder], item.url_img);

    document.getElementById("details-content").innerHTML = handler.renderDetailsHTML(item);

    const editBtn = document.getElementById("details-edit-btn");
    if (isAdmin) {
        editBtn.classList.remove("hidden");
    } else {
        editBtn.classList.add("hidden");
    }

    document.getElementById("details-modal").classList.remove("hidden");
}

function closeDetailsModal() {
    document.getElementById("details-modal").classList.add("hidden");
    currentDetailsIndex = null;
}

function editFromDetails() {
    const idx = currentDetailsIndex;
    closeDetailsModal();
    if (idx !== null) openModal("edit", idx);
}

/* --- Modal Adăugare / Modificare / Import Excel --- */

function openModal(mode, index = null) {
    if (!isAdmin) return;
    const handler = getCategoryHandler();
    if (!handler) return;

    const fieldsContainer = document.getElementById("dynamic-form-fields");
    handler.generateFormFieldsHTML(fieldsContainer);
    applyImageGeometry(
        document.getElementById("image-wrapper"),
        document.getElementById("form-image-label"),
        document.getElementById("modal-category-badge")
    );

    const modal = document.getElementById("crud-modal");
    const deleteBtn = document.getElementById("form-delete-btn");
    const importZone = document.getElementById("excel-import-zone");
    const titleEl = document.getElementById("crud-modal-title");

    modal.classList.remove("hidden");

    if (mode === "add") {
        titleEl.innerHTML = '<i class="fa-solid fa-square-poll-horizontal text-blue-500"></i> Inserare caracteristici';
        document.getElementById("form-edit-index").value = "";
        deleteBtn.classList.add("hidden");
        resetFormFields(true);

        const codInput = document.getElementById("form-cod");
        if (codInput) {
            codInput.disabled = false;
            codInput.classList.remove("opacity-50", "cursor-not-allowed");
            codInput.value = generateNextCode(database[currentCategory], handler.codePrefix);
        }

        if (importZone) {
            importZone.classList.remove("hidden");
            document.getElementById("excel-import-hint").innerHTML =
                `<i class="fa-solid fa-circle-info text-blue-400 mr-1"></i> ${handler.excelHintHTML}`;
            document.getElementById("excel-paste-area").placeholder = handler.excelPlaceholder;
            document.getElementById("excel-paste-area").value = "";
        }
    } else if (mode === "edit" && index !== null) {
        titleEl.innerHTML = '<i class="fa-solid fa-pen-to-square text-blue-500"></i> Modificare caracteristici';
        document.getElementById("form-edit-index").value = index;
        deleteBtn.classList.remove("hidden");
        if (importZone) importZone.classList.add("hidden");

        const codInput = document.getElementById("form-cod");
        if (codInput) {
            codInput.disabled = true;
            codInput.classList.add("opacity-50", "cursor-not-allowed");
        }
        const item = database[currentCategory][index];
        if (item) handler.fillFormValues(item);
    }
}

function closeModal() {
    document.getElementById("crud-modal").classList.add("hidden");
    setImageStatus("");
}

async function saveElement(event) {
    event.preventDefault();
    if (!isAdmin) return;
    const handler = getCategoryHandler();
    if (!handler) return;

    const idxStr = document.getElementById("form-edit-index").value;
    let cod = (document.getElementById("form-cod")?.value || "").trim();
    if (!cod && idxStr === "") {
        cod = generateNextCode(database[currentCategory], handler.codePrefix);
    }
    if (!cod) {
        alert("Nu s-a putut genera codul elementului.");
        return;
    }

    if (idxStr === "" && database[currentCategory].some(x => x.cod.toLowerCase() === cod.toLowerCase())) {
        alert("Atenție! Acest Cod Element există deja în tabelă.");
        return;
    }

    const result = handler.collectFormData(cod);
    if (result.error) {
        alert(result.error);
        return;
    }

    const saveBtn = document.getElementById("form-save-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Se salvează...";

    const saved = await persistItem(currentCategory, result.item);
    saveBtn.disabled = false;
    saveBtn.textContent = "Salvează";

    if (!saved.ok) return;

    if (idxStr === "") {
        database[currentCategory].push(saved.data);
    } else {
        database[currentCategory][parseInt(idxStr, 10)] = saved.data;
    }

    buildFiltersUI();
    closeModal();
    renderTable();
}

async function deleteCurrentElement() {
    if (!isAdmin) return;
    const idxStr = document.getElementById("form-edit-index").value;
    if (idxStr === "") return;

    if (!confirm("Sigur doriți să ștergeți definitiv acest element?")) return;

    const idx = parseInt(idxStr, 10);
    const cod = database[currentCategory][idx]?.cod;
    if (!cod) return;

    const res = await removeItem(currentCategory, cod);
    if (!res.ok) return;

    database[currentCategory].splice(idx, 1);
    buildFiltersUI();
    closeModal();
    renderTable();
}

async function processExcelPaste() {
    if (!isAdmin) return;
    const handler = getCategoryHandler();
    if (!handler) return;

    const txt = document.getElementById("excel-paste-area").value.trim();
    if (!txt) {
        alert("Caseta este goală! Lipește rândurile copiate din Excel.");
        return;
    }

    const lines = txt.split(/\r?\n/);
    const { items, skipped } = handler.parseExcelRows(lines, database[currentCategory]);

    if (!items.length) {
        alert("Nu s-a putut procesa niciun rând valid. Verifică ordinea coloanelor.");
        return;
    }

    const res = await persistBatch(currentCategory, items);
    if (!res.ok) return;

    database[currentCategory].push(...res.data);
    buildFiltersUI();
    document.getElementById("excel-paste-area").value = "";
    closeModal();
    renderTable();

    const skipMsg = skipped > 0 ? ` (${skipped} rânduri goale/incomplete ignorate)` : "";
    alert(`Succes! S-au salvat ${res.data.length} elemente în tabela ${currentCategory}${skipMsg}.`);
}

function resetFormFields(clearCod = false) {
    const idx = document.getElementById("form-edit-index").value;
    const oldCod = document.getElementById("form-cod")?.value || "";
    document.getElementById("crud-form").reset();
    document.getElementById("form-edit-index").value = idx;

    const codInput = document.getElementById("form-cod");
    if (codInput && !clearCod) {
        codInput.value = oldCod;
    }
    updateImagePreview("");
    setImageStatus("");
}

async function initApp() {
    setViewMode(getInitialViewMode(), false);
    await loadDatabase();
    resetFiltersObject();
    switchCategory("filme");
}

document.addEventListener("DOMContentLoaded", initApp);
