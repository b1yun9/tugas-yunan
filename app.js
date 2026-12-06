(() => {
  "use strict";

  const STORAGE_KEY = "lab_yunan_inventory_v1";
  const JSON_URL = "./data.json";

  const DEFAULT_LAB_INFO = {
    namaLab: "Lab - Yunan",
    jurusan: "Teknik Komputer dan Jaringan (TKJ)",
    pengelola: "Hudsanindra Yunanto",
    kelas: "12 TKJ 2",
    absen: "15"
  };

  const CATEGORY_ICONS = {
    Router: "fa-solid fa-diagram-project",
    Switch: "fa-solid fa-network-wired",
    "Wireless / AP": "fa-solid fa-wifi",
    Server: "fa-solid fa-server",
    "PC & Client": "fa-solid fa-desktop",
    "Alat Ukur & FO": "fa-solid fa-wave-square",
    Perkakas: "fa-solid fa-toolbox",
    Lainnya: "fa-solid fa-microchip"
  };

  const CONDITION_META = {
    Baik: {
      cardClass: "status-baik",
      badgeClass: "badge-baik",
      icon: "fa-solid fa-circle-check",
      order: 1
    },
    "Perlu Perawatan": {
      cardClass: "status-perawatan",
      badgeClass: "badge-perawatan",
      icon: "fa-solid fa-screwdriver-wrench",
      order: 2
    },
    Rusak: {
      cardClass: "status-rusak",
      badgeClass: "badge-rusak",
      icon: "fa-solid fa-circle-xmark",
      order: 3
    }
  };

  const state = {
    lab: { ...DEFAULT_LAB_INFO },
    devices: [],
    statsMode: "items", // "items" | "units"
    searchQuery: "",
    categoryFilter: "ALL",
    conditionFilter: "ALL",
    sortBy: "newest",
    confirmCallback: null
  };

  // DOM Elements
  const dom = {
    hamburgerBtn: document.getElementById("hamburgerBtn"),
    headerNav: document.getElementById("headerNav"),
    btnAddDevice: document.getElementById("btnAddDevice"),
    btnExportJson: document.getElementById("btnExportJson"),
    btnImportJson: document.getElementById("btnImportJson"),
    importJsonInput: document.getElementById("importJsonInput"),
    btnResetData: document.getElementById("btnResetData"),

    labNameLabel: document.getElementById("labNameLabel"),
    ownerLabel: document.getElementById("ownerLabel"),
    classLabel: document.getElementById("classLabel"),
    totalItemsCount: document.getElementById("totalItemsCount"),
    totalUnitsCount: document.getElementById("totalUnitsCount"),

    modeBtns: document.querySelectorAll(".mode-btn"),
    healthRatioLabel: document.getElementById("healthRatioLabel"),
    stackedBaik: document.getElementById("stackedBaik"),
    stackedPerawatan: document.getElementById("stackedPerawatan"),
    stackedRusak: document.getElementById("stackedRusak"),
    barBaik: document.getElementById("barBaik"),
    barPerawatan: document.getElementById("barPerawatan"),
    barRusak: document.getElementById("barRusak"),
    pctBaik: document.getElementById("pctBaik"),
    pctPerawatan: document.getElementById("pctPerawatan"),
    pctRusak: document.getElementById("pctRusak"),
    countBaik: document.getElementById("countBaik"),
    countPerawatan: document.getElementById("countPerawatan"),
    countRusak: document.getElementById("countRusak"),

    searchInput: document.getElementById("searchInput"),
    categoryFilter: document.getElementById("categoryFilter"),
    sortSelect: document.getElementById("sortSelect"),
    pillBtns: document.querySelectorAll(".pill-btn"),
    pillAllCount: document.getElementById("pillAllCount"),
    pillBaikCount: document.getElementById("pillBaikCount"),
    pillPerawatanCount: document.getElementById("pillPerawatanCount"),
    pillRusakCount: document.getElementById("pillRusakCount"),
    resultCountLabel: document.getElementById("resultCountLabel"),

    deviceGrid: document.getElementById("deviceGrid"),
    emptyState: document.getElementById("emptyState"),
    btnResetFilters: document.getElementById("btnResetFilters"),

    deviceModal: document.getElementById("deviceModal"),
    modalTitle: document.getElementById("modalTitle"),
    deviceForm: document.getElementById("deviceForm"),
    deviceIdInput: document.getElementById("deviceIdInput"),
    deviceNameInput: document.getElementById("deviceNameInput"),
    deviceCategoryInput: document.getElementById("deviceCategoryInput"),
    deviceQtyInput: document.getElementById("deviceQtyInput"),
    deviceNotesInput: document.getElementById("deviceNotesInput"),
    nameError: document.getElementById("nameError"),
    categoryError: document.getElementById("categoryError"),
    qtyError: document.getElementById("qtyError"),
    btnCloseModal: document.getElementById("btnCloseModal"),
    btnCancelModal: document.getElementById("btnCancelModal"),

    confirmModal: document.getElementById("confirmModal"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    btnCloseConfirm: document.getElementById("btnCloseConfirm"),
    btnCancelConfirm: document.getElementById("btnCancelConfirm"),
    btnAcceptConfirm: document.getElementById("btnAcceptConfirm"),

    toastContainer: document.getElementById("toastContainer"),

    pageLoader: document.getElementById("pageLoader"),
    loaderStatus: document.getElementById("loaderStatus"),
    loaderProgressFill: document.getElementById("loaderProgressFill"),
    loaderPercent: document.getElementById("loaderPercent")
  };

  /* ========================================================================
     Initialization & Data Loading
     ======================================================================== */

  function runPageLoader(durationMs = 2800) {
    if (!dom.pageLoader) return Promise.resolve();

    const stages = [
      { at: 0, text: "Menyiapkan data inventaris perangkat..." },
      { at: 35, text: "Memuat statistik kondisi Lab - Yunan..." },
      { at: 72, text: "Menata tampilan antarmuka..." },
      { at: 95, text: "Siap digunakan." }
    ];

    return new Promise((resolve) => {
      const start = performance.now();

      function tick(now) {
        const elapsed = now - start;
        const rawProgress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - rawProgress, 2.2);
        const pct = Math.round(eased * 100);

        if (dom.loaderProgressFill) {
          dom.loaderProgressFill.style.width = `${pct}%`;
        }
        if (dom.loaderPercent) {
          dom.loaderPercent.textContent = `${pct}%`;
        }
        if (dom.loaderStatus) {
          for (let i = stages.length - 1; i >= 0; i--) {
            if (pct >= stages[i].at) {
              dom.loaderStatus.textContent = stages[i].text;
              break;
            }
          }
        }

        if (rawProgress < 1) {
          requestAnimationFrame(tick);
        } else {
          resolve();
        }
      }

      requestAnimationFrame(tick);
    });
  }

  function hidePageLoader() {
    if (!dom.pageLoader) {
      document.body.classList.remove("is-loading");
      return;
    }
    dom.pageLoader.classList.add("is-done");
    document.body.classList.remove("is-loading");
    setTimeout(() => {
      dom.pageLoader.remove();
    }, 500);
  }

  async function init() {
    bindEvents();
    await Promise.all([loadInitialData(), runPageLoader(2800)]);
    renderAll();
    hidePageLoader();
  }

  async function loadInitialData() {
    const localRaw = localStorage.getItem(STORAGE_KEY);
      if (localRaw) {
      try {
        const parsed = JSON.parse(localRaw);
        if (parsed && Array.isArray(parsed.perangkat)) {
          state.lab = { ...DEFAULT_LAB_INFO, ...(parsed.lab || {}) };
          state.devices = sanitizeDevices(parsed.perangkat);
          return;
        }
      } catch (err) {
        console.warn("Gagal membaca localStorage, memuat ulang dari data.json:", err);
      }
    }

    await fetchFromJsonFile(false);
  }

  async function fetchFromJsonFile(saveOverride = true) {
    try {
      const response = await fetch(`${JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      state.lab = { ...DEFAULT_LAB_INFO, ...(data.lab || {}) };
      state.devices = sanitizeDevices(Array.isArray(data.perangkat) ? data.perangkat : []);
      if (saveOverride) {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error("Gagal memuat data.json:", error);
      state.devices = [];
      showToast("Tidak dapat memuat data.json. Pastikan web dijalankan via server HTTP.", "error");
    }
  }

  function sanitizeDevices(list) {
    return list
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => {
        const validCondition = CONDITION_META[item.kondisi] ? item.kondisi : "Baik";
        const parsedQty = Number.parseInt(item.jumlah, 10);
        return {
          id: String(item.id || `YN-${String(idx + 1).padStart(3, "0")}`),
          nama: String(item.nama || "Perangkat Tanpa Nama").trim(),
          kategori: String(item.kategori || "Lainnya").trim(),
          kondisi: validCondition,
          jumlah: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1,
          catatan: String(item.catatan || "").trim()
        };
      });
  }

  function persistToLocal() {
    const payload = {
      lab: state.lab,
      perangkat: state.devices
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  /* ========================================================================
     Rendering
     ======================================================================== */

  function renderAll() {
    renderHeaderIdentity();
    renderStats();
    renderPillCounts();
    renderDeviceGrid();
  }

  function renderHeaderIdentity() {
    dom.labNameLabel.textContent = state.lab.namaLab || DEFAULT_LAB_INFO.namaLab;
    dom.ownerLabel.textContent = state.lab.pengelola || DEFAULT_LAB_INFO.pengelola;
    dom.classLabel.textContent = `${state.lab.kelas || DEFAULT_LAB_INFO.kelas} / No. ${
      state.lab.absen || DEFAULT_LAB_INFO.absen
    }`;

    const totalItems = state.devices.length;
    const totalUnits = state.devices.reduce((sum, item) => sum + item.jumlah, 0);
    dom.totalItemsCount.textContent = String(totalItems);
    dom.totalUnitsCount.textContent = String(totalUnits);
  }

  function renderStats() {
    const useUnits = state.statsMode === "units";
    const weightOf = (d) => (useUnits ? d.jumlah : 1);

    let total = 0;
    let baik = 0;
    let perawatan = 0;
    let rusak = 0;

    for (const device of state.devices) {
      const w = weightOf(device);
      total += w;
      if (device.kondisi === "Baik") baik += w;
      else if (device.kondisi === "Perlu Perawatan") perawatan += w;
      else rusak += w;
    }

    const pctBaik = total > 0 ? (baik / total) * 100 : 0;
    const pctPerawatan = total > 0 ? (perawatan / total) * 100 : 0;
    const pctRusak = total > 0 ? (rusak / total) * 100 : 0;
    const pctBermasalah = total > 0 ? ((perawatan + rusak) / total) * 100 : 0;

    const unitLabel = useUnits ? "unit" : "alat";

    dom.stackedBaik.style.width = `${pctBaik.toFixed(1)}%`;
    dom.stackedPerawatan.style.width = `${pctPerawatan.toFixed(1)}%`;
    dom.stackedRusak.style.width = `${pctRusak.toFixed(1)}%`;

    dom.barBaik.style.width = `${pctBaik.toFixed(1)}%`;
    dom.barPerawatan.style.width = `${pctPerawatan.toFixed(1)}%`;
    dom.barRusak.style.width = `${pctRusak.toFixed(1)}%`;

    dom.pctBaik.textContent = `${Math.round(pctBaik)}%`;
    dom.pctPerawatan.textContent = `${Math.round(pctPerawatan)}%`;
    dom.pctRusak.textContent = `${Math.round(pctRusak)}%`;

    dom.countBaik.textContent = `(${baik} ${unitLabel})`;
    dom.countPerawatan.textContent = `(${perawatan} ${unitLabel})`;
    dom.countRusak.textContent = `(${rusak} ${unitLabel})`;

    dom.healthRatioLabel.textContent = `${Math.round(pctBaik)}% Baik \u2022 ${Math.round(
      pctBermasalah
    )}% Bermasalah`;
  }

  function renderPillCounts() {
    const counts = {
      ALL: state.devices.length,
      Baik: 0,
      "Perlu Perawatan": 0,
      Rusak: 0
    };

    for (const item of state.devices) {
      if (counts[item.kondisi] !== undefined) {
        counts[item.kondisi] += 1;
      }
    }

    dom.pillAllCount.textContent = String(counts.ALL);
    dom.pillBaikCount.textContent = String(counts.Baik);
    dom.pillPerawatanCount.textContent = String(counts["Perlu Perawatan"]);
    dom.pillRusakCount.textContent = String(counts.Rusak);
  }

  function getFilteredAndSortedDevices() {
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.devices.filter((item) => {
      const matchCategory =
        state.categoryFilter === "ALL" || item.kategori === state.categoryFilter;
      const matchCondition =
        state.conditionFilter === "ALL" || item.kondisi === state.conditionFilter;
      const matchQuery =
        q === "" ||
        item.nama.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.catatan.toLowerCase().includes(q);

      return matchCategory && matchCondition && matchQuery;
    });

    if (state.sortBy === "newest") {
      return filtered;
    }

    filtered.sort((a, b) => {
      switch (state.sortBy) {
        case "name-asc":
          return a.nama.localeCompare(b.nama, "id");
        case "units-desc":
          return b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id");
        case "condition": {
          const orderA = CONDITION_META[a.kondisi]?.order ?? 9;
          const orderB = CONDITION_META[b.kondisi]?.order ?? 9;
          return orderA - orderB || a.nama.localeCompare(b.nama, "id");
        }
        case "id-asc":
        default:
          return a.id.localeCompare(b.id, "id", { numeric: true });
      }
    });

    return filtered;
  }

  function renderDeviceGrid() {
    const items = getFilteredAndSortedDevices();
    dom.resultCountLabel.textContent = `Menampilkan ${items.length} dari ${state.devices.length} perangkat`;

    dom.deviceGrid.innerHTML = "";

    if (items.length === 0) {
      dom.emptyState.classList.remove("hidden");
      return;
    }

    dom.emptyState.classList.add("hidden");
    const fragment = document.createDocumentFragment();

    for (const item of items) {
      fragment.appendChild(createDeviceCard(item));
    }

    dom.deviceGrid.appendChild(fragment);
  }

  function createDeviceCard(item) {
    const condMeta = CONDITION_META[item.kondisi] || CONDITION_META.Baik;
    const catIcon = CATEGORY_ICONS[item.kategori] || CATEGORY_ICONS.Lainnya;

    const card = document.createElement("article");
    card.className = `device-card ${condMeta.cardClass}`;
    card.dataset.id = item.id;

    card.innerHTML = `
      <div>
        <div class="card-top">
          <span class="asset-id">${escapeHtml(item.id)}</span>
          <span class="status-badge ${condMeta.badgeClass}">
            <i class="${condMeta.icon}" aria-hidden="true"></i>
            <span>${escapeHtml(item.kondisi)}</span>
          </span>
        </div>

        <div class="card-body">
          <h3 class="card-title">${escapeHtml(item.nama)}</h3>

          <div class="card-meta-row">
            <span class="category-chip">
              <i class="${catIcon}" aria-hidden="true"></i>
              <span>${escapeHtml(item.kategori)}</span>
            </span>
            <span class="unit-badge">
              <i class="fa-solid fa-cubes" aria-hidden="true"></i>
              <span>${item.jumlah} Unit</span>
            </span>
          </div>

          <p class="card-notes">${
            item.catatan
              ? escapeHtml(item.catatan)
              : "Tidak ada catatan tambahan untuk perangkat ini."
          }</p>
        </div>
      </div>

      <div class="card-footer">
        <button type="button" class="card-action-btn btn-edit" data-action="edit" data-id="${escapeHtml(
          item.id
        )}">
          <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
          <span>Edit</span>
        </button>
        <button type="button" class="card-action-btn btn-delete" data-action="delete" data-id="${escapeHtml(
          item.id
        )}">
          <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
          <span>Hapus</span>
        </button>
      </div>
    `;

    return card;
  }

  /* ========================================================================
     Modal Tambah / Edit & Konfirmasi
     ======================================================================== */

  function openModal(modalEl) {
    modalEl.classList.remove("hidden", "is-closing");
    void modalEl.offsetWidth;
    modalEl.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl, onAfterClose) {
    if (modalEl.classList.contains("hidden") || modalEl.classList.contains("is-closing")) {
      return;
    }
    modalEl.classList.remove("is-open");
    modalEl.classList.add("is-closing");

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      modalEl.classList.remove("is-closing");
      modalEl.classList.add("hidden");
      document.body.style.overflow = "";
      if (typeof onAfterClose === "function") onAfterClose();
    };

    modalEl.addEventListener("animationend", finish, { once: true });
    setTimeout(finish, 230);
  }

  function openDeviceModal(deviceId = null) {
    clearFormErrors();
    dom.deviceForm.reset();

    if (deviceId) {
      const target = state.devices.find((d) => d.id === deviceId);
      if (!target) return;

      dom.modalTitle.textContent = `Edit Perangkat (${target.id})`;
      dom.deviceIdInput.value = target.id;
      dom.deviceNameInput.value = target.nama;
      dom.deviceCategoryInput.value = target.kategori;
      dom.deviceQtyInput.value = String(target.jumlah);
      dom.deviceNotesInput.value = target.catatan;

      const radio = dom.deviceForm.querySelector(
        `input[name="deviceCondition"][value="${CSS.escape(target.kondisi)}"]`
      );
      if (radio) radio.checked = true;
    } else {
      dom.modalTitle.textContent = "Tambah Perangkat Baru";
      dom.deviceIdInput.value = "";
      dom.deviceQtyInput.value = "1";
      const defaultRadio = dom.deviceForm.querySelector(
        'input[name="deviceCondition"][value="Baik"]'
      );
      if (defaultRadio) defaultRadio.checked = true;
    }

    openModal(dom.deviceModal);
    setTimeout(() => dom.deviceNameInput.focus(), 80);
  }

  function closeDeviceModal() {
    closeModal(dom.deviceModal);
  }

  function clearFormErrors() {
    dom.nameError.classList.add("hidden");
    dom.categoryError.classList.add("hidden");
    dom.qtyError.classList.add("hidden");
  }

  function generateNextAssetId() {
    let maxNum = 0;
    for (const item of state.devices) {
      const match = /^YN-(\d+)$/i.exec(item.id);
      if (match) {
        const num = Number.parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    return `YN-${String(maxNum + 1).padStart(3, "0")}`;
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearFormErrors();

    const id = dom.deviceIdInput.value.trim();
    const nama = dom.deviceNameInput.value.trim();
    const kategori = dom.deviceCategoryInput.value.trim();
    const jumlah = Number.parseInt(dom.deviceQtyInput.value, 10);
    const kondisiInput = dom.deviceForm.querySelector(
      'input[name="deviceCondition"]:checked'
    );
    const kondisi = kondisiInput ? kondisiInput.value : "Baik";
    const catatan = dom.deviceNotesInput.value.trim();

    let isValid = true;

    if (!nama) {
      dom.nameError.classList.remove("hidden");
      isValid = false;
    }
    if (!kategori) {
      dom.categoryError.classList.remove("hidden");
      isValid = false;
    }
    if (!Number.isFinite(jumlah) || jumlah < 1) {
      dom.qtyError.classList.remove("hidden");
      isValid = false;
    }

    if (!isValid) {
      showToast("Mohon lengkapi nama alat, kategori, dan jumlah unit dengan benar.", "error");
      return;
    }

    if (id) {
      const idx = state.devices.findIndex((d) => d.id === id);
      if (idx !== -1) {
        state.devices[idx] = { id, nama, kategori, kondisi, jumlah, catatan };
        showToast(`Data "${nama}" berhasil diperbarui.`, "success");
      }
    } else {
      const newId = generateNextAssetId();
      state.devices.unshift({
        id: newId,
        nama,
        kategori,
        kondisi,
        jumlah,
        catatan
      });
      state.sortBy = "newest";
      dom.sortSelect.value = "newest";
      showToast(`Perangkat "${nama}" (${newId}) berhasil ditambahkan.`, "success");
    }

    persistToLocal();
    closeDeviceModal();
    renderAll();
  }

  function openConfirmModal({ title, message, onConfirm }) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    state.confirmCallback = onConfirm;
    openModal(dom.confirmModal);
  }

  function closeConfirmModal() {
    closeModal(dom.confirmModal, () => {
      state.confirmCallback = null;
    });
  }

  /* ========================================================================
     JSON Export, Import, and Reset
     ======================================================================== */

  function buildFormattedPayload() {
    const sortedDevices = [...state.devices]
      .sort((a, b) => a.id.localeCompare(b.id, "id", { numeric: true }))
      .map((item) => ({
        id: item.id,
        nama: item.nama,
        kategori: item.kategori,
        kondisi: item.kondisi,
        jumlah: item.jumlah,
        catatan: item.catatan
      }));

    return {
      lab: {
        namaLab: state.lab.namaLab || DEFAULT_LAB_INFO.namaLab,
        jurusan: state.lab.jurusan || DEFAULT_LAB_INFO.jurusan,
        pengelola: state.lab.pengelola || DEFAULT_LAB_INFO.pengelola,
        kelas: state.lab.kelas || DEFAULT_LAB_INFO.kelas,
        absen: state.lab.absen || DEFAULT_LAB_INFO.absen
      },
      perangkat: sortedDevices
    };
  }

  function exportToJson() {
    const exportPayload = buildFormattedPayload();
    const formattedJson = `${JSON.stringify(exportPayload, null, 2)}\n`;
    const blob = new Blob([formattedJson], {
      type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(
      `File data.json berhasil diunduh dengan format rapi (${exportPayload.perangkat.length} perangkat).`,
      "success"
    );
  }

  function handleImportJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.perangkat)
          ? parsed.perangkat
          : null;

        if (!rawList || rawList.length === 0) {
          throw new Error("Data perangkat kosong atau format JSON tidak sesuai.");
        }

        const hasValidDevice = rawList.some(
          (item) => item && typeof item === "object" && String(item.nama || "").trim() !== ""
        );
        if (!hasValidDevice) {
          throw new Error("Struktur item perangkat tidak valid.");
        }

        if (parsed && !Array.isArray(parsed) && parsed.lab && typeof parsed.lab === "object") {
          state.lab = { ...DEFAULT_LAB_INFO, ...parsed.lab };
        }

        const seenIds = new Set();
        const normalized = sanitizeDevices(rawList).map((item, idx) => {
          let nextId = item.id;
          if (!nextId || seenIds.has(nextId)) {
            nextId = `YN-${String(idx + 1).padStart(3, "0")}`;
            while (seenIds.has(nextId)) {
              nextId = `YN-${String(seenIds.size + 1).padStart(3, "0")}`;
            }
          }
          seenIds.add(nextId);
          return { ...item, id: nextId };
        });

        state.devices = normalized.sort((a, b) =>
          a.id.localeCompare(b.id, "id", { numeric: true })
        );
        persistToLocal();
        renderAll();
        showToast(
          `Berhasil mengimpor ${state.devices.length} data perangkat dari "${file.name}".`,
          "success"
        );
      } catch (err) {
        showToast(
          "Gagal mengimpor JSON. Pastikan format file valid dan memiliki daftar perangkat.",
          "error"
        );
      } finally {
        dom.importJsonInput.value = "";
      }
    };
    reader.onerror = () => {
      dom.importJsonInput.value = "";
      showToast("Gagal membaca file JSON yang dipilih.", "error");
    };
    reader.readAsText(file, "utf-8");
  }

  /* ========================================================================
     Hamburger Menu & Events
     ======================================================================== */

  function toggleMobileMenu(forceState) {
    const shouldOpen =
      typeof forceState === "boolean"
        ? forceState
        : !dom.headerNav.classList.contains("open");

    dom.headerNav.classList.toggle("open", shouldOpen);
    dom.hamburgerBtn.setAttribute("aria-expanded", String(shouldOpen));
    dom.hamburgerBtn.innerHTML = shouldOpen
      ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
  }

  function bindEvents() {
    // Hamburger toggle
    dom.hamburgerBtn.addEventListener("click", () => toggleMobileMenu());

    // Close mobile menu when clicking submenu links/buttons
    dom.headerNav.addEventListener("click", (e) => {
      const clickedNav = e.target.closest("a, button");
      if (clickedNav && window.innerWidth <= 1140) {
        toggleMobileMenu(false);
      }
    });

    // Header actions
    dom.btnAddDevice.addEventListener("click", () => openDeviceModal());
    dom.btnExportJson.addEventListener("click", exportToJson);
    dom.btnImportJson.addEventListener("click", () => dom.importJsonInput.click());
    dom.importJsonInput.addEventListener("change", handleImportJson);

    dom.btnResetData.addEventListener("click", () => {
      openConfirmModal({
        title: "Reset Data ke Awal (16 Perangkat)",
        message:
          "Semua perubahan (penambahan atau penghapusan perangkat) akan dihapus dan data akan dikembalikan ke 16 perangkat awal dari data.json. Lanjutkan?",
        onConfirm: async () => {
          await fetchFromJsonFile(true);
          renderAll();
          showToast(
            `Data berhasil dikembalikan ke kondisi awal (${state.devices.length} perangkat).`,
            "success"
          );
        }
      });
    });

    // Stats mode toggle
    dom.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.modeBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.statsMode = btn.dataset.mode || "items";
        renderStats();
      });
    });

    // Search, filter, sort
    dom.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderDeviceGrid();
    });

    dom.categoryFilter.addEventListener("change", (e) => {
      state.categoryFilter = e.target.value;
      renderDeviceGrid();
    });

    dom.sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderDeviceGrid();
    });

    dom.pillBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.pillBtns.forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        state.conditionFilter = btn.dataset.condition || "ALL";
        renderDeviceGrid();
      });
    });

    dom.btnResetFilters.addEventListener("click", () => {
      state.searchQuery = "";
      state.categoryFilter = "ALL";
      state.conditionFilter = "ALL";
      dom.searchInput.value = "";
      dom.categoryFilter.value = "ALL";
      dom.pillBtns.forEach((p) =>
        p.classList.toggle("active", p.dataset.condition === "ALL")
      );
      renderDeviceGrid();
      showToast(`Filter direset. Menampilkan semua ${state.devices.length} perangkat.`, "info");
    });

    // Grid Card Edit / Delete delegation
    dom.deviceGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;

      const { action, id } = btn.dataset;
      if (action === "edit") {
        openDeviceModal(id);
      } else if (action === "delete") {
        const target = state.devices.find((d) => d.id === id);
        if (!target) return;

        openConfirmModal({
          title: "Hapus Perangkat",
          message: `Hapus "${target.nama}" (${target.id}) dari inventaris Lab - Yunan?`,
          onConfirm: () => {
            state.devices = state.devices.filter((d) => d.id !== id);
            persistToLocal();
            renderAll();
            showToast(
              `Perangkat "${target.nama}" berhasil dihapus. Klik Reset Data untuk mengembalikan data awal.`,
              "warning"
            );
          }
        });
      }
    });

    // Device Modal events
    dom.deviceForm.addEventListener("submit", handleFormSubmit);
    dom.btnCloseModal.addEventListener("click", closeDeviceModal);
    dom.btnCancelModal.addEventListener("click", closeDeviceModal);
    dom.deviceModal.addEventListener("click", (e) => {
      if (e.target === dom.deviceModal) closeDeviceModal();
    });

    // Confirm Modal events
    dom.btnCloseConfirm.addEventListener("click", closeConfirmModal);
    dom.btnCancelConfirm.addEventListener("click", closeConfirmModal);
    dom.confirmModal.addEventListener("click", (e) => {
      if (e.target === dom.confirmModal) closeConfirmModal();
    });
    dom.btnAcceptConfirm.addEventListener("click", async () => {
      const cb = state.confirmCallback;
      closeConfirmModal();
      if (typeof cb === "function") {
        await cb();
      }
    });

    // Escape key closes modals / mobile menu
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.deviceModal.classList.contains("hidden")) closeDeviceModal();
        if (!dom.confirmModal.classList.contains("hidden")) closeConfirmModal();
        if (dom.headerNav.classList.contains("open")) toggleMobileMenu(false);
      }
    });
  }

  /* ========================================================================
     Utilities
     ======================================================================== */

  function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "alert");

    const iconClass =
      type === "success"
        ? "fa-circle-check"
        : type === "warning"
        ? "fa-triangle-exclamation"
        : type === "error"
        ? "fa-circle-xmark"
        : "fa-circle-info";

    const titleText =
      type === "success"
        ? "Berhasil"
        : type === "warning"
        ? "Perhatian"
        : type === "error"
        ? "Gagal"
        : "Informasi";

    toast.innerHTML = `
      <i class="fa-solid ${iconClass} toast-icon" aria-hidden="true"></i>
      <div class="toast-content">
        <strong class="toast-title">${titleText}</strong>
        <span class="toast-msg">${escapeHtml(message)}</span>
      </div>
      <button type="button" class="toast-close" aria-label="Tutup notifikasi">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
    `;

    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => toast.remove());
    }

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 4200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
