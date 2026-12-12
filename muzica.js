(function () {
    const FORMA_EDITARE_OPTIONS = ["Album", "Single", "Maxi-single", "EP (Extended Play)", "Compilație", "Best of", "Greatest Hits", "Soundtrack", "Tribute Album", "Remix Album", "Demo"];
    const TIP_SUPORT_OPTIONS = ["Vinyl", "CD", "DVD", "Blu-ray", "Casetă", "MP3"];
    const TIP_INREGISTRARE_OPTIONS = ["Studio", "Live", "Concert", "Radio Session", "Remaster", "Remix"];

    window.MEDRAF_CATEGORIES.muzica = {
        codePrefix: "M26-",
        defaultSortKey: "autor",

        defaultFilters() {
            return { forma: "Toate", suport: "Toate", inregistrare: "Toate", an: "Toate", text1: "", text2: "" };
        },

        buildFiltersUI(container, filters) {
            const aniUnici = getUniqueSortedValues(database.muzica, "an", true);
            container.innerHTML = `
                <div class="flex flex-col shrink-0 min-w-[140px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Forma de editare</label>
                    <select id="filter-forma" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(FORMA_EDITARE_OPTIONS, filters.forma || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[120px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip suport</label>
                    <select id="filter-suport" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(TIP_SUPORT_OPTIONS, filters.suport || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[130px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip înregistrare</label>
                    <select id="filter-inregistrare" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(TIP_INREGISTRARE_OPTIONS, filters.inregistrare || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[100px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">An lansare</label>
                    <select id="filter-an" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(aniUnici, filters.an || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col flex-1 min-w-[160px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Artist / Grup</label>
                    <input type="text" id="filter-text1" value="${escapeHtml(filters.text1 || "")}" placeholder="Caută artist..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col flex-1 min-w-[160px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Titlul</label>
                    <input type="text" id="filter-text2" value="${escapeHtml(filters.text2 || "")}" placeholder="Caută titlu..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
            `;
        },

        readFilters() {
            return {
                forma: document.getElementById("filter-forma")?.value || "Toate",
                suport: document.getElementById("filter-suport")?.value || "Toate",
                inregistrare: document.getElementById("filter-inregistrare")?.value || "Toate",
                an: document.getElementById("filter-an")?.value || "Toate",
                text1: (document.getElementById("filter-text1")?.value || "").trim().toLowerCase(),
                text2: (document.getElementById("filter-text2")?.value || "").trim().toLowerCase()
            };
        },

        matchesFilter(item, filters) {
            if (filters.forma && filters.forma !== "Toate" && item.forma_editare !== filters.forma) return false;
            if (filters.suport && filters.suport !== "Toate" && item.tip_suport !== filters.suport) return false;
            if (filters.inregistrare && filters.inregistrare !== "Toate" && item.tip_inregistrare !== filters.inregistrare) return false;
            if (filters.an && filters.an !== "Toate" && item.an !== filters.an) return false;
            if (filters.text1 && !(item.autor || "").toLowerCase().includes(filters.text1)) return false;
            if (filters.text2 && !(item.titlu || "").toLowerCase().includes(filters.text2)) return false;
            return true;
        },

        buildTableHeaderUI(headerRow, admin) {
            const actionsHtml = admin ? `<th class="p-3 text-center w-20">Acțiuni</th>` : "";
            headerRow.innerHTML = `
                <th class="p-3 sortable" onclick="handleHeaderSort('autor')">Artist / Grup ${getSortIndicator("autor")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('titlu')">Titlul ${getSortIndicator("titlu")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('gen')">Gen muzical ${getSortIndicator("gen")}</th>
                <th class="p-3 sortable w-32" onclick="handleHeaderSort('tip_suport')">Suport ${getSortIndicator("tip_suport")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('observatii')">Observații ${getSortIndicator("observatii")}</th>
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
                        ${escapeHtml(item.autor || "-")}
                    </button>
                </td>
                <td class="p-3 text-gray-300 font-medium">${escapeHtml(item.titlu || "-")}</td>
                <td class="p-3 text-xs text-gray-400">${escapeHtml(item.gen || "-")}</td>
                <td class="p-3 text-xs text-gray-300">${escapeHtml(item.tip_suport || "-")} <span class="text-gray-500">(${escapeHtml(item.forma_editare || "-")})</span></td>
                <td class="p-3 text-xs text-gray-400 italic">${escapeHtml(item.observatii || "-")}</td>
                <td class="p-3 text-center whitespace-nowrap">
                    <button type="button" onclick="showDetails(${originalIndex})" class="px-3 py-1 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-bold rounded-lg transition cursor-pointer">
                        <i class="fa-solid fa-eye mr-1"></i> Vezi
                    </button>
                </td>
                ${actionTd}
            `;
        },

        renderCard(item, originalIndex, admin) {
            const badgesHTML = `
                <span class="text-[10px] bg-blue-900/50 text-blue-300 px-2 py-0.5 rounded border border-blue-800 font-semibold">${escapeHtml(item.forma_editare || "Album")}</span>
                <span class="text-[10px] bg-gray-800 text-gray-200 px-2 py-0.5 rounded font-semibold">${escapeHtml(item.tip_suport || "CD")}</span>
                ${item.an ? `<span class="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded font-mono">${escapeHtml(item.an)}</span>` : ""}
            `;

            const metaHTML = `
                ${item.gen ? `<p class="truncate"><span class="text-gray-500">Gen:</span> ${escapeHtml(item.gen)}</p>` : ""}
                ${item.tip_inregistrare ? `<p class="truncate"><span class="text-gray-500">Înregistrare:</span> ${escapeHtml(item.tip_inregistrare)}</p>` : ""}
            `;

            const footerHTML = `<span class="font-mono text-[10px] text-blue-400 font-bold">${escapeHtml(item.cod || "")}</span>`;

            return buildMediaCardHTML({
                originalIndex,
                admin,
                isSquare: true,
                imgUrl: item.url_img,
                title: item.titlu,
                subtitle: item.autor || "",
                badgesHTML,
                metaHTML,
                footerHTML
            });
        },

        generateFormFieldsHTML(container) {
            container.innerHTML = `
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Cod Element *</label>
                        <input type="text" id="form-cod" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col sm:col-span-2">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Artist / Grup *</label>
                        <input type="text" id="form-autor" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Titlul *</label>
                    <input type="text" id="form-titlu" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Forma de editare</label>
                        <select id="form-forma" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                            ${buildSelectOptionsHTML(FORMA_EDITARE_OPTIONS, "Album", false)}
                        </select>
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip suport</label>
                        <select id="form-suport" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                            ${buildSelectOptionsHTML(TIP_SUPORT_OPTIONS, "CD", false)}
                        </select>
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tip înregistrare</label>
                        <select id="form-inregistrare" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                            ${buildSelectOptionsHTML(TIP_INREGISTRARE_OPTIONS, "Studio", false)}
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">An lansare</label>
                        <input type="text" id="form-an" maxlength="15" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Gen muzical</label>
                        <input type="text" id="form-gen" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Extras din</label>
                        <input type="text" id="form-extras" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Observații</label>
                    <input type="text" id="form-observatii" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">URL Copertă</label>
                    <input type="url" id="form-url-img" oninput="updateImagePreview(this.value)" placeholder="https://... sau încarcă poză din dreapta" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
                <div class="pt-1">
                    <details class="bg-gray-900 border border-gray-700 rounded-xl p-3 transition-all">
                        <summary class="text-xs font-bold text-blue-400 uppercase tracking-wider cursor-pointer select-none flex items-center gap-1.5">
                            <i class="fa-solid fa-list-ol"></i> Track list album / suport (Apasă pentru extindere)
                        </summary>
                        <div class="mt-2">
                            <p class="text-[10px] text-gray-500 mb-1.5">Introduceți piesele în ordinea dorită, una sub cealaltă.</p>
                            <textarea id="form-tracklist" rows="4" placeholder="1. Nume Piesă&#10;2. Altă Piesă" class="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-xs text-gray-300 font-mono focus:outline-none focus:border-blue-500"></textarea>
                        </div>
                    </details>
                </div>
            `;
        },

        fillFormValues(item) {
            document.getElementById("form-cod").value = item.cod || "";
            document.getElementById("form-autor").value = item.autor || "";
            document.getElementById("form-titlu").value = item.titlu || "";
            document.getElementById("form-forma").value = item.forma_editare || "Album";
            document.getElementById("form-suport").value = item.tip_suport || "CD";
            document.getElementById("form-inregistrare").value = item.tip_inregistrare || "Studio";
            document.getElementById("form-an").value = item.an || "";
            document.getElementById("form-gen").value = item.gen || "";
            document.getElementById("form-extras").value = item.extras_din || "";
            document.getElementById("form-observatii").value = item.observatii || "";
            document.getElementById("form-url-img").value = item.url_img || "";
            document.getElementById("form-tracklist").value = item.tracklist || "";
            updateImagePreview(item.url_img || "");
        },

        collectFormData(cod) {
            const autor = document.getElementById("form-autor").value.trim();
            const titlu = document.getElementById("form-titlu").value.trim();
            if (!autor || !titlu) {
                return { error: "Câmpurile Artist / Grup și Titlul sunt obligatorii!" };
            }

            const rawImg = cleanTextOrNull(document.getElementById("form-url-img").value);
            if (rawImg && !safeExternalUrl(rawImg)) {
                return { error: "URL Copertă trebuie să înceapă cu http:// sau https:// (sau să fie lăsat gol)." };
            }

            return {
                item: {
                    cod,
                    autor,
                    titlu,
                    forma_editare: document.getElementById("form-forma").value,
                    tip_suport: document.getElementById("form-suport").value,
                    tip_inregistrare: document.getElementById("form-inregistrare").value,
                    an: cleanYearOrNull(document.getElementById("form-an").value),
                    gen: cleanTextOrNull(document.getElementById("form-gen").value),
                    extras_din: cleanTextOrNull(document.getElementById("form-extras").value),
                    observatii: cleanTextOrNull(document.getElementById("form-observatii").value),
                    url_img: rawImg,
                    tracklist: cleanTextOrNull(document.getElementById("form-tracklist").value)
                }
            };
        },

        excelHintHTML: `Structură coloane Excel (separate prin Tab): <span class="font-mono text-blue-300">Artist/Grup — Titlul — Forma de editare — Tip suport — Tip înregistrare — An lansare — Gen muzical — Extras din — Observații</span>`,
        excelPlaceholder: "Lipește rândurile copiate direct din tabelul Excel aici...",

        parseExcelRows(lines, existingList) {
            let maxNum = 0;
            (existingList || []).forEach(m => {
                if (m.cod && m.cod.startsWith("M26-")) {
                    const num = parseInt(m.cod.slice(4), 10);
                    if (!isNaN(num) && num > maxNum) maxNum = num;
                }
            });

            const items = [];
            let skipped = 0;

            lines.forEach(line => {
                if (!line.trim()) return;
                const col = line.split("\t");
                const autor = col[0] ? col[0].trim() : "";
                const titlu = col[1] ? col[1].trim() : "";
                if (!autor || !titlu) {
                    skipped++;
                    return;
                }

                maxNum++;
                items.push({
                    cod: "M26-" + String(maxNum).padStart(3, "0"),
                    autor,
                    titlu,
                    forma_editare: matchOption(col[2], FORMA_EDITARE_OPTIONS, "Album"),
                    tip_suport: matchOption(col[3], TIP_SUPORT_OPTIONS, "CD"),
                    tip_inregistrare: matchOption(col[4], TIP_INREGISTRARE_OPTIONS, "Studio"),
                    an: cleanYearOrNull(col[5]),
                    gen: cleanTextOrNull(col[6]),
                    extras_din: cleanTextOrNull(col[7]),
                    observatii: cleanTextOrNull(col[8]),
                    url_img: null,
                    tracklist: null
                });
            });

            return { items, skipped };
        },

        renderDetailsHTML(item) {
            const tracklistBlock = item.tracklist ? `
                <div class="bg-gray-900/70 p-4 rounded-xl border border-gray-700/60 mt-3">
                    <span class="text-[11px] uppercase text-blue-400 font-bold block mb-2">
                        <i class="fa-solid fa-list-ol mr-1"></i> Track list
                    </span>
                    <pre class="text-xs text-gray-300 font-mono whitespace-pre-wrap leading-relaxed">${escapeHtml(item.tracklist)}</pre>
                </div>
            ` : "";

            return `
                <div class="flex flex-wrap items-center gap-2 mb-2">
                    <span class="font-mono text-xs bg-gray-900 text-blue-400 px-2.5 py-0.5 rounded border border-gray-700 font-bold">${escapeHtml(item.cod)}</span>
                    <span class="text-xs bg-blue-900/60 text-blue-300 px-2.5 py-0.5 rounded border border-blue-800 font-semibold">${escapeHtml(item.forma_editare || "Album")}</span>
                    <span class="text-xs bg-gray-700 text-gray-200 px-2.5 py-0.5 rounded font-semibold">${escapeHtml(item.tip_suport || "CD")}</span>
                    <span class="text-xs bg-gray-700 text-gray-200 px-2.5 py-0.5 rounded font-semibold">${escapeHtml(item.tip_inregistrare || "Studio")}</span>
                    ${item.an ? `<span class="text-xs bg-gray-900 text-gray-300 px-2.5 py-0.5 rounded border border-gray-700 font-mono">${escapeHtml(item.an)}</span>` : ""}
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-gray-900/50 p-4 rounded-xl border border-gray-700/60">
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Artist / Grup</span><span class="text-white font-semibold">${escapeHtml(item.autor || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Gen muzical</span><span class="text-gray-200">${escapeHtml(item.gen || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Extras din</span><span class="text-gray-200">${escapeHtml(item.extras_din || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Observații</span><span class="text-gray-200 italic">${escapeHtml(item.observatii || "-")}</span></div>
                </div>
                ${tracklistBlock}
            `;
        }
    };
})();
