// js/promptManager.js

export const PromptManager = (() => {
  const PROMPT_PROFILE_STORAGE_KEY = "prompt_profile_id";
  const DEFAULT_PROFILE_ID = "default";
  const GROUP_KEY = "nordlys_prompt_group_v1";
  const PROMPT_SLOT_COUNT = 20;

  function readLocalStorage(key, fallback = "") {
    try {
      const value = localStorage.getItem(key);
      return value == null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function writeLocalStorage(key, value) {
    try {
      localStorage.setItem(key, String(value ?? ""));
      return true;
    } catch {
      return false;
    }
  }

  function removeLocalStorage(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function emitPromptManagerEvent(name, detail = {}) {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    } catch {}
  }

  function normalizeProfileId(profileId) {
    return String(profileId || "").trim();
  }

  function getEffectiveProfileId(profileId) {
    return normalizeProfileId(profileId) || getPromptProfileId() || DEFAULT_PROFILE_ID;
  }

  function getSlotNamesStorageKey(profileId) {
    return `prompt_slot_names::${getEffectiveProfileId(profileId)}`;
  }

  function getSelectedSlotStorageKey(profileId) {
    return `prompt_selected_slot::${getEffectiveProfileId(profileId)}`;
  }

  function loadSlotNames(profileId) {
    try {
      const raw = readLocalStorage(getSlotNamesStorageKey(profileId), "");
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveSlotNames(profileId, map) {
    const safeMap = (map && typeof map === "object") ? map : {};
    writeLocalStorage(getSlotNamesStorageKey(profileId), JSON.stringify(safeMap));
    emitPromptManagerEvent("prompt-slot-names-changed", {
      profileId: getEffectiveProfileId(profileId),
      slotNames: safeMap,
    });
  }

  function clearSlotNames(profileId) {
    removeLocalStorage(getSlotNamesStorageKey(profileId));
    emitPromptManagerEvent("prompt-slot-names-changed", {
      profileId: getEffectiveProfileId(profileId),
      slotNames: {},
    });
  }

  function getSlotNames(profileId) {
    return loadSlotNames(profileId);
  }

  function getSlotDisplayName(slot, profileId) {
    const names = loadSlotNames(profileId);
    return String(names[String(slot)] || "").trim();
  }

  function setSlotDisplayName(slot, name, profileId) {
    const key = String(slot || "").trim();
    if (!key) return false;

    const names = loadSlotNames(profileId);
    const nextName = String(name || "").trim();

    if (nextName) {
      names[key] = nextName;
    } else {
      delete names[key];
    }

    saveSlotNames(profileId, names);
    return true;
  }

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return hash.toString();
  }

  function getBaseProfileId() {
    return normalizeProfileId(readLocalStorage(PROMPT_PROFILE_STORAGE_KEY, ""));
  }

  function getPromptGroup() {
    return readLocalStorage(GROUP_KEY, "AB") === "N" ? "N" : "AB";
  }

  function getGroupProfileId(group) {
    const base = getBaseProfileId() || DEFAULT_PROFILE_ID;
    return group === "N" ? `${base}::nordlys-N` : base;
  }

  function getPromptProfileId() {
    return getPromptGroup() === "N" ? getGroupProfileId("N") : getBaseProfileId();
  }

  // Stage changes first. A failed write must never mark migration/import complete.
  function commitStorage(entries) {
    const previous = entries.map(([key]) => [key, localStorage.getItem(key)]);
    try {
      entries.forEach(([key, value]) => localStorage.setItem(key, String(value)));
    } catch (error) {
      previous.reverse().forEach(([key, value]) => {
        try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch {}
      });
      throw error;
    }
  }

  function readProfileBundle(profileId) {
    const slots = {}, formatting = {};
    for (let i = 1; i <= PROMPT_SLOT_COUNT; i++) {
      slots[i] = getSlotPromptValue(i, profileId);
      formatting[i] = getPromptFormatting(i, profileId);
    }
    return { slots, formatting, slotNames: loadSlotNames(profileId), selectedSlot: getSelectedPromptSlot(profileId) };
  }

  function profileEntries(profileId, bundle) {
    const entries = [];
    for (let i = 1; i <= PROMPT_SLOT_COUNT; i++) {
      entries.push([getPromptStorageKey(i, profileId), bundle.slots[i]]);
      entries.push([getPromptStorageKey(i, profileId) + "::format", JSON.stringify(bundle.formatting[i])]);
    }
    entries.push([getSlotNamesStorageKey(profileId), JSON.stringify(bundle.slotNames)]);
    if (bundle.selectedSlot) entries.push([getSelectedSlotStorageKey(profileId), bundle.selectedSlot]);
    return entries;
  }

  function ensurePromptGroups() {
    ensurePromptProfileId();
    const marker = `nordlys_prompt_groups_initialized::${getBaseProfileId()}`;
    if (readLocalStorage(marker) === "1") return;
    const original = readProfileBundle(getGroupProfileId("AB"));
    commitStorage([...profileEntries(getGroupProfileId("N"), original), [marker, "1"]]);
  }

  function setPromptGroup(group) {
    if (group !== "AB" && group !== "N") throw new Error("Ukjent promptgruppe.");
    ensurePromptGroups();
    const previousProfileId = getPromptProfileId();
    commitStorage([[GROUP_KEY, group]]);
    emitPromptManagerEvent("prompt-profile-changed", { previousProfileId, profileId: getPromptProfileId(), group });
    return group;
  }

  function getLegacyNamespaceHash() {
    const apiKey = sessionStorage.getItem("openai_api_key") || "";
    return hashString(apiKey);
  }

  function getProfileNamespaceHash(profileId) {
    return hashString(`profile:${normalizeProfileId(profileId)}`);
  }

  function migrateLegacyPromptsToProfileIfNeeded(profileId) {
    const pid = normalizeProfileId(profileId);
    if (!pid) return false;

    const newNs = getProfileNamespaceHash(pid);
    const migratedFlagKey = `prompt_migrated_v2_${newNs}`;

    if (readLocalStorage(migratedFlagKey, "") === "1") {
      return false;
    }

    const oldNs = getLegacyNamespaceHash();
    let copiedAny = false;

    for (let i = 1; i <= PROMPT_SLOT_COUNT; i++) {
      const slot = String(i);
      const oldKey = `customPrompt_${oldNs}_${slot}`;
      const newKey = `customPrompt_${newNs}_${slot}`;

      const newVal = readLocalStorage(newKey, "");
      if (newVal && newVal.trim()) continue;

      const oldVal = readLocalStorage(oldKey, "");
      if (!oldVal) continue;

      if (writeLocalStorage(newKey, oldVal)) {
        copiedAny = true;
      }
    }

    writeLocalStorage(migratedFlagKey, "1");

    if (copiedAny) {
      emitPromptManagerEvent("prompt-profile-migrated", {
        profileId: pid,
        namespaceHash: newNs,
      });
    }

    return copiedAny;
  }

  function setPromptProfileId(profileId) {
    const next = normalizeProfileId(profileId);
    const previous = getPromptProfileId();

    if (next) {
      writeLocalStorage(PROMPT_PROFILE_STORAGE_KEY, next);
      migrateLegacyPromptsToProfileIfNeeded(next);
    } else {
      removeLocalStorage(PROMPT_PROFILE_STORAGE_KEY);
    }

    const active = getPromptProfileId();
    emitPromptManagerEvent("prompt-profile-changed", {
      previousProfileId: previous,
      profileId: active,
      effectiveProfileId: getEffectiveProfileId(active),
    });

    return active;
  }

  function ensurePromptProfileId() {
    const existing = getBaseProfileId();
    if (existing) return getPromptProfileId();
    // Prompt profiles are now an internal compatibility detail. Existing
    // named profiles keep their namespace, while browsers without one move
    // their legacy API-key-based prompts into the single default namespace.
    return setPromptProfileId(DEFAULT_PROFILE_ID);
  }

  function resolveInputElement(inputOrSelector) {
    if (!inputOrSelector) return null;
    if (typeof inputOrSelector === "string") {
      try {
        return document.querySelector(inputOrSelector);
      } catch {
        return null;
      }
    }
    if (typeof inputOrSelector === "object" && "value" in inputOrSelector) {
      return inputOrSelector;
    }
    return null;
  }

  function hydratePromptProfileInput(inputOrSelector) {
    const input = resolveInputElement(inputOrSelector);
    if (!input) return "";

    const value = getPromptProfileId();
    if (typeof input.value === "string" && input.value !== value) {
      input.value = value;
    }
    return value;
  }

  function commitPromptProfileInput(inputOrValue) {
    if (typeof inputOrValue === "string") {
      return setPromptProfileId(inputOrValue);
    }

    const input = resolveInputElement(inputOrValue);
    const value = input && typeof input.value === "string" ? input.value : "";
    return setPromptProfileId(value);
  }

  function getPromptNamespaceHash(profileId) {
    const pid = normalizeProfileId(profileId) || getPromptProfileId();
    if (pid) {
      return getProfileNamespaceHash(pid);
    }
    return getLegacyNamespaceHash();
  }

  function getPromptStorageKey(slot, profileId) {
    const ns = getPromptNamespaceHash(profileId);
    return `customPrompt_${ns}_${slot}`;
  }

  // Formatting is separate from the plain prompt sent to the model.
  function validateFormatting(value, text) {
    if (!value || value.text !== text || !Array.isArray(value.ranges)) return { text, ranges: [] };
    return { text, ranges: value.ranges.slice(0, 10000).filter(r =>
      r && Number.isInteger(r.start) && Number.isInteger(r.end) && r.start >= 0 &&
      r.end > r.start && r.end <= text.length && (r.bold === true || r.underline === true)
    ).map(r => ({ start:r.start, end:r.end, bold:r.bold === true, underline:r.underline === true })) };
  }
  function getPromptFormatting(slot, profileId) {
    const text = getSlotPromptValue(slot, profileId);
    try { return validateFormatting(JSON.parse(readLocalStorage(getPromptStorageKey(slot, profileId) + "::format", "null")), text); }
    catch { return { text, ranges: [] }; }
  }
  function setPromptFormatting(slot, value, profileId) {
    const format = validateFormatting(value, getSlotPromptValue(slot, profileId));
    writeLocalStorage(getPromptStorageKey(slot, profileId) + "::format", JSON.stringify(format));
  }

  function getSelectedPromptSlot(profileId) {
    const raw = readLocalStorage(getSelectedSlotStorageKey(profileId), "");
    const normalized = normalizeSlotNumber(raw);
    return String(normalized || 1);
  }

  function setSelectedPromptSlot(slot, profileId) {
    const normalized = normalizeSlotNumber(slot);
    if (!normalized) return null;

    const key = getSelectedSlotStorageKey(profileId);
    writeLocalStorage(key, String(normalized));
    emitPromptManagerEvent("prompt-slot-selection-changed", {
      profileId: getEffectiveProfileId(profileId),
      slot: String(normalized),
    });
    return String(normalized);
  }

  function downloadTextFile(filename, text, mime = "application/json") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function saveTextFileWithPicker(filename, text, mime = "application/json") {
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [
            {
              description: "JSON",
              accept: { "application/json": [".json"] }
            }
          ]
        });
        const writable = await handle.createWritable();
        await writable.write(new Blob([text], { type: mime }));
        await writable.close();
        return true;
      } catch (err) {
        if (err && (err.name === "AbortError" || err.code === 20)) return false;
        console.warn("Save picker failed; falling back to auto-download:", err);
      }
    }

    downloadTextFile(filename, text, mime);
    return true;
  }

  function buildPromptExportBundle() {
    ensurePromptGroups();
    const groups = Object.fromEntries(["AB", "N"].map(group => [group, readProfileBundle(getGroupProfileId(group))]));
    const activeGroup = getPromptGroup();
    return {
      schema: "whisper.prompts", version: 3, exportedAt: new Date().toISOString(),
      profileId: getPromptProfileId(), activeGroup, groups,
      ...groups[activeGroup],
    };
  }

  async function exportPromptsToFile() {
    let payload;
    try {
      payload = buildPromptExportBundle();
    } catch (error) {
      console.warn("Cannot export prompts:", error);
      return false;
    }

    const date = new Date().toISOString().slice(0, 10);

    const saved = await saveTextFileWithPicker(
      `prompts-${date}.json`,
      JSON.stringify(payload, null, 2),
      "application/json"
    );
    if (!saved) return false;

    emitPromptManagerEvent("prompt-slots-exported", {
      profileId: payload.profileId,
      slotCount: PROMPT_SLOT_COUNT,
    });

    return true;
  }

  function validatePromptImportBundle(parsed, nested = false) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("The backup is empty or has an unsupported format.");
    }

    const slotsObj = parsed.slots;
    if (!slotsObj || typeof slotsObj !== "object" || Array.isArray(slotsObj)) {
      throw new Error("The backup is missing its prompt slots.");
    }

    const slots = {};
    for (let i = 1; i <= PROMPT_SLOT_COUNT; i++) {
      const key = String(i);
      const value = Object.prototype.hasOwnProperty.call(slotsObj, key)
        ? slotsObj[key]
        : "";
      slots[key] = value == null ? "" : String(value);
    }

    const slotNames = {};
    if (parsed.slotNames != null) {
      if (typeof parsed.slotNames !== "object" || Array.isArray(parsed.slotNames)) {
        throw new Error("The backup contains invalid prompt labels.");
      }
      for (let i = 1; i <= PROMPT_SLOT_COUNT; i++) {
        const key = String(i);
        const name = parsed.slotNames[key];
        if (name != null && String(name).trim()) {
          slotNames[key] = String(name).trim();
        }
      }
    }

    let groups;
    if (parsed.groups !== undefined && !nested) {
      if (!parsed.groups || !parsed.groups.AB || !parsed.groups.N || !["AB", "N"].includes(parsed.activeGroup)) {
        throw new Error("Sikkerhetskopien må inneholde både AB og N og en gyldig aktiv gruppe.");
      }
      groups = Object.fromEntries(["AB", "N"].map(group => [group, validatePromptImportBundle(parsed.groups[group], true)]));
    }

    return {
      schema: String(parsed.schema || ""),
      version: Number(parsed.version || 1),
      exportedAt: String(parsed.exportedAt || ""),
      profileId: normalizeProfileId(parsed.profileId),
      slots,
      formatting: Object.fromEntries(Object.keys(slots).map(slot => [slot, validateFormatting(parsed.formatting?.[slot], slots[slot])])),
      slotNames,
      selectedSlot: String(normalizeSlotNumber(parsed.selectedSlot) || 1),
      ...(groups ? { groups, activeGroup: parsed.activeGroup } : {}),
    };
  }

  function importPromptsFromBundle(parsed, options = {}) {
    const bundle = validatePromptImportBundle(parsed);
    const profileId = ensurePromptProfileId();
    const sourceProfileId = bundle.profileId;

    if (options.confirm !== false) {
      let message = String(options.confirmMessage || "").trim();
      if (!message) {
        message = bundle.groups ? "Erstatt begge promptgruppene (AB og N) med sikkerhetskopien?" : "Erstatt de 20 promptene i aktiv gruppe? Den andre gruppen beholdes.";
      }
      if (!window.confirm(message)) return false;
    }

    if (bundle.groups) {
      const entries = ["AB", "N"].flatMap(group => profileEntries(getGroupProfileId(group), bundle.groups[group]));
      entries.push([`nordlys_prompt_groups_initialized::${getBaseProfileId()}`, "1"], [GROUP_KEY, bundle.activeGroup]);
      commitStorage(entries);
      emitPromptManagerEvent("prompt-profile-changed", { profileId: getPromptProfileId(), group: getPromptGroup() });
    } else {
      // Older files replace only the visible group; the other clinic is retained.
      ensurePromptGroups();
      commitStorage(profileEntries(profileId, bundle));
    }

    emitPromptManagerEvent("prompt-slots-imported", {
      profileId: getPromptProfileId(),
      sourceProfileId,
      slotCount: PROMPT_SLOT_COUNT,
      hasSlotNames: Object.keys(bundle.slotNames).length > 0,
    });

    return true;
  }

  async function importPromptsFromFile(file, options = {}) {
    if (!file) return false;

    let text = "";
    try {
      text = await file.text();
    } catch (e) {
      console.warn("Failed to read import file:", e);
      return false;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      window.alert("Import failed: file is not valid JSON.");
      return false;
    }

    try {
      return importPromptsFromBundle(parsed, options);
    } catch (error) {
      window.alert(`Import failed: ${error?.message || "unsupported prompt backup"}`);
      return false;
    }
  }

  function normalizeSlotNumber(slot) {
    const n = Number.parseInt(String(slot), 10);
    if (!Number.isFinite(n) || n < 1 || n > PROMPT_SLOT_COUNT) return null;
    return n;
  }

  function getSlotPromptValue(slot, profileId) {
    return readLocalStorage(getPromptStorageKey(String(slot), profileId), "");
  }

  function setSlotPromptValue(slot, value, profileId) {
    if (getSlotPromptValue(slot, profileId) !== String(value ?? "")) removeLocalStorage(getPromptStorageKey(slot, profileId) + "::format");
    writeLocalStorage(getPromptStorageKey(String(slot), profileId), String(value ?? ""));
    emitPromptManagerEvent("prompt-slot-value-changed", {
      profileId: getEffectiveProfileId(profileId || getPromptProfileId()),
      slot: String(slot),
    });
  }

  function reorderPromptSlots(fromSlot, toSlot) {
    const from = normalizeSlotNumber(fromSlot);
    const to = normalizeSlotNumber(toSlot);
    const profileId = ensurePromptProfileId();

    if (!from || !to) {
      console.warn("Cannot reorder prompt slots: invalid slot.", { fromSlot, toSlot });
      return null;
    }
    if (from === to) return to;

    const formats = Object.fromEntries(Array.from({length:PROMPT_SLOT_COUNT}, (_,i) => [i+1, getPromptFormatting(i+1)]));
    const movedPrompt = getSlotPromptValue(from);
    const slotNames = loadSlotNames(profileId);
    const movedName = Object.prototype.hasOwnProperty.call(slotNames, String(from))
      ? slotNames[String(from)]
      : "";

    if (from < to) {
      for (let i = from; i < to; i++) {
        setSlotPromptValue(i, getSlotPromptValue(i + 1));
        setPromptFormatting(i, formats[i + 1]);
        const nextKey = String(i + 1);
        const currKey = String(i);
        if (Object.prototype.hasOwnProperty.call(slotNames, nextKey)) {
          slotNames[currKey] = slotNames[nextKey];
        } else {
          delete slotNames[currKey];
        }
      }
    } else {
      for (let i = from; i > to; i--) {
        setSlotPromptValue(i, getSlotPromptValue(i - 1));
        setPromptFormatting(i, formats[i - 1]);
        const prevKey = String(i - 1);
        const currKey = String(i);
        if (Object.prototype.hasOwnProperty.call(slotNames, prevKey)) {
          slotNames[currKey] = slotNames[prevKey];
        } else {
          delete slotNames[currKey];
        }
      }
    }

    setSlotPromptValue(to, movedPrompt);
    setPromptFormatting(to, formats[from]);
    if (movedName && String(movedName).trim()) {
      slotNames[String(to)] = String(movedName);
    } else {
      delete slotNames[String(to)];
    }

    saveSlotNames(profileId, slotNames);
    emitPromptManagerEvent("prompt-slots-reordered", {
      profileId,
      from: String(from),
      to: String(to),
    });
    return to;
  }

  function getPrompt(slot) {
    return getSlotPromptValue(slot);
  }

  function loadPrompt(slot) {
    const val = getPrompt(slot);
    const textarea = document.getElementById("customPrompt");
    if (textarea) {
      textarea.value = val || "";
      textarea.dispatchEvent(new Event("input"));
    }
    return val;
  }

  function savePrompt(slot, value) {
    setSlotPromptValue(slot, value);
  }

  return {
    PROMPT_SLOT_COUNT,
    getPromptGroup,
    setPromptGroup,
    ensurePromptGroups,
    getGroupProfileId,
    validateFormatting,
    getPromptFormatting,
    setPromptFormatting,
    getPrompt,
    loadPrompt,
    savePrompt,
    getPromptProfileId,
    setPromptProfileId,
    ensurePromptProfileId,
    hydratePromptProfileInput,
    commitPromptProfileInput,
    getPromptNamespaceHash,
    getPromptStorageKey,
    getSelectedPromptSlot,
    setSelectedPromptSlot,
    getSlotNames,
    getSlotDisplayName,
    setSlotDisplayName,
    reorderPromptSlots,
    buildPromptExportBundle,
    validatePromptImportBundle,
    importPromptsFromBundle,
    exportPromptsToFile,
    importPromptsFromFile,
  };
})();

