(() => {
  "use strict";

  const elements = window.ELEMENTS;
  const table = document.querySelector("#periodic-table");
  const legend = document.querySelector("#legend");
  const search = document.querySelector("#element-search");
  const resultStatus = document.querySelector("#result-status");
  const drawer = document.querySelector("#element-drawer");
  const backdrop = document.querySelector("#drawer-backdrop");
  const closeButton = document.querySelector("#drawer-close");

  const categories = {
    nonmetal: { label: "Não metal", color: "var(--nonmetal)" },
    "noble-gas": { label: "Gás nobre", color: "var(--noble-gas)" },
    "alkali-metal": { label: "Metal alcalino", color: "var(--alkali-metal)" },
    "alkaline-earth-metal": { label: "Alcalino-terroso", color: "var(--alkaline-earth-metal)" },
    metalloid: { label: "Semimetal", color: "var(--metalloid)" },
    halogen: { label: "Halogênio", color: "var(--halogen)" },
    "transition-metal": { label: "Metal de transição", color: "var(--transition-metal)" },
    "post-transition-metal": { label: "Metal pós-transição", color: "var(--post-transition-metal)" },
    lanthanide: { label: "Lantanídeo", color: "var(--lanthanide)" },
    actinide: { label: "Actinídeo", color: "var(--actinide)" },
  };

  const states = {
    Gas: "Gasoso",
    Liquid: "Líquido",
    Solid: "Sólido",
    "Expected to be a Solid": "Sólido (previsto)",
    "Expected to be a Gas": "Gasoso (previsto)",
  };

  const positions = new Map();
  const placeRange = (start, end, period, firstGroup) => {
    for (let z = start; z <= end; z += 1) positions.set(z, { period, group: firstGroup + z - start });
  };

  positions.set(1, { period: 1, group: 1 });
  positions.set(2, { period: 1, group: 18 });
  placeRange(3, 4, 2, 1); placeRange(5, 10, 2, 13);
  placeRange(11, 12, 3, 1); placeRange(13, 18, 3, 13);
  placeRange(19, 36, 4, 1);
  placeRange(37, 54, 5, 1);
  placeRange(55, 56, 6, 1); placeRange(72, 86, 6, 4);
  placeRange(87, 88, 7, 1); placeRange(104, 118, 7, 4);
  for (let z = 57; z <= 71; z += 1) positions.set(z, { period: 6, group: null, series: 1, index: z - 57 });
  for (let z = 89; z <= 103; z += 1) positions.set(z, { period: 7, group: null, series: 2, index: z - 89 });

  elements.forEach((element) => Object.assign(element, positions.get(element.atomicNumber)));

  let activeCategory = null;
  let lastFocusedElement = null;

  const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const ptNumber = (value, maximumFractionDigits = 6) => {
    if (value === "" || value == null) return "Não disponível";
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return value;
    return numeric.toLocaleString("pt-BR", { maximumFractionDigits });
  };
  const temperature = (value) => {
    if (value === "" || value == null) return "Não disponível";
    const kelvin = Number(value);
    return `${ptNumber(kelvin, 2)} K · ${ptNumber(kelvin - 273.15, 2)} °C`;
  };
  const discovery = (value) => value === "Ancient" ? "Conhecido desde a Antiguidade" : value || "Não disponível";
  const groupLabel = (element) => element.group ?? "Série f";
  const superscriptConfiguration = (value) => value
    .replace(/\(predicted\)/gi, "(prevista)")
    .replace(/\(calculated\)/gi, "(calculada)")
    .replace(/([spdf])(\d+)/g, (_, orbital, digits) => orbital + digits.replace(/[0-9]/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[digit]));

  function addAxisLabels() {
    for (let group = 1; group <= 18; group += 1) {
      const label = document.createElement("span");
      label.className = "axis-label";
      label.textContent = group;
      label.style.gridColumn = String(group + 1);
      label.style.gridRow = "1";
      table.append(label);
    }
    for (let period = 1; period <= 7; period += 1) {
      const label = document.createElement("span");
      label.className = "axis-label";
      label.textContent = period;
      label.style.gridColumn = "1";
      label.style.gridRow = String(period + 1);
      table.append(label);
    }
    [
      { text: "Lantanídeos", row: 10 },
      { text: "Actinídeos", row: 11 },
    ].forEach(({ text, row }) => {
      const label = document.createElement("span");
      label.className = "series-label";
      label.textContent = text;
      label.style.gridColumn = "1 / 4";
      label.style.gridRow = String(row);
      table.append(label);
    });
  }

  function addSeriesPlaceholder(period, category, range) {
    const placeholder = document.createElement("div");
    placeholder.className = "series-placeholder";
    placeholder.dataset.category = category;
    placeholder.style.gridColumn = "4";
    placeholder.style.gridRow = String(period + 1);
    placeholder.innerHTML = `<strong>${range}</strong><span>↓</span>`;
    placeholder.setAttribute("aria-hidden", "true");
    table.append(placeholder);
  }

  function createElementTile(element) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "element";
    button.dataset.atomicNumber = String(element.atomicNumber);
    button.dataset.category = element.category;
    button.setAttribute("aria-label", `${element.name}, símbolo ${element.symbol}, número atômico ${element.atomicNumber}`);
    button.innerHTML = `
      <span class="element-number">${element.atomicNumber}</span>
      <strong class="element-symbol">${element.symbol}</strong>
      <span class="element-name">${element.name}</span>
      <span class="element-mass">${element.atomicMass}</span>
    `;

    if (element.series) {
      button.style.gridColumn = String(element.index + 4);
      button.style.gridRow = String(element.series + 9);
    } else {
      button.style.gridColumn = String(element.group + 1);
      button.style.gridRow = String(element.period + 1);
    }

    button.addEventListener("click", () => openDetails(element, button));
    table.append(button);
  }

  function renderLegend() {
    Object.entries(categories).forEach(([key, category]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "legend-button";
      button.dataset.filter = key;
      button.style.setProperty("--category-color", category.color);
      button.textContent = category.label;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        activeCategory = activeCategory === key ? null : key;
        document.querySelectorAll(".legend-button").forEach((item) => {
          const active = item.dataset.filter === activeCategory;
          item.classList.toggle("active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        applyFilters();
      });
      legend.append(button);
    });
  }

  function applyFilters() {
    const query = normalize(search.value);
    let matches = 0;
    document.querySelectorAll(".element").forEach((tile) => {
      const element = elements[Number(tile.dataset.atomicNumber) - 1];
      const searchMatch = !query || [element.name, element.symbol, element.atomicNumber, element.englishName]
        .some((value) => normalize(value).includes(query));
      const categoryMatch = !activeCategory || element.category === activeCategory;
      const match = searchMatch && categoryMatch;
      tile.classList.toggle("filtered-out", !match);
      tile.tabIndex = match ? 0 : -1;
      if (match) matches += 1;
    });

    const filterText = activeCategory ? ` em ${categories[activeCategory].label.toLowerCase()}` : "";
    resultStatus.textContent = matches === 118
      ? "Mostrando todos os 118 elementos"
      : `${matches} ${matches === 1 ? "elemento encontrado" : "elementos encontrados"}${filterText}`;
    const total = document.querySelector("#element-total");
    if (total) total.textContent = String(matches);
  }

  function property(label, value) {
    return `<div class="property"><dt>${label}</dt><dd>${value || "Não disponível"}</dd></div>`;
  }

  function openDetails(element, trigger) {
    lastFocusedElement = trigger;
    document.querySelectorAll(".element.selected").forEach((tile) => tile.classList.remove("selected"));
    trigger.classList.add("selected");
    drawer.dataset.category = element.category;
    document.querySelector("#detail-symbol").textContent = element.symbol;
    document.querySelector("#detail-number").textContent = `Elemento ${element.atomicNumber}`;
    document.querySelector("#detail-name").textContent = element.name;
    document.querySelector("#detail-category").textContent = categories[element.category].label;
    document.querySelector("#detail-state").textContent = states[element.standardState] || element.standardState || "Não determinado";
    document.querySelector("#detail-summary").textContent = `Cada átomo de ${element.name.toLowerCase()} possui ${element.atomicNumber} prótons. Ele pertence ao período ${element.period}${element.group ? ` e ao grupo ${element.group}` : " e à série interna do bloco f"}, sendo classificado como ${categories[element.category].label.toLowerCase()}.`;
    document.querySelector("#property-grid").innerHTML = [
      property("Massa atômica", `${element.atomicMass} u`),
      property("Grupo / período", `${groupLabel(element)} / ${element.period}`),
      property("Eletronegatividade", ptNumber(element.electronegativity, 3)),
      property("Raio atômico", element.atomicRadius ? `${ptNumber(element.atomicRadius, 2)} pm` : "Não disponível"),
      property("1ª energia de ionização", element.ionizationEnergy ? `${ptNumber(element.ionizationEnergy, 3)} eV` : "Não disponível"),
      property("Estados de oxidação", element.oxidationStates || "Não disponível"),
      property("Ponto de fusão", temperature(element.meltingPoint)),
      property("Ponto de ebulição", temperature(element.boilingPoint)),
      property("Densidade", element.density ? `${ptNumber(element.density, 8)} g/cm³` : "Não disponível"),
      property("Descoberta", discovery(element.yearDiscovered)),
    ].join("");
    document.querySelector("#detail-configuration").textContent = superscriptConfiguration(element.electronConfiguration || "Não disponível");

    drawer.classList.add("open");
    backdrop.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    history.replaceState(null, "", `#${element.symbol.toLowerCase()}`);
    closeButton.focus({ preventScroll: true });
  }

  function closeDetails({ restoreFocus = true } = {}) {
    if (!drawer.classList.contains("open")) return;
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    document.querySelectorAll(".element.selected").forEach((tile) => tile.classList.remove("selected"));
    history.replaceState(null, "", `${location.pathname}${location.search}`);
    if (restoreFocus && lastFocusedElement) lastFocusedElement.focus({ preventScroll: true });
  }

  addAxisLabels();
  addSeriesPlaceholder(6, "lanthanide", "57–71");
  addSeriesPlaceholder(7, "actinide", "89–103");
  elements.forEach(createElementTile);
  renderLegend();
  applyFilters();

  search.addEventListener("input", applyFilters);
  closeButton.addEventListener("click", () => closeDetails());
  backdrop.addEventListener("click", () => closeDetails());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDetails();
    if (event.key === "/" && document.activeElement !== search && !drawer.classList.contains("open")) {
      event.preventDefault();
      search.focus();
    }
    if (event.key === "Tab" && drawer.classList.contains("open")) {
      event.preventDefault();
      closeButton.focus();
    }
  });

  const requestedSymbol = location.hash.slice(1).toLowerCase();
  if (requestedSymbol) {
    const requestedElement = elements.find((element) => element.symbol.toLowerCase() === requestedSymbol);
    const tile = requestedElement && document.querySelector(`[data-atomic-number="${requestedElement.atomicNumber}"]`);
    if (requestedElement && tile) openDetails(requestedElement, tile);
  }
})();
