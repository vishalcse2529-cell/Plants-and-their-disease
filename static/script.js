/**
 * Greenary AI — Frontend Application Logic
 *
 * Handles drag-and-drop/browse/camera photo capture, preview & animated scan
 * state, Flask Gemini Vision API integration, structured results dashboard,
 * English/Tamil localization, localStorage scan history drawer, interactive
 * prevention checklist, and report download/print.
 */

(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Constants & Localization Dictionary
  // ---------------------------------------------------------------------------
  const STORAGE_KEY = "floraguard_scan_history_v1";
  const LANG_KEY = "floraguard_language_v1";
  const MAX_HISTORY_ITEMS = 20;
  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const ALLOWED_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/bmp",
  ]);

  const I18N = {
    en: {
      tagline: "Botanical Health Intelligence",
      apiReady: "AI Ready",
      apiMissing: "API Key Needed",
      history: "History",
      heroBadge: "Gemini Vision Powered Plant Pathology",
      heroTitle: 'Diagnose Plant Diseases <span class="text-gradient">in Seconds</span>',
      heroSubtitle:
        "Upload or capture a photo of any leaf, stem, or fruit to receive instant diagnosis, organic & chemical treatments, and a long-term prevention checklist.",
      apiBannerTitle: "Gemini API Key Not Configured",
      apiBannerDesc:
        'Copy <code>.env.example</code> to <code>.env</code>, set your <code>GEMINI_API_KEY</code>, and restart the Flask server to enable live analysis.',
      dropTitle: "Drop your plant photo here",
      dropSubtitle: "Supports JPG, PNG, WEBP, GIF, BMP · Up to 10 MB",
      browseBtn: "Browse Image",
      captureBtn: "Capture Photo",
      tipLight: "Natural daylight",
      tipFocus: "Close-up focus",
      tipLeaf: "Show affected spots",
      scanningLabel: "Scanning specimen...",
      analysisLangNote: "Analysis will be generated in English",
      changeBtn: "Remove / Change Image",
      analyzeBtn: "Analyze Plant",
      analyzingBtn: "Analyzing...",
      loadingTitle: "Analyzing Your Plant with Greenary AI",
      loadingSteps: [
        "Inspecting leaf structure, texture, and discoloration...",
        "Checking for fungal, bacterial, viral, and pest signatures...",
        "Preparing organic remedies and safe chemical treatments...",
        "Building your long-term prevention checklist...",
      ],
      nonPlantTitle: "No Plant Detected",
      tryAnotherBtn: "Try Another Photo",
      savedToHistory: "Saved to History",
      downloadReport: "Download Report",
      printReport: "Print / Save PDF",
      reanalyzeInEn: "Analyze in English",
      reanalyzeInTa: "தமிழில் பகுப்பாய்வு",
      cardSummaryLabel: "Diagnostic Summary",
      severityScale: "Severity Level",
      sevNone: "None",
      sevMild: "Mild",
      sevModerate: "Moderate",
      sevSevere: "Severe",
      confHigh: "High Confidence",
      confMedium: "Medium Confidence",
      confLow: "Low Confidence",
      cardOverviewTitle: "About the Disease & Causes",
      cardOverviewSub: "Symptoms, pathology & root triggers",
      overviewHeading: "Overview & Symptoms",
      causesHeading: "Primary Causes",
      cardTreatmentTitle: "Immediate Solution",
      cardTreatmentSub: "Fast-acting remedies to halt progression",
      tabOrganic: "Organic Remedies",
      tabChemical: "Chemical Treatments",
      chemicalSafety:
        "Always wear gloves & a mask, follow label dilution rates, avoid spraying during peak sun or flowering, and respect pre-harvest intervals.",
      noOrganic: "No immediate organic treatment required — maintain regular balanced care.",
      noChemical: "No chemical treatment recommended for this condition.",
      cardPreventionTitle: "Future Protection & Prevention Checklist",
      cardPreventionSub:
        "Long-term habits for watering, soil health, spacing, crop rotation & sunlight",
      historyTitle: "Scan History",
      historyEmptyTitle: "No scans yet",
      historyEmptyDesc:
        "Analyzed plant photos and treatment plans will appear here automatically for quick access.",
      clearAll: "Clear All History",
      clearConfirmText: "Clear all saved scans?",
      cancel: "Cancel",
      confirmClear: "Clear",
      cameraTitle: "Capture Plant Photo",
      flipCamera: "Flip",
      takePhoto: "Take Photo",
      footerNote:
        "AI guidance is for informational support. Consult local agricultural extension experts for severe crop outbreaks.",
      errTitle: "Unable to Analyze Image",
      errInvalidType: "Unsupported file type. Please choose a JPG, PNG, WEBP, GIF, or BMP image.",
      errTooLarge: "This image exceeds the 10 MB size limit. Please choose a smaller photo.",
      errNetwork: "Network error while reaching the server. Check that Flask is running and try again.",
      errCamera: "Camera access is unavailable or was denied. You can browse or upload a photo instead.",
      toastSaved: "Diagnosis saved to Scan History.",
      toastDownloaded: "Treatment report downloaded.",
      toastRestored: "Loaded scan from history.",
      toastCleared: "Scan history cleared.",
      noCausesFallback: "No disease-causing agent detected.",
      langName: "English",
    },
    ta: {
      tagline: "தாவர நல நுண்ணறிவு",
      apiReady: "AI தயாராக உள்ளது",
      apiMissing: "API சாவி தேவை",
      history: "வரலாறு",
      heroBadge: "Gemini Vision தாவர நோய் கண்டறிதல்",
      heroTitle: 'தாவர நோய்களை <span class="text-gradient">சில நொடிகளில்</span> கண்டறியுங்கள்',
      heroSubtitle:
        "இலை, தண்டு அல்லது பழத்தின் புகைப்படத்தை பதிவேற்றி, உடனடி நோய் கண்டறிதல், இயற்கை மற்றும் ரசாயன தீர்வுகள், எதிர்கால தடுப்புப் பட்டியலைப் பெறுங்கள்.",
      apiBannerTitle: "Gemini API சாவி அமைக்கப்படவில்லை",
      apiBannerDesc:
        '<code>.env.example</code> கோப்பை <code>.env</code> என நகலெடுத்து, <code>GEMINI_API_KEY</code> ஐ சேர்த்து Flask சேவையகத்தை மறுதொடக்கம் செய்யவும்.',
      dropTitle: "தாவர புகைப்படத்தை இங்கே இழுத்துப் போடுங்கள்",
      dropSubtitle: "JPG, PNG, WEBP, GIF, BMP · அதிகபட்சம் 10 MB",
      browseBtn: "படத்தைத் தேர்ந்தெடுக்கவும்",
      captureBtn: "புகைப்படம் எடுக்கவும்",
      tipLight: "இயற்கை வெளிச்சம்",
      tipFocus: "தெளிவான அருகிலுள்ள படம்",
      tipLeaf: "பாதிக்கப்பட்ட பகுதியை காட்டவும்",
      scanningLabel: "பரிசோதனை செய்யப்படுகிறது...",
      analysisLangNote: "பகுப்பாய்வு தமிழில் உருவாக்கப்படும்",
      changeBtn: "படத்தை நீக்கு / மாற்று",
      analyzeBtn: "தாவரத்தை ஆய்வு செய்",
      analyzingBtn: "ஆய்வு செய்கிறது...",
      loadingTitle: "Greenary AI உங்கள் தாவரத்தை ஆய்வு செய்கிறது",
      loadingSteps: [
        "இலையின் அமைப்பு மற்றும் நிறமாற்றங்களை ஆராய்கிறது...",
        "பூஞ்சை, பாக்டீரியா, வைரஸ் மற்றும் பூச்சி அறிகுறிகளை சோதனை செய்கிறது...",
        "இயற்கை மற்றும் பாதுகாப்பான ரசாயன சிகிச்சைகளைத் தயாரிக்கிறது...",
        "நீண்டகால தடுப்புப் பட்டியலை உருவாக்குகிறது...",
      ],
      nonPlantTitle: "தாவரம் எதுவும் கண்டறியப்படவில்லை",
      tryAnotherBtn: "வேறொரு படத்தை முயற்சிக்கவும்",
      savedToHistory: "வரலாற்றில் சேமிக்கப்பட்டது",
      downloadReport: "அறிக்கை பதிவிறக்கம்",
      printReport: "அச்சிடு / PDF சேமி",
      reanalyzeInEn: "Analyze in English",
      reanalyzeInTa: "தமிழில் பகுப்பாய்வு",
      cardSummaryLabel: "நோய் கண்டறிதல் சுருக்கம்",
      severityScale: "தீவிரத்தின் அளவு",
      sevNone: "இல்லை",
      sevMild: "லேசானது",
      sevModerate: "நடுத்தரம்",
      sevSevere: "தீவிரமானது",
      confHigh: "அதிக நம்பகத்தன்மை",
      confMedium: "நடுத்தர நம்பகத்தன்மை",
      confLow: "குறைந்த நம்பகத்தன்மை",
      cardOverviewTitle: "நோய் மற்றும் காரணங்கள்",
      cardOverviewSub: "அறிகுறிகள் மற்றும் மூல காரணங்கள்",
      overviewHeading: "விவரம் மற்றும் அறிகுறிகள்",
      causesHeading: "முக்கிய காரணங்கள்",
      cardTreatmentTitle: "உடனடி தீர்வுகள்",
      cardTreatmentSub: "நோய் பரவுவதைத் தடுக்கும் விரைவான நடவடிக்கைகள்",
      tabOrganic: "இயற்கை தீர்வுகள்",
      tabChemical: "ரசாயன சிகிச்சைகள்",
      chemicalSafety:
        "எப்போதும் கையுறை மற்றும் முகக்கவசம் அணியுங்கள். மருந்து லேபிள் அளவுகளைப் பின்பற்றவும். கடும் வெயில் அல்லது பூக்கும் நேரத்தில் தெளிக்க வேண்டாம்.",
      noOrganic: "உடனடி இயற்கை சிகிச்சை தேவையில்லை — வழக்கமான பராமரிப்பைத் தொடருங்கள்.",
      noChemical: "இந்த நிலைக்கு ரசாயன சிகிச்சை பரிந்துரைக்கப்படவில்லை.",
      cardPreventionTitle: "எதிர்கால பாதுகாப்பு மற்றும் தடுப்புப் பட்டியல்",
      cardPreventionSub:
        "நீர்ப்பாசனம், மண் நலம், இடைவெளி, பயிர் சுழற்சி மற்றும் சூரிய ஒளிக்கான பழக்கங்கள்",
      historyTitle: "பரிசோதனை வரலாறு",
      historyEmptyTitle: "வரலாறு இன்னும் இல்லை",
      historyEmptyDesc:
        "நீங்கள் ஆய்வு செய்த தாவர படங்களும் சிகிச்சை திட்டங்களும் இங்கே தானாக சேமிக்கப்படும்.",
      clearAll: "அனைத்தையும் அழி",
      clearConfirmText: "அனைத்து பதிவுகளையும் அழிக்கவா?",
      cancel: "ரத்து",
      confirmClear: "அழி",
      cameraTitle: "தாவர புகைப்படம் எடுக்கவும்",
      flipCamera: "மாற்று",
      takePhoto: "படம் எடு",
      footerNote:
        "AI வழிகாட்டுதல் தகவலுக்கு மட்டுமே. கடுமையான பயிர் நோய்களுக்கு உள்ளூர் வேளாண் நிபுணர்களை அணுகவும்.",
      errTitle: "படத்தை ஆய்வு செய்ய முடியவில்லை",
      errInvalidType: "ஆதரிக்கப்படாத கோப்பு வகை. JPG, PNG, WEBP, GIF அல்லது BMP படத்தைத் தேர்ந்தெடுக்கவும்.",
      errTooLarge: "இந்த படம் 10 MB அளவை விட அதிகம். சிறிய படத்தைத் தேர்ந்தெடுக்கவும்.",
      errNetwork: "சேவையகத்துடன் இணைப்பதில் பிழை. Flask இயங்குகிறதா என சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
      errCamera: "கேமரா அனுமதி கிடைக்கவில்லை. அதற்கு பதிலாக படத்தை பதிவேற்றவும்.",
      toastSaved: "முடிவு வரலாற்றில் சேமிக்கப்பட்டது.",
      toastDownloaded: "சிகிச்சை அறிக்கை பதிவிறக்கப்பட்டது.",
      toastRestored: "வரலாற்றிலிருந்து படம் மீட்டெடுக்கப்பட்டது.",
      toastCleared: "வரலாறு அழிக்கப்பட்டது.",
      noCausesFallback: "நோய் உண்டாக்கும் காரணி எதுவும் கண்டறியப்படவில்லை.",
      langName: "தமிழ்",
    },
  };

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    lang: loadSavedLang(),
    selectedFile: null,
    previewUrl: null,
    thumbnailDataUrl: null,
    currentEntry: null, // Active result object (including id, timestamp, lang, data, checked)
    isAnalyzing: false,
    loadingStepTimer: null,
    loadingStepIndex: 0,
    cameraStream: null,
    facingMode: "environment",
    history: loadHistory(),
  };

  // ---------------------------------------------------------------------------
  // DOM References
  // ---------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);

  const dom = {
    apiStatusPill: $("apiStatusPill"),
    apiKeyWarning: $("apiKeyWarning"),
    langButtons: document.querySelectorAll(".lang-btn"),
    historyToggleBtn: $("historyToggleBtn"),
    historyCountBadge: $("historyCountBadge"),

    fileInput: $("fileInput"),
    cameraFallbackInput: $("cameraFallbackInput"),
    dropzone: $("dropzone"),
    browseBtn: $("browseBtn"),
    captureBtn: $("captureBtn"),

    previewStage: $("previewStage"),
    previewImage: $("previewImage"),
    previewMeta: $("previewMeta"),
    previewFileName: $("previewFileName"),
    scanOverlay: $("scanOverlay"),
    changeImageBtn: $("changeImageBtn"),
    analyzeBtn: $("analyzeBtn"),

    errorBanner: $("errorBanner"),
    errorTitle: $("errorTitle"),
    errorMessage: $("errorMessage"),
    dismissErrorBtn: $("dismissErrorBtn"),

    loadingSkeleton: $("loadingSkeleton"),
    loadingStepText: $("loadingStepText"),

    nonPlantCard: $("nonPlantCard"),
    nonPlantMessage: $("nonPlantMessage"),
    tryAnotherBtn: $("tryAnotherBtn"),

    resultsDashboard: $("resultsDashboard"),
    printMeta: $("printMeta"),
    resultTimestamp: $("resultTimestamp"),
    resultLangLabel: $("resultLangLabel"),
    savedChip: $("savedChip"),
    reanalyzeLangBtn: $("reanalyzeLangBtn"),
    reanalyzeLangText: $("reanalyzeLangText"),
    downloadReportBtn: $("downloadReportBtn"),
    printReportBtn: $("printReportBtn"),

    summaryCard: $("summaryCard"),
    resultThumb: $("resultThumb"),
    plantNameText: $("plantNameText"),
    diseaseNameText: $("diseaseNameText"),
    severityBadge: $("severityBadge"),
    severityBadgeText: $("severityBadgeText"),
    confidenceBadgeText: $("confidenceBadgeText"),
    severityLevelText: $("severityLevelText"),
    severitySegments: $("severitySegments"),

    overviewText: $("overviewText"),
    causesText: $("causesText"),

    tabOrganic: $("tabOrganic"),
    tabChemical: $("tabChemical"),
    panelOrganic: $("panelOrganic"),
    panelChemical: $("panelChemical"),
    organicCount: $("organicCount"),
    chemicalCount: $("chemicalCount"),
    organicList: $("organicList"),
    chemicalList: $("chemicalList"),

    preventionList: $("preventionList"),
    checklistProgressLabel: $("checklistProgressLabel"),
    checklistProgressFill: $("checklistProgressFill"),

    drawerBackdrop: $("drawerBackdrop"),
    historyDrawer: $("historyDrawer"),
    closeDrawerBtn: $("closeDrawerBtn"),
    historyEmpty: $("historyEmpty"),
    historyList: $("historyList"),
    drawerFooter: $("drawerFooter"),
    clearHistoryBtn: $("clearHistoryBtn"),
    clearConfirmBox: $("clearConfirmBox"),
    cancelClearBtn: $("cancelClearBtn"),
    confirmClearBtn: $("confirmClearBtn"),

    cameraModal: $("cameraModal"),
    cameraVideo: $("cameraVideo"),
    cameraCanvas: $("cameraCanvas"),
    closeCameraBtn: $("closeCameraBtn"),
    switchCameraBtn: $("switchCameraBtn"),
    snapPhotoBtn: $("snapPhotoBtn"),

    toastContainer: $("toastContainer"),
  };

  // ---------------------------------------------------------------------------
  // Utility Helpers
  // ---------------------------------------------------------------------------
  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatDate(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString(state.lang === "ta" ? "ta-IN" : "en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  }

  function loadSavedLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === "ta" ? "ta" : "en";
    } catch {
      return "en";
    }
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(0, MAX_HISTORY_ITEMS)));
    } catch (err) {
      // Handle localStorage quota exhaustion gracefully by trimming oldest entries.
      console.warn("Storage quota warning, trimming history:", err);
      while (state.history.length > 1) {
        state.history.pop();
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
          break;
        } catch {
          // continue trimming
        }
      }
    }
  }

  function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "toast-error" : ""}`;
    toast.innerHTML = `<i data-lucide="${type === "error" ? "alert-circle" : "check-circle-2"}"></i><span>${escapeHtml(message)}</span>`;
    dom.toastContainer.appendChild(toast);
    refreshIcons();
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function showError(message, title = null) {
    dom.errorTitle.textContent = title || t("errTitle");
    dom.errorMessage.textContent = message;
    dom.errorBanner.hidden = false;
    dom.errorBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function hideError() {
    dom.errorBanner.hidden = true;
  }

  // Create compact compressed JPEG thumbnail for localStorage storage.
  function createThumbnailDataUrl(fileOrUrl, maxWidth = 180) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#08120e";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve("");
      if (typeof fileOrUrl === "string") {
        img.src = fileOrUrl;
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          img.src = e.target.result;
        };
        reader.onerror = () => resolve("");
        reader.readAsDataURL(fileOrUrl);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Localization
  // ---------------------------------------------------------------------------
  function applyLanguage(lang, { persist = true } = {}) {
    state.lang = lang === "ta" ? "ta" : "en";
    if (persist) {
      try {
        localStorage.setItem(LANG_KEY, state.lang);
      } catch {
        // ignore storage failures
      }
    }

    document.documentElement.lang = state.lang;
    dom.langButtons.forEach((btn) => {
      const isActive = btn.dataset.lang === state.lang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Update static elements tagged with data-i18n.
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      const value = t(key);
      if (key === "heroTitle" || key === "apiBannerDesc") {
        el.innerHTML = value;
      } else {
        el.textContent = value;
      }
    });

    // Sync analyze button state.
    if (state.isAnalyzing) {
      dom.analyzeBtn.querySelector("span").textContent = t("analyzingBtn");
    }

    // Re-label active results badges/timestamps without discarding the analysis.
    if (state.currentEntry) {
      updateSeverityAndConfidenceUI(state.currentEntry.data);
      dom.resultTimestamp.textContent = formatDate(state.currentEntry.timestamp);
      updateReanalyzeButton();
      updatePrintMeta();
    }

    renderHistoryList();
    refreshIcons();
  }

  function updateReanalyzeButton() {
    if (!state.currentEntry || !state.selectedFile) {
      dom.reanalyzeLangBtn.hidden = true;
      return;
    }
    if (state.currentEntry.lang !== state.lang) {
      dom.reanalyzeLangBtn.hidden = false;
      dom.reanalyzeLangText.textContent =
        state.lang === "ta" ? t("reanalyzeInTa") : t("reanalyzeInEn");
    } else {
      dom.reanalyzeLangBtn.hidden = true;
    }
  }

  // ---------------------------------------------------------------------------
  // Image Selection & Preview
  // ---------------------------------------------------------------------------
  async function handleSelectedFile(file) {
    hideError();
    if (!file) return;

    const lowerName = (file.name || "").toLowerCase();
    const extOk = /\.(jpe?g|png|webp|gif|bmp)$/.test(lowerName);
    if (file.type && !ALLOWED_TYPES.has(file.type) && !extOk) {
      showError(t("errInvalidType"));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showError(t("errTooLarge"));
      return;
    }

    // Revoke previous blob URL to avoid memory leaks.
    if (state.previewUrl && state.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(state.previewUrl);
    }

    state.selectedFile = file;
    state.previewUrl = URL.createObjectURL(file);
    state.thumbnailDataUrl = await createThumbnailDataUrl(file, 180);

    dom.previewImage.src = state.previewUrl;
    dom.previewFileName.textContent = file.name || "captured-plant.jpg";
    dom.previewMeta.textContent = formatBytes(file.size);

    // Measure actual pixel dimensions.
    const probe = new Image();
    probe.onload = () => {
      dom.previewMeta.textContent = `${probe.width} × ${probe.height}px · ${formatBytes(file.size)}`;
    };
    probe.src = state.previewUrl;

    dom.dropzone.hidden = true;
    dom.previewStage.hidden = false;
    dom.nonPlantCard.hidden = true;
    dom.resultsDashboard.hidden = true;
    state.currentEntry = null;
    updateReanalyzeButton();
  }

  function resetToDropzone() {
    if (state.isAnalyzing) return;
    hideError();
    if (state.previewUrl && state.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(state.previewUrl);
    }
    state.selectedFile = null;
    state.previewUrl = null;
    state.thumbnailDataUrl = null;
    dom.fileInput.value = "";
    dom.cameraFallbackInput.value = "";
    dom.previewImage.src = "";
    dom.previewStage.hidden = true;
    dom.dropzone.hidden = false;
    dom.nonPlantCard.hidden = true;
    dom.resultsDashboard.hidden = true;
    state.currentEntry = null;
    updateReanalyzeButton();
  }

  // ---------------------------------------------------------------------------
  // Live Camera Modal (with mobile fallback)
  // ---------------------------------------------------------------------------
  async function openCameraModal() {
    hideError();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      dom.cameraFallbackInput.click();
      return;
    }

    try {
      await startCameraStream(state.facingMode);
      dom.cameraModal.hidden = false;
      refreshIcons();
    } catch {
      // Fall back to native device camera file input on mobile or show error.
      if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        dom.cameraFallbackInput.click();
      } else {
        showError(t("errCamera"));
      }
    }
  }

  async function startCameraStream(facingMode) {
    stopCameraStream();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    state.cameraStream = stream;
    dom.cameraVideo.srcObject = stream;
  }

  function stopCameraStream() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((track) => track.stop());
      state.cameraStream = null;
    }
    dom.cameraVideo.srcObject = null;
  }

  function closeCameraModal() {
    stopCameraStream();
    dom.cameraModal.hidden = true;
  }

  function snapPhoto() {
    const video = dom.cameraVideo;
    if (!video.videoWidth || !video.videoHeight) return;

    const canvas = dom.cameraCanvas;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `plant-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        closeCameraModal();
        handleSelectedFile(file);
      },
      "image/jpeg",
      0.92
    );
  }

  // ---------------------------------------------------------------------------
  // Loading Animation Control
  // ---------------------------------------------------------------------------
  function setAnalyzingUI(active) {
    state.isAnalyzing = active;
    dom.analyzeBtn.disabled = active;
    dom.changeImageBtn.disabled = active;
    dom.scanOverlay.hidden = !active;
    dom.loadingSkeleton.hidden = !active;

    const btnLabel = dom.analyzeBtn.querySelector("span");
    if (btnLabel) {
      btnLabel.textContent = active ? t("analyzingBtn") : t("analyzeBtn");
    }

    if (active) {
      dom.resultsDashboard.hidden = true;
      dom.nonPlantCard.hidden = true;
      state.loadingStepIndex = 0;
      const steps = I18N[state.lang].loadingSteps;
      dom.loadingStepText.textContent = steps[0];
      clearInterval(state.loadingStepTimer);
      state.loadingStepTimer = setInterval(() => {
        state.loadingStepIndex = (state.loadingStepIndex + 1) % steps.length;
        dom.loadingStepText.textContent = I18N[state.lang].loadingSteps[state.loadingStepIndex];
      }, 2400);
      dom.loadingSkeleton.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      clearInterval(state.loadingStepTimer);
      state.loadingStepTimer = null;
    }
  }

  // ---------------------------------------------------------------------------
  // API Analysis Call
  // ---------------------------------------------------------------------------
  async function analyzePlant() {
    if (!state.selectedFile || state.isAnalyzing) return;

    hideError();
    setAnalyzingUI(true);

    const formData = new FormData();
    formData.append("image", state.selectedFile);
    formData.append("language", state.lang);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        if (payload && payload.code === "MISSING_API_KEY") {
          dom.apiKeyWarning.hidden = false;
          dom.apiStatusPill.classList.remove("status-ready");
          dom.apiStatusPill.classList.add("status-missing");
        }
        const message = (payload && payload.error) || `Server returned error (${response.status}).`;
        showError(message);
        return;
      }

      if (!payload || typeof payload !== "object") {
        showError("Received an empty response from the server.");
        return;
      }

      if (!payload.is_plant) {
        dom.nonPlantMessage.textContent =
          payload.overview ||
          "The uploaded image does not appear to contain a clear plant leaf, stem, or fruit. Please upload a closer photo of your plant.";
        dom.nonPlantCard.hidden = false;
        dom.nonPlantCard.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      // Build history entry and save to localStorage.
      const entry = {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        lang: state.lang,
        thumbnail: state.thumbnailDataUrl || state.previewUrl || "",
        fileName: state.selectedFile.name || "plant-photo.jpg",
        data: payload,
        checked: [],
      };

      state.history.unshift(entry);
      if (state.history.length > MAX_HISTORY_ITEMS) {
        state.history = state.history.slice(0, MAX_HISTORY_ITEMS);
      }
      persistHistory();
      renderHistoryList();

      renderResults(entry, { isNewSave: true });
      showToast(t("toastSaved"));
    } catch (err) {
      console.error("Analysis request failed:", err);
      showError(t("errNetwork"));
    } finally {
      setAnalyzingUI(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Results Dashboard Rendering
  // ---------------------------------------------------------------------------
  function getSeverityDisplayLabel(severity) {
    switch (severity) {
      case "Mild":
        return t("sevMild");
      case "Moderate":
        return t("sevModerate");
      case "Severe":
        return t("sevSevere");
      default:
        return t("sevNone");
    }
  }

  function getConfidenceDisplayLabel(confidence) {
    switch (confidence) {
      case "High":
        return t("confHigh");
      case "Low":
        return t("confLow");
      default:
        return t("confMedium");
    }
  }

  function updateSeverityAndConfidenceUI(data) {
    const sev = ["None", "Mild", "Moderate", "Severe"].includes(data.severity)
      ? data.severity
      : "None";
    const conf = ["High", "Medium", "Low"].includes(data.confidence_level)
      ? data.confidence_level
      : "Medium";

    const sevLabel = getSeverityDisplayLabel(sev);
    dom.summaryCard.dataset.severity = sev;
    dom.severityBadge.className = `severity-badge sev-${sev.toLowerCase()}`;
    dom.severityBadgeText.textContent = sevLabel;
    dom.severityLevelText.textContent = sevLabel;
    dom.confidenceBadgeText.textContent = getConfidenceDisplayLabel(conf);

    // Fill severity meter segments.
    const activeCount = { None: 1, Mild: 2, Moderate: 3, Severe: 4 }[sev] || 1;
    const segs = dom.severitySegments.querySelectorAll(".seg");
    segs.forEach((seg, idx) => {
      seg.className = "seg";
      if (idx < activeCount) {
        seg.classList.add(`active-${sev.toLowerCase()}`);
      }
    });
  }

  function renderTreatmentList(ulElement, items, emptyMessage) {
    ulElement.innerHTML = "";
    if (!Array.isArray(items) || items.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-list-msg";
      li.textContent = emptyMessage;
      ulElement.appendChild(li);
      return;
    }

    items.forEach((text, index) => {
      const li = document.createElement("li");
      li.className = "treatment-item";

      const num = document.createElement("span");
      num.className = "step-num";
      num.textContent = String(index + 1);

      const content = document.createElement("span");
      content.textContent = text;

      li.appendChild(num);
      li.appendChild(content);
      ulElement.appendChild(li);
    });
  }

  function renderPreventionChecklist(entry) {
    const items = Array.isArray(entry.data.future_prevention) ? entry.data.future_prevention : [];
    const checkedSet = new Set(Array.isArray(entry.checked) ? entry.checked : []);
    dom.preventionList.innerHTML = "";

    items.forEach((tip, idx) => {
      const li = document.createElement("li");
      const isChecked = checkedSet.has(idx);
      li.className = `checklist-item${isChecked ? " checked" : ""}`;

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = isChecked;
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          checkedSet.add(idx);
          li.classList.add("checked");
        } else {
          checkedSet.delete(idx);
          li.classList.remove("checked");
        }
        entry.checked = Array.from(checkedSet);
        // Sync updated checklist back into history.
        const match = state.history.find((h) => h.id === entry.id);
        if (match) {
          match.checked = entry.checked;
          persistHistory();
        }
        updateChecklistProgress(checkedSet.size, items.length);
      });

      const span = document.createElement("span");
      span.textContent = tip;

      label.appendChild(checkbox);
      label.appendChild(span);
      li.appendChild(label);
      dom.preventionList.appendChild(li);
    });

    updateChecklistProgress(checkedSet.size, items.length);
  }

  function updateChecklistProgress(done, total) {
    dom.checklistProgressLabel.textContent = `${done} / ${total}`;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    dom.checklistProgressFill.style.width = `${pct}%`;
  }

  function switchTreatmentTab(tabName) {
    const isOrganic = tabName === "organic";
    dom.tabOrganic.classList.toggle("active", isOrganic);
    dom.tabOrganic.setAttribute("aria-selected", String(isOrganic));
    dom.panelOrganic.hidden = !isOrganic;

    dom.tabChemical.classList.toggle("active", !isOrganic);
    dom.tabChemical.setAttribute("aria-selected", String(!isOrganic));
    dom.panelChemical.hidden = isOrganic;
  }

  function updatePrintMeta() {
    if (!state.currentEntry) return;
    dom.printMeta.textContent = `${state.currentEntry.data.plant_name} · ${formatDate(
      state.currentEntry.timestamp
    )} · Language: ${state.currentEntry.lang === "ta" ? "Tamil" : "English"}`;
  }

  function renderResults(entry, { isNewSave = false, scroll = true } = {}) {
    state.currentEntry = entry;
    const data = entry.data;

    dom.nonPlantCard.hidden = true;
    dom.resultsDashboard.hidden = false;
    dom.savedChip.hidden = !isNewSave;

    dom.resultTimestamp.textContent = formatDate(entry.timestamp);
    dom.resultLangLabel.textContent = entry.lang === "ta" ? "தமிழ்" : "English";
    dom.resultThumb.src =
      (state.previewUrl && isNewSave ? state.previewUrl : entry.thumbnail) || "";
    dom.plantNameText.textContent = data.plant_name || "Unknown Plant";
    dom.diseaseNameText.textContent = data.disease_name || "Healthy";

    updateSeverityAndConfidenceUI(data);
    updateReanalyzeButton();
    updatePrintMeta();

    dom.overviewText.textContent = data.overview || "—";
    dom.causesText.textContent = data.causes || t("noCausesFallback");

    const organicItems = (data.immediate_treatment && data.immediate_treatment.organic) || [];
    const chemicalItems = (data.immediate_treatment && data.immediate_treatment.chemical) || [];
    dom.organicCount.textContent = String(organicItems.length);
    dom.chemicalCount.textContent = String(chemicalItems.length);

    renderTreatmentList(dom.organicList, organicItems, t("noOrganic"));
    renderTreatmentList(dom.chemicalList, chemicalItems, t("noChemical"));
    switchTreatmentTab("organic");

    renderPreventionChecklist(entry);
    renderHistoryList();
    refreshIcons();

    if (scroll) {
      dom.resultsDashboard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ---------------------------------------------------------------------------
  // Download & Print Report
  // ---------------------------------------------------------------------------
  function downloadReport() {
    if (!state.currentEntry) return;
    const { data, timestamp, lang } = state.currentEntry;
    const organic = (data.immediate_treatment && data.immediate_treatment.organic) || [];
    const chemical = (data.immediate_treatment && data.immediate_treatment.chemical) || [];
    const prevention = data.future_prevention || [];

    const lines = [
      "============================================================",
      "            GREENARY AI — PLANT HEALTH REPORT               ",
      "============================================================",
      `Date:       ${new Date(timestamp).toLocaleString()}`,
      `Language:   ${lang === "ta" ? "Tamil (தமிழ்)" : "English"}`,
      `Plant:      ${data.plant_name}`,
      `Diagnosis:  ${data.disease_name}`,
      `Severity:   ${data.severity}`,
      `Confidence: ${data.confidence_level}`,
      "",
      "--- OVERVIEW & SYMPTOMS ---",
      data.overview || "N/A",
      "",
      "--- PRIMARY CAUSES ---",
      data.causes || "None detected.",
      "",
      "--- IMMEDIATE TREATMENT: ORGANIC REMEDIES ---",
      ...(organic.length ? organic.map((item, i) => `${i + 1}. ${item}`) : ["None required."]),
      "",
      "--- IMMEDIATE TREATMENT: CHEMICAL TREATMENTS ---",
      ...(chemical.length
        ? [
            "Safety Note: Wear PPE, follow label dilution rates, and observe pre-harvest intervals.",
            ...chemical.map((item, i) => `${i + 1}. ${item}`),
          ]
        : ["None recommended."]),
      "",
      "--- FUTURE PROTECTION & PREVENTION CHECKLIST ---",
      ...(prevention.length
        ? prevention.map((item, i) => `[ ] ${i + 1}. ${item}`)
        : ["Continue regular balanced care."]),
      "",
      "------------------------------------------------------------",
      "Generated by Greenary AI. Consult local agricultural experts for severe outbreaks.",
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/plain;charset=utf-8",
    });
    const safeName = (data.plant_name || "plant-report")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `greenary-${safeName || "report"}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(link.href);
      link.remove();
    }, 100);
    showToast(t("toastDownloaded"));
  }

  // ---------------------------------------------------------------------------
  // Scan History Drawer
  // ---------------------------------------------------------------------------
  function openDrawer() {
    dom.drawerBackdrop.hidden = false;
    dom.historyDrawer.classList.add("open");
    dom.historyDrawer.setAttribute("aria-hidden", "false");
    dom.historyToggleBtn.setAttribute("aria-expanded", "true");
    dom.clearConfirmBox.hidden = true;
    dom.clearHistoryBtn.hidden = false;
  }

  function closeDrawer() {
    dom.historyDrawer.classList.remove("open");
    dom.historyDrawer.setAttribute("aria-hidden", "true");
    dom.historyToggleBtn.setAttribute("aria-expanded", "false");
    setTimeout(() => {
      if (!dom.historyDrawer.classList.contains("open")) {
        dom.drawerBackdrop.hidden = true;
      }
    }, 260);
  }

  function renderHistoryList() {
    const count = state.history.length;
    dom.historyCountBadge.textContent = String(count);
    dom.historyCountBadge.hidden = count === 0;
    dom.historyEmpty.hidden = count > 0;
    dom.drawerFooter.hidden = count === 0;

    dom.historyList.innerHTML = "";
    state.history.forEach((entry) => {
      const li = document.createElement("li");
      li.className = `history-entry${
        state.currentEntry && state.currentEntry.id === entry.id ? " active" : ""
      }`;

      const thumb = document.createElement("img");
      thumb.className = "history-thumb";
      thumb.src = entry.thumbnail || "";
      thumb.alt = entry.data.plant_name || "Plant scan";

      const info = document.createElement("div");
      info.className = "history-info";

      const plant = document.createElement("div");
      plant.className = "history-plant";
      plant.textContent = entry.data.plant_name || "Unknown Plant";

      const disease = document.createElement("div");
      disease.className = "history-disease";
      const sevDot = document.createElement("span");
      const sev = entry.data.severity || "None";
      sevDot.className = `history-sev-dot dot-${sev}`;
      const diseaseLabel = document.createElement("span");
      diseaseLabel.textContent = entry.data.disease_name || "Healthy";
      disease.appendChild(sevDot);
      disease.appendChild(diseaseLabel);

      const meta = document.createElement("div");
      meta.className = "history-meta";
      const dateSpan = document.createElement("span");
      dateSpan.textContent = formatDate(entry.timestamp);
      const langTag = document.createElement("span");
      langTag.className = "history-lang-tag";
      langTag.textContent = entry.lang === "ta" ? "தமிழ்" : "EN";
      meta.appendChild(dateSpan);
      meta.appendChild(langTag);

      info.appendChild(plant);
      info.appendChild(disease);
      info.appendChild(meta);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "history-del-btn";
      delBtn.setAttribute("aria-label", "Delete scan");
      delBtn.innerHTML = '<i data-lucide="trash-2"></i>';
      delBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.history = state.history.filter((item) => item.id !== entry.id);
        persistHistory();
        renderHistoryList();
      });

      li.addEventListener("click", () => {
        renderResults(entry, { isNewSave: false, scroll: true });
        closeDrawer();
        showToast(t("toastRestored"));
      });

      li.appendChild(thumb);
      li.appendChild(info);
      li.appendChild(delBtn);
      dom.historyList.appendChild(li);
    });

    refreshIcons();
  }

  // ---------------------------------------------------------------------------
  // Event Wiring
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // Language toggle
    dom.langButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.lang !== state.lang) {
          applyLanguage(btn.dataset.lang);
        }
      });
    });

    // Browse & capture buttons (stop propagation so dropzone click doesn't double-fire)
    dom.browseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dom.fileInput.click();
    });

    dom.captureBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openCameraModal();
    });

    dom.dropzone.addEventListener("click", () => dom.fileInput.click());
    dom.dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dom.fileInput.click();
      }
    });

    // Drag & drop
    ["dragenter", "dragover"].forEach((eventName) => {
      dom.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropzone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((eventName) => {
      dom.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropzone.classList.remove("drag-over");
      });
    });
    dom.dropzone.addEventListener("drop", (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) handleSelectedFile(files[0]);
    });

    // File input selections
    dom.fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleSelectedFile(e.target.files[0]);
      }
    });
    dom.cameraFallbackInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleSelectedFile(e.target.files[0]);
      }
    });

    // Paste image directly from clipboard (nice convenience bonus!)
    document.addEventListener("paste", (e) => {
      if (state.isAnalyzing || !e.clipboardData) return;
      const items = Array.from(e.clipboardData.items || []);
      const imgItem = items.find((item) => item.type.startsWith("image/"));
      if (imgItem) {
        const file = imgItem.getAsFile();
        if (file) handleSelectedFile(file);
      }
    });

    // Preview actions
    dom.changeImageBtn.addEventListener("click", resetToDropzone);
    dom.tryAnotherBtn.addEventListener("click", resetToDropzone);
    dom.analyzeBtn.addEventListener("click", analyzePlant);
    dom.reanalyzeLangBtn.addEventListener("click", analyzePlant);
    dom.dismissErrorBtn.addEventListener("click", hideError);

    // Treatment tabs
    dom.tabOrganic.addEventListener("click", () => switchTreatmentTab("organic"));
    dom.tabChemical.addEventListener("click", () => switchTreatmentTab("chemical"));

    // Report actions
    dom.downloadReportBtn.addEventListener("click", downloadReport);
    dom.printReportBtn.addEventListener("click", () => window.print());

    // History drawer
    dom.historyToggleBtn.addEventListener("click", openDrawer);
    dom.closeDrawerBtn.addEventListener("click", closeDrawer);
    dom.drawerBackdrop.addEventListener("click", closeDrawer);

    dom.clearHistoryBtn.addEventListener("click", () => {
      dom.clearHistoryBtn.hidden = true;
      dom.clearConfirmBox.hidden = false;
    });
    dom.cancelClearBtn.addEventListener("click", () => {
      dom.clearConfirmBox.hidden = true;
      dom.clearHistoryBtn.hidden = false;
    });
    dom.confirmClearBtn.addEventListener("click", () => {
      state.history = [];
      persistHistory();
      renderHistoryList();
      dom.clearConfirmBox.hidden = true;
      dom.clearHistoryBtn.hidden = false;
      showToast(t("toastCleared"));
    });

    // Camera modal
    dom.closeCameraBtn.addEventListener("click", closeCameraModal);
    dom.cameraModal.addEventListener("click", (e) => {
      if (e.target === dom.cameraModal) closeCameraModal();
    });
    dom.snapPhotoBtn.addEventListener("click", snapPhoto);
    dom.switchCameraBtn.addEventListener("click", async () => {
      state.facingMode = state.facingMode === "environment" ? "user" : "environment";
      try {
        await startCameraStream(state.facingMode);
      } catch {
        showError(t("errCamera"));
        closeCameraModal();
      }
    });

    // Escape closes active drawer or camera modal.
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.cameraModal.hidden) closeCameraModal();
        else if (dom.historyDrawer.classList.contains("open")) closeDrawer();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Initialize
  // ---------------------------------------------------------------------------
  function init() {
    applyLanguage(state.lang, { persist: false });
    bindEvents();
    renderHistoryList();
    refreshIcons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
