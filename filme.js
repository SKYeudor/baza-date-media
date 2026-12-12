(function () {
    const TIP_OPTIONS = ["Film", "Serial"];
    const STATUS_OPTIONS = ["Vizionat", "De vizionat", "In asteptare"];

    function renderLinkButton(url, iconClass, label) {
        const safe = safeExternalUrl(url);
        if (safe) {
            return `
                <a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer"
                   class="imdb-btn-active px-2 py-0.5 rounded text-[10px] font-extrabold tracking-tight inline-flex items-center gap-1 transition shadow-sm cursor-pointer">
                    <i class="${iconClass} text-sm"></i> ${label}
                </a>
            `;
        }
        return `
            <span class="imdb-btn-inactive px-2 py-0.5 rounded text-[10px] font-extrabold tracking-tight inline-flex items-center gap-1 shadow-sm" title="Fără link ${label} valid">
                <i class="${iconClass} text-sm"></i> ${label}
            </span>
        `;
    }

    window.MEDRAF_CATEGORIES.filme = {
        codePrefix: "F25-",
        defaultSortKey: "titlu",

        defaultFilters() {
            return { tip: "Toate", status: "Toate", an: "Toate", text1: "", text2: "" };
        },

        buildFiltersUI(container, filters) {
            const aniUnici = getUniqueSortedValues(database.filme, "an", true);
            container.innerHTML = `
                <div class="flex flex-col shrink-0 min-w-[130px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip Conținut</label>
                    <select id="filter-tip" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(TIP_OPTIONS, filters.tip || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[140px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Status vizionare</label>
                    <select id="filter-status" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(STATUS_OPTIONS, filters.status || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[110px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">An lansare</label>
                    <select id="filter-an" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(aniUnici, filters.an || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col flex-1 min-w-[180px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Caută după Actor</label>
                    <input type="text" id="filter-text1" value="${escapeHtml(filters.text1 || "")}" placeholder="Scrie actor..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col flex-1 min-w-[180px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Caută după Titlu</label>
                    <input type="text" id="filter-text2" value="${escapeHtml(filters.text2 || "")}" placeholder="Scrie titlu..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
            `;
        },

        readFilters() {
            return {
                tip: document.getElementById("filter-tip")?.value || "Toate",
                status: document.getElementById("filter-status")?.value || "Toate",
                an: document.getElementById("filter-an")?.value || "Toate",
                text1: (document.getElementById("filter-text1")?.value || "").trim().toLowerCase(),
                text2: (document.getElementById("filter-text2")?.value || "").trim().toLowerCase()
            };
        },

        matchesFilter(item, filters) {
            if (filters.tip && filters.tip !== "Toate" && item.tip !== filters.tip) return false;
            if (filters.status && filters.status !== "Toate" && item.status !== filters.status) return false;
            if (filters.an && filters.an !== "Toate" && item.an !== filters.an) return false;
            if (filters.text1 && !(item.actori || "").toLowerCase().includes(filters.text1)) return false;
            if (filters.text2 && !(item.titlu || "").toLowerCase().includes(filters.text2)) return false;
            return true;
        },

        buildTableHeaderUI(headerRow, admin) {
            const actionsHtml = admin ? `<th class="p-3 text-center w-20">Acțiuni</th>` : "";
            headerRow.innerHTML = `
                <th class="p-3 sortable" onclick="handleHeaderSort('titlu')">TITLUL ORIGINAL ${getSortIndicator("titlu")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('actori')">DISTRIBUȚIA (ACTORI) ${getSortIndicator("actori")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('regizor')">REGIZOR ${getSortIndicator("regizor")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('gen')">GEN ${getSortIndicator("gen")}</th>
                <th class="p-3 sortable w-24" onclick="handleHeaderSort('durata')">DURATA ${getSortIndicator("durata")}</th>
                <th class="p-3 text-center w-20">IMDB</th>
                <th class="p-3 text-center w-24">CineMagia</th>
                <th class="p-3 text-center w-28">Detalii</th>
                ${actionsHtml}
            `;
        },

        renderRow(item, originalIndex, admin) {
            const actionTd = admin ? `
                <td class="p-3 text-center whitespace-nowrap">
                    <button onclick="openModal('edit', ${originalIndex})" class="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-gray-700 rounded-lg transition cursor-pointer" title="Modifică">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                </td>
            ` : "";

            return `
                <td class="p-3 font-semibold text-white">
                    <button type="button" onclick="showDetails(${originalIndex})" class="text-left hover:text-blue-400 transition cursor-pointer">
                        ${escapeHtml(item.titlu || "-")}
                    </button>
                </td>
                <td class="p-3 text-xs text-gray-400 italic">${escapeHtml(item.actori || "-")}</td>
                <td class="p-3 text-xs text-gray-400">${escapeHtml(item.regizor || "-")}</td>
                <td class="p-3 text-xs text-gray-400">${escapeHtml(item.gen || "-")}</td>
                <td class="p-3 text-xs text-gray-400 font-mono">${escapeHtml(item.durata || "-")}</td>
                <td class="p-3 text-center">${renderLinkButton(item.imdb, "fa-brands fa-imdb", "IMDB")}</td>
                <td class="p-3 text-center">${renderLinkButton(item.cinemagia, "fa-solid fa-film", "CineMagia")}</td>
                <td class="p-3 text-center whitespace-nowrap">
                    <button type="button" onclick="showDetails(${originalIndex})" class="px-3 py-1 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-bold rounded-lg transition cursor-pointer">
                        <i class="fa-solid fa-eye mr-1"></i> Vezi
                    </button>
                </td>
                ${actionTd}
            `;
        },

        renderCard(item, originalIndex, admin) {
            const statusTone =
                item.status === "Vizionat" ? "bg-green-900/60 text-green-300 border-green-700" :
                item.status === "In asteptare" ? "bg-amber-900/60 text-amber-300 border-amber-700" :
                "bg-blue-900/60 text-blue-300 border-blue-700";

            const badgesHTML = `
                <span class="text-[10px] bg-gray-800 text-gray-200 px-2 py-0.5 rounded font-semibold">${escapeHtml(item.tip || "Film")}</span>
                <span class="text-[10px] px-2 py-0.5 rounded border font-semibold ${statusTone}">${escapeHtml(item.status || "-")}</span>
                ${item.an ? `<span class="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded font-mono">${escapeHtml(item.an)}</span>` : ""}
            `;

            const metaHTML = `
                ${item.gen ? `<p class="truncate"><span class="text-gray-500">Gen:</span> ${escapeHtml(item.gen)}</p>` : ""}
                ${item.regizor ? `<p class="truncate"><span class="text-gray-500">Regizor:</span> ${escapeHtml(item.regizor)}</p>` : ""}
                ${item.durata ? `<p class="truncate"><span class="text-gray-500">Durată:</span> ${escapeHtml(item.durata)}</p>` : ""}
            `;

            const footerHTML = `
                ${renderLinkButton(item.imdb, "fa-brands fa-imdb", "IMDB")}
                ${renderLinkButton(item.cinemagia, "fa-solid fa-film", "CineMagia")}
            `;

            return buildMediaCardHTML({
                originalIndex,
                admin,
                isSquare: false,
                imgUrl: item.url_img,
                title: item.titlu,
                subtitle: item.actori || "",
                badgesHTML,
                metaHTML,
                footerHTML
            });
        },

        generateFormFieldsHTML(container) {
            container.innerHTML = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Cod Element *</label>
                        <input type="text" id="form-cod" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div class="flex flex-col">
                            <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip</label>
                            <select id="form-tip" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                                ${buildSelectOptionsHTML(TIP_OPTIONS, "Film", false)}
                            </select>
                        </div>
                        <div class="flex flex-col">
                            <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Status *</label>
                            <select id="form-status" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                                ${buildSelectOptionsHTML(STATUS_OPTIONS, "Vizionat", false)}
                            </select>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Gen film</label>
                        <input type="text" id="form-gen" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">An lansare</label>
                        <input type="text" id="form-an" maxlength="15" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Titlu original *</label>
                    <input type="text" id="form-titlu" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Regizor</label>
                        <input type="text" id="form-regizor" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Durată / Episoade</label>
                        <input type="text" id="form-durata" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">În distribuție (Actori)</label>
                    <input type="text" id="form-actori" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">URL Afiș</label>
                    <input type="url" id="form-url-img" oninput="updateImagePreview(this.value)" placeholder="https://... sau încarcă poză din dreapta" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Link URL IMDB</label>
                        <input type="url" id="form-imdb" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Link URL CineMagia</label>
                        <input type="url" id="form-cinemagia" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
            `;
        },

        fillFormValues(item) {
            document.getElementById("form-cod").value = item.cod || "";
            document.getElementById("form-tip").value = item.tip || "Film";
            document.getElementById("form-status").value = item.status || "De vizionat";
            document.getElementById("form-gen").value = item.gen || "";
            document.getElementById("form-an").value = item.an || "";
            document.getElementById("form-titlu").value = item.titlu || "";
            document.getElementById("form-regizor").value = item.regizor || "";
            document.getElementById("form-durata").value = item.durata || "";
            document.getElementById("form-actori").value = item.actori || "";
            document.getElementById("form-url-img").value = item.url_img || "";
            document.getElementById("form-imdb").value = item.imdb || "";
            document.getElementById("form-cinemagia").value = item.cinemagia || "";
            updateImagePreview(item.url_img || "");
        },

        collectFormData(cod) {
            const titlu = document.getElementById("form-titlu").value.trim();
            if (!titlu) return { error: "Titlul original este obligatoriu!" };

            const rawImg = cleanTextOrNull(document.getElementById("form-url-img").value);
            if (rawImg && !safeExternalUrl(rawImg)) {
                return { error: "URL Afiș trebuie să înceapă cu http:// sau https:// (sau să fie lăsat gol)." };
            }
            const rawImdb = cleanTextOrNull(document.getElementById("form-imdb").value);
            if (rawImdb && !safeExternalUrl(rawImdb)) {
                return { error: "Linkul IMDB trebuie să înceapă cu http:// sau https:// (sau să fie lăsat gol)." };
            }
            const rawCm = cleanTextOrNull(document.getElementById("form-cinemagia").value);
            if (rawCm && !safeExternalUrl(rawCm)) {
                return { error: "Linkul CineMagia trebuie să înceapă cu http:// sau https:// (sau să fie lăsat gol)." };
            }

            return {
                item: {
                    cod,
                    titlu,
                    tip: document.getElementById("form-tip").value,
                    status: document.getElementById("form-status").value,
                    gen: cleanTextOrNull(document.getElementById("form-gen").value),
                    an: cleanYearOrNull(document.getElementById("form-an").value),
                    regizor: cleanTextOrNull(document.getElementById("form-regizor").value),
                    durata: cleanTextOrNull(document.getElementById("form-durata").value),
                    actori: cleanTextOrNull(document.getElementById("form-actori").value),
                    url_img: rawImg,
                    imdb: rawImdb,
                    cinemagia: rawCm
                }
            };
        },

        excelHintHTML: `Structură coloane Excel (separate prin Tab): <span class="font-mono text-blue-300">Titlu — Actori — Gen — Durată — Link IMDB — Link CineMagia</span>. Valorile pentru Tip, Status și An se preiau din selecțiile de mai sus.`,
        excelPlaceholder: "Lipește rândurile copiate din Excel aici (Titlu [Tab] Actori [Tab] Gen [Tab] Durată [Tab] IMDB [Tab] CineMagia)...",

        parseExcelRows(lines, existingList) {
            const tipGlobal = matchOption(document.getElementById("form-tip")?.value, TIP_OPTIONS, "Film");
            const statusGlobal = matchOption(document.getElementById("form-status")?.value, STATUS_OPTIONS, "De vizionat");
            const anGlobal = cleanYearOrNull(document.getElementById("form-an")?.value);

            let maxNum = 0;
            (existingList || []).forEach(f => {
                if (f.cod && f.cod.startsWith("F25-")) {
                    const num = parseInt(f.cod.slice(4), 10);
                    if (!isNaN(num) && num > maxNum) maxNum = num;
                }
            });

            const items = [];
            let skipped = 0;

            lines.forEach(line => {
                if (!line.trim()) return;
                const col = line.split("\t");
                const titlu = col[0] ? col[0].trim() : "";
                if (!titlu) {
                    skipped++;
                    return;
                }
                maxNum++;
                items.push({
                    cod: "F25-" + String(maxNum).padStart(3, "0"),
                    titlu,
                    tip: tipGlobal,
                    status: statusGlobal,
                    gen: cleanTextOrNull(col[2]),
                    an: anGlobal,
                    regizor: null,
                    durata: cleanTextOrNull(col[3]),
                    actori: cleanTextOrNull(col[1]),
                    url_img: null,
                    imdb: safeExternalUrl(col[4]),
                    cinemagia: safeExternalUrl(col[5])
                });
            });

            return { items, skipped };
        },

        renderDetailsHTML(item) {
            const statusTone =
                item.status === "Vizionat" ? "bg-green-900/60 text-green-300 border-green-700" :
                item.status === "In asteptare" ? "bg-amber-900/60 text-amber-300 border-amber-700" :
                "bg-blue-900/60 text-blue-300 border-blue-700";

            return `
                <div class="flex flex-wrap items-center gap-2 mb-2">
                    <span class="font-mono text-xs bg-gray-900 text-blue-400 px-2.5 py-0.5 rounded border border-gray-700 font-bold">${escapeHtml(item.cod)}</span>
                    <span class="text-xs bg-gray-700 text-gray-200 px-2.5 py-0.5 rounded font-semibold">${escapeHtml(item.tip || "Film")}</span>
                    <span class="text-xs px-2.5 py-0.5 rounded border font-semibold ${statusTone}">${escapeHtml(item.status || "-")}</span>
                    ${item.an ? `<span class="text-xs bg-gray-900 text-gray-300 px-2.5 py-0.5 rounded border border-gray-700 font-mono">${escapeHtml(item.an)}</span>` : ""}
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-gray-900/50 p-4 rounded-xl border border-gray-700/60">
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Gen</span><span class="text-gray-200">${escapeHtml(item.gen || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Durată / Episoade</span><span class="text-gray-200 font-mono">${escapeHtml(item.durata || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Regizor</span><span class="text-gray-200">${escapeHtml(item.regizor || "-")}</span></div>
                    <div class="sm:col-span-2"><span class="text-[11px] uppercase text-gray-400 font-bold block">În distribuție (Actori)</span><span class="text-gray-200 italic">${escapeHtml(item.actori || "-")}</span></div>
                </div>
                <div class="flex flex-wrap gap-2 pt-2">
                    ${renderLinkButton(item.imdb, "fa-brands fa-imdb", "IMDB")}
                    ${renderLinkButton(item.cinemagia, "fa-solid fa-film", "CineMagia")}
                </div>
            `;
        }
    };
})();
