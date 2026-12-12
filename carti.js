(function () {
    const SUPORT_FIZIC_OPTIONS = ["Tipărite pe hârtie", "Electronice"];
    const GEN_TEMATIC_SUGGESTIONS = ["Polițist", "Thriller", "Romance", "Istoric", "Social", "Acțiune", "Science-Fiction", "Fantasy", "Horror", "Economie", "Biografie", "Dezvoltare personală"];

    function getCartiGenresList() {
        const dynamicGenres = getUniqueSortedValues(database.carti, "gen_tematic", false);
        const merged = new Set([...GEN_TEMATIC_SUGGESTIONS, ...dynamicGenres]);
        return Array.from(merged).sort((a, b) => a.localeCompare(b, "ro", { sensitivity: "base" }));
    }

    window.MEDRAF_CATEGORIES.carti = {
        codePrefix: "C26-",
        defaultSortKey: "autor",

        defaultFilters() {
            return { suport: "Toate", gen: "Toate", an: "Toate", text1: "", text2: "" };
        },

        buildFiltersUI(container, filters) {
            const aniUnici = getUniqueSortedValues(database.carti, "an", true);
            const genuriDisponibile = getUniqueSortedValues(database.carti, "gen_tematic", false);
            const filterGenOptions = genuriDisponibile.length ? genuriDisponibile : GEN_TEMATIC_SUGGESTIONS;

            container.innerHTML = `
                <div class="flex flex-col shrink-0 min-w-[170px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Suport fizic</label>
                    <select id="filter-suport" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(SUPORT_FIZIC_OPTIONS, filters.suport || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[150px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Gen tematic</label>
                    <select id="filter-gen" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(filterGenOptions, filters.gen || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col shrink-0 min-w-[110px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Anul apariției</label>
                    <select id="filter-an" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                        ${buildSelectOptionsHTML(aniUnici, filters.an || "Toate")}
                    </select>
                </div>
                <div class="flex flex-col flex-1 min-w-[160px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Autor</label>
                    <input type="text" id="filter-text1" value="${escapeHtml(filters.text1 || "")}" placeholder="Caută autor..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col flex-1 min-w-[160px]">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Titlul</label>
                    <input type="text" id="filter-text2" value="${escapeHtml(filters.text2 || "")}" placeholder="Caută titlu..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
            `;
        },

        readFilters() {
            return {
                suport: document.getElementById("filter-suport")?.value || "Toate",
                gen: document.getElementById("filter-gen")?.value || "Toate",
                an: document.getElementById("filter-an")?.value || "Toate",
                text1: (document.getElementById("filter-text1")?.value || "").trim().toLowerCase(),
                text2: (document.getElementById("filter-text2")?.value || "").trim().toLowerCase()
            };
        },

        matchesFilter(item, filters) {
            if (filters.suport && filters.suport !== "Toate" && item.suport_fizic !== filters.suport) return false;
            if (filters.gen && filters.gen !== "Toate" && item.gen_tematic !== filters.gen) return false;
            if (filters.an && filters.an !== "Toate" && item.an !== filters.an) return false;
            if (filters.text1 && !(item.autor || "").toLowerCase().includes(filters.text1)) return false;
            if (filters.text2 && !(item.titlu || "").toLowerCase().includes(filters.text2)) return false;
            return true;
        },

        buildTableHeaderUI(headerRow, admin) {
            const actionsHtml = admin ? `<th class="p-3 text-center w-20">Acțiuni</th>` : "";
            headerRow.innerHTML = `
                <th class="p-3 sortable" onclick="handleHeaderSort('autor')">Autor ${getSortIndicator("autor")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('titlu')">Titlul ${getSortIndicator("titlu")}</th>
                <th class="p-3 sortable" onclick="handleHeaderSort('gen_tematic')">Gen tematic ${getSortIndicator("gen_tematic")}</th>
                <th class="p-3 sortable w-36" onclick="handleHeaderSort('suport_fizic')">Suport fizic ${getSortIndicator("suport_fizic")}</th>
                <th class="p-3 sortable w-28" onclick="handleHeaderSort('an')">Anul apariției ${getSortIndicator("an")}</th>
                <th class="p-3 text-center w-28">Vezi detalii</th>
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
                <td class="p-3 text-xs text-gray-400">${escapeHtml(item.gen_tematic || "-")}</td>
                <td class="p-3 text-xs text-gray-300">${escapeHtml(item.suport_fizic || "-")}</td>
                <td class="p-3 text-xs text-gray-400 font-mono">${escapeHtml(item.an || "-")}</td>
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
                <span class="text-[10px] bg-blue-900/50 text-blue-300 px-2 py-0.5 rounded border border-blue-800 font-semibold">${escapeHtml(item.suport_fizic || "Tipărite pe hârtie")}</span>
                ${item.gen_tematic ? `<span class="text-[10px] bg-gray-800 text-gray-200 px-2 py-0.5 rounded font-semibold">${escapeHtml(item.gen_tematic)}</span>` : ""}
                ${item.an ? `<span class="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded font-mono">${escapeHtml(item.an)}</span>` : ""}
            `;

            const metaHTML = `
                ${item.editura ? `<p class="truncate"><span class="text-gray-500">Editura:</span> ${escapeHtml(item.editura)}</p>` : ""}
                ${item.nr_pagini ? `<p class="truncate"><span class="text-gray-500">Pagini:</span> ${escapeHtml(item.nr_pagini)}</p>` : ""}
            `;

            const footerHTML = `<span class="font-mono text-[10px] text-blue-400 font-bold">${escapeHtml(item.cod || "")}</span>`;

            return buildMediaCardHTML({
                originalIndex,
                admin,
                isSquare: false,
                imgUrl: item.url_img,
                title: item.titlu,
                subtitle: item.autor || "",
                badgesHTML,
                metaHTML,
                footerHTML
            });
        },

        generateFormFieldsHTML(container) {
            const genDatalistOptions = getCartiGenresList()
                .map(g => `<option value="${escapeHtml(g)}"></option>`)
                .join("");

            container.innerHTML = `
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Cod Element *</label>
                        <input type="text" id="form-cod" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col sm:col-span-2">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Autor *</label>
                        <input type="text" id="form-autor" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Titlul *</label>
                    <input type="text" id="form-titlu" required class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Anul apariției</label>
                        <input type="text" id="form-an" maxlength="15" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Editura</label>
                        <input type="text" id="form-editura" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Ediția</label>
                        <input type="text" id="form-editie" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nr. pagini</label>
                        <input type="number" min="1" step="1" id="form-nrpagini" placeholder="ex: 320" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Suport fizic</label>
                        <select id="form-suport" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                            ${buildSelectOptionsHTML(SUPORT_FIZIC_OPTIONS, SUPORT_FIZIC_OPTIONS[0], false)}
                        </select>
                    </div>
                    <div class="flex flex-col">
                        <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Gen tematic</label>
                        <input type="text" id="form-gentematic" list="carti-gen-list" placeholder="Alege sau scrie..." class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                        <datalist id="carti-gen-list">${genDatalistOptions}</datalist>
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Observații</label>
                    <input type="text" id="form-observatii" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500">
                </div>
                <div class="flex flex-col">
                    <label class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Link copertă</label>
                    <input type="url" id="form-url-img" oninput="updateImagePreview(this.value)" placeholder="https://... sau încarcă poză din dreapta" class="w-full px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500">
                </div>
            `;
        },

        fillFormValues(item) {
            document.getElementById("form-cod").value = item.cod || "";
            document.getElementById("form-autor").value = item.autor || "";
            document.getElementById("form-titlu").value = item.titlu || "";
            document.getElementById("form-an").value = item.an || "";
            document.getElementById("form-editura").value = item.editura || "";
            document.getElementById("form-editie").value = item.editie || "";
            document.getElementById("form-nrpagini").value = item.nr_pagini || "";
            document.getElementById("form-suport").value = item.suport_fizic || SUPORT_FIZIC_OPTIONS[0];
            document.getElementById("form-gentematic").value = item.gen_tematic || "";
            document.getElementById("form-observatii").value = item.observatii || "";
            document.getElementById("form-url-img").value = item.url_img || "";
            updateImagePreview(item.url_img || "");
        },

        collectFormData(cod) {
            const autor = document.getElementById("form-autor").value.trim();
            const titlu = document.getElementById("form-titlu").value.trim();
            if (!autor || !titlu) {
                return { error: "Câmpurile Autor și Titlul sunt obligatorii!" };
            }

            const rawImg = cleanTextOrNull(document.getElementById("form-url-img").value);
            if (rawImg && !safeExternalUrl(rawImg)) {
                return { error: "Link copertă trebuie să înceapă cu http:// sau https:// (sau să fie lăsat gol)." };
            }

            const rawPagini = document.getElementById("form-nrpagini").value.trim();
            let nrPagini = null;
            if (rawPagini !== "" && rawPagini !== "-") {
                nrPagini = cleanPositiveIntOrNull(rawPagini);
                if (!nrPagini) {
                    return { error: "Numărul de pagini trebuie să fie un număr întreg pozitiv (sau lăsat gol)." };
                }
            }

            return {
                item: {
                    cod,
                    autor,
                    titlu,
                    an: cleanYearOrNull(document.getElementById("form-an").value),
                    editura: cleanTextOrNull(document.getElementById("form-editura").value),
                    editie: cleanTextOrNull(document.getElementById("form-editie").value),
                    nr_pagini: nrPagini,
                    suport_fizic: document.getElementById("form-suport").value,
                    gen_tematic: cleanTextOrNull(document.getElementById("form-gentematic").value),
                    observatii: cleanTextOrNull(document.getElementById("form-observatii").value),
                    url_img: rawImg
                }
            };
        },

        excelHintHTML: `Structură coloane Excel (separate prin Tab): <span class="font-mono text-blue-300">Autor — Titlul — Anul apariției — Editura — Ediția — Nr. pagini — Suport fizic — Gen tematic — Observații — Link copertă</span>`,
        excelPlaceholder: "Lipește rândurile copiate din Excel aici (Autor [Tab] Titlul [Tab] An [Tab] Editura...)...",

        parseExcelRows(lines, existingList) {
            let maxNum = 0;
            (existingList || []).forEach(c => {
                if (c.cod && c.cod.startsWith("C26-")) {
                    const num = parseInt(c.cod.slice(4), 10);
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
                    cod: "C26-" + String(maxNum).padStart(3, "0"),
                    autor,
                    titlu,
                    an: cleanYearOrNull(col[2]),
                    editura: cleanTextOrNull(col[3]),
                    editie: cleanTextOrNull(col[4]),
                    nr_pagini: cleanPositiveIntOrNull(col[5]),
                    suport_fizic: matchOption(col[6], SUPORT_FIZIC_OPTIONS, SUPORT_FIZIC_OPTIONS[0]),
                    gen_tematic: cleanTextOrNull(col[7]),
                    observatii: cleanTextOrNull(col[8]),
                    url_img: safeExternalUrl(col[9])
                });
            });

            return { items, skipped };
        },

        renderDetailsHTML(item) {
            return `
                <div class="flex flex-wrap items-center gap-2 mb-2">
                    <span class="font-mono text-xs bg-gray-900 text-blue-400 px-2.5 py-0.5 rounded border border-gray-700 font-bold">${escapeHtml(item.cod)}</span>
                    <span class="text-xs bg-blue-900/60 text-blue-300 px-2.5 py-0.5 rounded border border-blue-800 font-semibold">${escapeHtml(item.suport_fizic || "Tipărite pe hârtie")}</span>
                    ${item.gen_tematic ? `<span class="text-xs bg-gray-700 text-gray-200 px-2.5 py-0.5 rounded font-semibold">${escapeHtml(item.gen_tematic)}</span>` : ""}
                    ${item.an ? `<span class="text-xs bg-gray-900 text-gray-300 px-2.5 py-0.5 rounded border border-gray-700 font-mono">${escapeHtml(item.an)}</span>` : ""}
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-gray-900/50 p-4 rounded-xl border border-gray-700/60">
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Autor</span><span class="text-white font-semibold">${escapeHtml(item.autor || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Editura</span><span class="text-gray-200">${escapeHtml(item.editura || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Ediția</span><span class="text-gray-200">${escapeHtml(item.editie || "-")}</span></div>
                    <div><span class="text-[11px] uppercase text-gray-400 font-bold block">Nr. pagini</span><span class="text-gray-200 font-mono">${item.nr_pagini ? escapeHtml(item.nr_pagini) : "-"}</span></div>
                    <div class="sm:col-span-2"><span class="text-[11px] uppercase text-gray-400 font-bold block">Observații</span><span class="text-gray-200 italic">${escapeHtml(item.observatii || "-")}</span></div>
                </div>
            `;
        }
    };
})();
