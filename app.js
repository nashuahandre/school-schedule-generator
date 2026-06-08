"use strict";

const STORAGE_KEY = "horario-alpha-state-v1";

const DAYS = [
  { id: "seg", label: "Segunda" },
  { id: "ter", label: "Terca" },
  { id: "qua", label: "Quarta" },
  { id: "qui", label: "Quinta" },
  { id: "sex", label: "Sexta" }
];

const KIND_LABELS = {
  lesson: "Aula",
  break: "Intervalo",
  lunch: "Almoco",
  other: "Outro"
};

const KIND_COLORS = {
  lesson: "#155e75",
  break: "#f5c542",
  lunch: "#86efac",
  other: "#7c3aed"
};

const COLOR_POOL = [
  "#155e75",
  "#1f7a4d",
  "#b45309",
  "#7c3aed",
  "#be123c",
  "#0369a1",
  "#64748b",
  "#c2410c"
];

let state = loadState();
let resizeState = null;
let pointerDrag = null;
let activeDropColumn = null;
let suppressNextClick = false;
let dialogDraft = null;

const els = {};

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  bindEvents();
  render();
});

function cacheElements() {
  els.saveStatus = document.querySelector("#save-status");
  els.importButton = document.querySelector("#import-json");
  els.exportButton = document.querySelector("#export-json");
  els.exportJsonCopy = document.querySelector("#export-json-copy");
  els.printButton = document.querySelector("#print-page");
  els.printCopy = document.querySelector("#print-page-copy");
  els.jsonFile = document.querySelector("#json-file");
  els.tabs = document.querySelectorAll(".tab-button");
  els.panels = document.querySelectorAll(".tab-panel");
  els.settingStart = document.querySelector("#setting-start");
  els.settingEnd = document.querySelector("#setting-end");
  els.settingSnap = document.querySelector("#setting-snap");
  els.settingZoom = document.querySelector("#setting-zoom");
  els.blockForm = document.querySelector("#block-form");
  els.blockName = document.querySelector("#block-name");
  els.blockDuration = document.querySelector("#block-duration");
  els.blockKind = document.querySelector("#block-kind");
  els.blockPalette = document.querySelector("#block-palette");
  els.selectedEmpty = document.querySelector("#selection-empty");
  els.selectedForm = document.querySelector("#selected-form");
  els.selectedTitle = document.querySelector("#selected-title");
  els.selectedDay = document.querySelector("#selected-day");
  els.selectedStart = document.querySelector("#selected-start");
  els.selectedDuration = document.querySelector("#selected-duration");
  els.selectedKind = document.querySelector("#selected-kind");
  els.selectedWarnings = document.querySelector("#selected-warnings");
  els.duplicateSelected = document.querySelector("#duplicate-selected");
  els.deleteSelected = document.querySelector("#delete-selected");
  els.resetDemo = document.querySelector("#reset-demo");
  els.copyMonday = document.querySelector("#copy-monday");
  els.clearWeek = document.querySelector("#clear-week");
  els.scheduleBoard = document.querySelector("#schedule-board");
  els.scheduleScroll = document.querySelector("#schedule-scroll");
  els.lessonRequestSearch = document.querySelector("#lesson-request-search");
  els.lessonRequestSummary = document.querySelector("#lesson-request-summary");
  els.lessonRequestList = document.querySelector("#lesson-request-list");
  els.lessonRequestBase = document.querySelector("#lesson-request-base");
  els.classManagerSearch = document.querySelector("#class-manager-search");
  els.classManagerList = document.querySelector("#class-manager-list");
  els.classDetailTitle = document.querySelector("#class-detail-title");
  els.classDetailSubtitle = document.querySelector("#class-detail-subtitle");
  els.classDetailBody = document.querySelector("#class-detail-body");
  els.classDetailEdit = document.querySelector("#class-detail-edit");
  els.classDetailSchedule = document.querySelector("#class-detail-schedule");
  els.scheduleSearch = document.querySelector("#schedule-search");
  els.scheduleTeachersList = document.querySelector("#schedule-teachers-list");
  els.scheduleClassesList = document.querySelector("#schedule-classes-list");
  els.scheduleViewerTitle = document.querySelector("#schedule-viewer-title");
  els.scheduleViewerSubtitle = document.querySelector("#schedule-viewer-subtitle");
  els.entityScheduleBoard = document.querySelector("#entity-schedule-board");
  els.entityScheduleScroll = document.querySelector("#entity-schedule-scroll");
  els.scheduleViewerEmpty = document.querySelector("#schedule-viewer-empty");
  els.openEntityButtons = document.querySelectorAll("[data-open-entity]");
  els.searchInputs = document.querySelectorAll("[data-search]");
  els.entityDialog = document.querySelector("#entity-dialog");
  els.entityDialogForm = document.querySelector("#entity-dialog-form");
  els.entityDialogTitle = document.querySelector("#entity-dialog-title");
  els.entityDialogBody = document.querySelector("#entity-dialog-body");
  els.entityDialogClose = document.querySelector("#entity-dialog-close");
  els.entityDialogCancel = document.querySelector("#entity-dialog-cancel");
  els.entityDialogSave = document.querySelector("#entity-dialog-save");
  els.entityDialogDelete = document.querySelector("#entity-dialog-delete");
  els.teacherGapPriority = document.querySelector("#teacher-gap-priority");
  els.defaultTeacherMax = document.querySelector("#default-teacher-max");
  els.lunchStart = document.querySelector("#lunch-start");
  els.lunchEnd = document.querySelector("#lunch-end");
  els.freeAfternoonCutoff = document.querySelector("#free-afternoon-cutoff");
  els.defaultFreeAfternoons = document.querySelector("#default-free-afternoons");
  els.constraintForm = document.querySelector("#constraint-form");
  els.constraintType = document.querySelector("#constraint-type");
  els.constraintEntity = document.querySelector("#constraint-entity");
  els.constraintDay = document.querySelector("#constraint-day");
  els.constraintStart = document.querySelector("#constraint-start");
  els.constraintEnd = document.querySelector("#constraint-end");
  els.constraintsList = document.querySelector("#constraints-list");
  els.validationSummary = document.querySelector("#validation-summary");
  els.runValidation = document.querySelector("#run-validation");
  els.projectSummary = document.querySelector("#project-summary");
  els.exportCsv = document.querySelector("#export-csv");
}

function bindEvents() {
  els.tabs.forEach((button) => {
    button.addEventListener("click", () => {
      state.ui.activeTab = button.dataset.tab;
      renderTabs();
      persist();
    });
  });

  [els.settingStart, els.settingEnd, els.settingSnap, els.settingZoom].forEach((input) => {
    input.addEventListener("input", () => {
      state.settings.start = els.settingStart.value || state.settings.start;
      state.settings.end = els.settingEnd.value || state.settings.end;
      state.settings.snap = Number(els.settingSnap.value);
      state.settings.slotHeight = Number(els.settingZoom.value);
      normalizePeriodsToSettings();
      persistAndRender();
    });
  });

  els.blockForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = els.blockName.value.trim();
    const duration = Number(els.blockDuration.value);
    const kind = els.blockKind.value;
    if (!title || !Number.isFinite(duration) || duration < 5) {
      return;
    }
    state.blockTypes.push({
      id: uid("block"),
      title,
      duration: snapDuration(duration),
      kind,
      color: COLOR_POOL[state.blockTypes.length % COLOR_POOL.length]
    });
    els.blockName.value = "";
    els.blockDuration.value = "50";
    persistAndRender();
  });

  els.blockPalette.addEventListener("pointerdown", (event) => {
    const block = event.target.closest("[data-block-id]");
    if (!block) return;
    const blockType = state.blockTypes.find((item) => item.id === block.dataset.blockId);
    if (!blockType) return;
    beginPointerDrag(event, {
      type: "template",
      blockId: blockType.id,
      title: blockType.title,
      duration: blockType.duration,
      color: blockType.color,
      kind: blockType.kind,
      offsetMinutes: 0
    });
  });

  els.scheduleBoard.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".resize-handle")) return;
    const eventEl = event.target.closest("[data-period-id]");
    if (!eventEl) return;
    const period = findPeriod(eventEl.dataset.periodId);
    if (!period) return;
    const rect = eventEl.getBoundingClientRect();
    const offsetSlots = Math.round((event.clientY - rect.top) / state.settings.slotHeight);
    const offsetMinutes = Math.max(0, offsetSlots * state.settings.snap);
    beginPointerDrag(event, {
      type: "period",
      periodId: period.id,
      title: period.title,
      duration: period.duration,
      color: period.color,
      kind: period.kind,
      offsetMinutes
    });
  });

  els.scheduleBoard.addEventListener("dragover", (event) => {
    const column = event.target.closest(".day-column");
    if (!column) return;
    event.preventDefault();
    column.classList.add("is-drop-target");
  });

  els.scheduleBoard.addEventListener("dragleave", (event) => {
    const column = event.target.closest(".day-column");
    if (!column) return;
    column.classList.remove("is-drop-target");
  });

  els.scheduleBoard.addEventListener("drop", (event) => {
    const column = event.target.closest(".day-column");
    if (!column) return;
    event.preventDefault();
    column.classList.remove("is-drop-target");
    const payload = parseDragPayload(event.dataTransfer.getData("application/json"));
    if (!payload) return;
    const day = column.dataset.day;
    if (payload.type === "template") {
      const block = state.blockTypes.find((item) => item.id === payload.blockId);
      if (!block) return;
      const start = yToStartMinutes(column, event.clientY, 0, block.duration);
      const period = {
        id: uid("period"),
        day,
        title: block.title,
        start: minutesToTime(start),
        duration: block.duration,
        kind: block.kind,
        color: block.color,
        note: ""
      };
      state.periods.push(period);
      state.ui.selectedPeriodId = period.id;
    }
    if (payload.type === "period") {
      const period = findPeriod(payload.periodId);
      if (!period) return;
      const start = yToStartMinutes(column, event.clientY, payload.offsetMinutes || 0, period.duration);
      period.day = day;
      period.start = minutesToTime(start);
      state.ui.selectedPeriodId = period.id;
    }
    persistAndRender();
  });

  els.scheduleBoard.addEventListener("click", (event) => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    const eventEl = event.target.closest("[data-period-id]");
    if (eventEl) {
      state.ui.selectedPeriodId = eventEl.dataset.periodId;
    } else if (event.target.closest(".day-column")) {
      state.ui.selectedPeriodId = null;
    }
    persistAndRender();
  });

  els.scheduleBoard.addEventListener("pointerdown", (event) => {
    const handle = event.target.closest(".resize-handle");
    if (!handle) return;
    event.preventDefault();
    event.stopPropagation();
    const eventEl = event.target.closest("[data-period-id]");
    const period = eventEl ? findPeriod(eventEl.dataset.periodId) : null;
    if (!period) return;
    resizeState = {
      id: period.id,
      startY: event.clientY,
      initialDuration: period.duration
    };
    state.ui.selectedPeriodId = period.id;
    document.addEventListener("pointermove", handleResizeMove);
    document.addEventListener("pointerup", handleResizeEnd, { once: true });
  });

  [els.selectedTitle, els.selectedDay, els.selectedStart, els.selectedDuration, els.selectedKind].forEach((input) => {
    input.addEventListener("input", updateSelectedPeriodFromForm);
  });

  els.duplicateSelected.addEventListener("click", () => {
    const period = selectedPeriod();
    if (!period) return;
    const duplicate = {
      ...period,
      id: uid("period"),
      title: `${period.title} copia`,
      start: minutesToTime(clampStart(timeToMinutes(period.start) + period.duration, period.duration))
    };
    state.periods.push(duplicate);
    state.ui.selectedPeriodId = duplicate.id;
    persistAndRender();
  });

  els.deleteSelected.addEventListener("click", () => {
    const period = selectedPeriod();
    if (!period) return;
    state.periods = state.periods.filter((item) => item.id !== period.id);
    state.ui.selectedPeriodId = null;
    persistAndRender();
  });

  els.resetDemo.addEventListener("click", () => {
    state = createDefaultState();
    persistAndRender();
  });

  els.copyMonday.addEventListener("click", () => {
    const monday = state.periods.filter((period) => period.day === "seg");
    const others = state.periods.filter((period) => period.day === "seg");
    state.periods = [...others];
    DAYS.filter((day) => day.id !== "seg").forEach((day) => {
      monday.forEach((period) => {
        state.periods.push({
          ...period,
          id: uid("period"),
          day: day.id
        });
      });
    });
    persistAndRender();
  });

  els.clearWeek.addEventListener("click", () => {
    if (!window.confirm("Limpar todos os blocos da semana?")) return;
    state.periods = [];
    state.ui.selectedPeriodId = null;
    persistAndRender();
  });

  els.openEntityButtons.forEach((button) => {
    button.addEventListener("click", () => openEntityDialog(button.dataset.openEntity));
  });

  els.searchInputs.forEach((input) => {
    input.addEventListener("input", renderEntities);
  });

  els.lessonRequestSearch.addEventListener("input", renderLessonRequests);
  els.classManagerSearch.addEventListener("input", renderClassManager);
  els.classDetailEdit.addEventListener("click", () => {
    if (!state.ui.activeClassId) return;
    openEntityDialog("classes", state.ui.activeClassId);
  });
  els.classDetailSchedule.addEventListener("click", () => {
    if (!state.ui.activeClassId) return;
    openScheduleView("classes", state.ui.activeClassId);
  });
  els.scheduleSearch.addEventListener("input", renderSchedulePicker);

  els.entityDialogClose.addEventListener("click", closeEntityDialog);
  els.entityDialogCancel.addEventListener("click", closeEntityDialog);
  els.entityDialogDelete.addEventListener("click", deleteDialogEntity);
  els.entityDialogForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveDialogEntity();
  });

  [els.teacherGapPriority, els.defaultTeacherMax, els.lunchStart, els.lunchEnd, els.freeAfternoonCutoff, els.defaultFreeAfternoons].forEach((input) => {
    input.addEventListener("input", () => {
      state.generator.teacherGapPriority = els.teacherGapPriority.value;
      state.generator.defaultTeacherMax = clamp(Number(els.defaultTeacherMax.value) || 22, 1, 40);
      state.generator.lunchStart = els.lunchStart.value || "12:00";
      state.generator.lunchEnd = els.lunchEnd.value || "14:00";
      state.generator.freeAfternoonCutoff = els.freeAfternoonCutoff.value || "13:10";
      state.generator.defaultFreeAfternoons = clamp(Number(els.defaultFreeAfternoons.value) || 0, 0, 5);
      persistAndRender();
    });
  });

  els.constraintType.addEventListener("change", renderConstraintEntityOptions);

  els.constraintForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!els.constraintEntity.value || !els.constraintStart.value || !els.constraintEnd.value) return;
    state.constraints.push({
      id: uid("constraint"),
      type: els.constraintType.value,
      entityId: els.constraintEntity.value,
      day: els.constraintDay.value,
      start: els.constraintStart.value,
      end: els.constraintEnd.value
    });
    persistAndRender();
  });

  els.runValidation.addEventListener("click", () => {
    renderValidation();
  });

  els.exportButton.addEventListener("click", exportJson);
  els.exportJsonCopy.addEventListener("click", exportJson);
  els.importButton.addEventListener("click", () => els.jsonFile.click());
  els.jsonFile.addEventListener("change", importJson);
  els.printButton.addEventListener("click", () => window.print());
  els.printCopy.addEventListener("click", () => window.print());
  els.exportCsv.addEventListener("click", exportCsv);
}

function render() {
  renderTabs();
  renderSettings();
  renderPalette();
  renderSelectedForm();
  renderBoard();
  renderEntities();
  renderLessonRequests();
  renderClassManager();
  renderScheduleViewer();
  renderGeneratorSettings();
  renderRuleForms();
  renderRules();
  renderValidation();
  renderSummary();
}

function renderTabs() {
  els.tabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === state.ui.activeTab);
  });
  els.panels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.panel === state.ui.activeTab);
  });
}

function renderSettings() {
  els.settingStart.value = state.settings.start;
  els.settingEnd.value = state.settings.end;
  els.settingSnap.value = String(state.settings.snap);
  els.settingZoom.value = String(state.settings.slotHeight);
}

function renderPalette() {
  els.blockPalette.innerHTML = state.blockTypes.map((block) => `
    <div class="block-template" data-block-id="${escapeAttr(block.id)}" style="--block-color: ${escapeAttr(block.color)}">
      <strong>${escapeHtml(block.title)}</strong>
      <span>${block.duration} min · ${escapeHtml(KIND_LABELS[block.kind] || "Outro")}</span>
    </div>
  `).join("");
}

function renderSelectedForm() {
  const period = selectedPeriod();
  const hasSelection = Boolean(period);
  els.selectedEmpty.classList.toggle("is-hidden", hasSelection);
  els.selectedForm.classList.toggle("is-hidden", !hasSelection);
  if (!period) return;

  els.selectedDay.innerHTML = DAYS.map((day) => (
    `<option value="${day.id}">${escapeHtml(day.label)}</option>`
  )).join("");
  els.selectedTitle.value = period.title;
  els.selectedDay.value = period.day;
  els.selectedStart.value = period.start;
  els.selectedDuration.value = String(period.duration);
  els.selectedKind.value = period.kind;

  const warnings = validatePeriod(period);
  els.selectedWarnings.innerHTML = warnings.map((warning) => (
    `<div class="warning">${escapeHtml(warning)}</div>`
  )).join("");
}

function renderBoard() {
  const start = timeToMinutes(state.settings.start);
  const end = timeToMinutes(state.settings.end);
  const snap = state.settings.snap;
  const slots = Math.max(1, Math.ceil((end - start) / snap));
  const height = slots * state.settings.slotHeight;
  document.documentElement.style.setProperty("--slot-height", `${state.settings.slotHeight}px`);
  els.scheduleBoard.style.setProperty("--slots", String(slots));

  const headers = [
    `<div class="time-header"></div>`,
    ...DAYS.map((day) => `<div class="day-header">${escapeHtml(day.label)}</div>`)
  ].join("");

  const marks = buildTimeMarks(start, end).map((mark) => {
    const top = ((mark - start) / snap) * state.settings.slotHeight;
    return `<div class="time-mark" style="top: ${top}px"><span>${minutesToTime(mark)}</span></div>`;
  }).join("");

  const axis = `<div class="time-axis" style="height: ${height}px">${marks}</div>`;
  const columns = DAYS.map((day) => {
    const periods = state.periods
      .filter((period) => period.day === day.id)
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
    const events = periods.map(renderPeriodBlock).join("");
    return `<div class="day-column" data-day="${day.id}" style="height: ${height}px">${events}</div>`;
  }).join("");

  els.scheduleBoard.innerHTML = headers + axis + columns;
}

function renderLessonRequests() {
  const requests = buildLessonRequests();
  const query = String(els.lessonRequestSearch.value || "").trim().toLowerCase();
  const filtered = requests.filter((request) => {
    const text = [
      request.className,
      request.subjectName,
      request.teacherText,
      request.roomText,
      request.semesterText,
      request.label,
      request.warnings.join(" ")
    ].join(" ").toLowerCase();
    return !query || text.includes(query);
  });

  els.lessonRequestBase.textContent = `Base ${baseLessonDuration()} min`;
  renderLessonRequestSummary(requests);

  if (!filtered.length) {
    els.lessonRequestList.innerHTML = `<div class="empty-selection">${query ? "Sem resultados." : "Ainda nao ha aulas a gerar. Define disciplinas dentro das turmas."}</div>`;
    return;
  }

  els.lessonRequestList.innerHTML = filtered.map((request) => `
    <article class="lesson-request ${request.warnings.length ? "has-warning" : ""}">
      <div>
        <strong>${escapeHtml(request.className)} · ${escapeHtml(request.subjectName)} · ${escapeHtml(request.label)}</strong>
        <div class="entity-meta">${request.blockCount} ${request.blockCount === 1 ? "aula" : "aulas"} seguidas · ${request.duration} min · ${escapeHtml(request.dayRule)} · formato ${escapeHtml(request.format)}</div>
        <div class="chip-row">
          <span class="chip">${escapeHtml(request.teacherText)}</span>
          <span class="chip">${escapeHtml(request.roomText)}</span>
          ${request.semesterText ? `<span class="chip">${escapeHtml(request.semesterText)}</span>` : ""}
        </div>
        ${request.warnings.length ? `<div class="warning-list compact">${request.warnings.map((warning) => `<div class="warning">${escapeHtml(warning)}</div>`).join("")}</div>` : ""}
      </div>
    </article>
  `).join("");
}

function renderLessonRequestSummary(requests) {
  const totalBlocks = requests.reduce((sum, request) => sum + request.blockCount, 0);
  const missingTeacher = requests.filter((request) => request.missingTeacher).length;
  const missingRoom = requests.filter((request) => request.missingRoom).length;
  const semesterCount = requests.filter((request) => request.semesterText).length;
  const invalidFormat = state.classRequirements.filter((requirement) => !isValidFormat(requirement.format)).length;
  const summary = [
    ["Aulas", requests.length],
    ["Blocos", totalBlocks],
    ["Sem professor", missingTeacher],
    ["Sem sala", missingRoom],
    ["Semestrais", semesterCount],
    ["Formatos invalidos", invalidFormat]
  ];
  els.lessonRequestSummary.innerHTML = summary.map(([label, value]) => `
    <div class="summary-card">
      <strong>${escapeHtml(String(value))}</strong>
      <span>${escapeHtml(label)}</span>
    </div>
  `).join("");
}

function buildLessonRequests() {
  const duration = baseLessonDuration();
  return state.classRequirements.flatMap((requirement) => {
    const segments = parseFormatSegments(requirement.format);
    if (!segments.length) {
      return [];
    }
    const schoolClass = state.entities.classes.find((item) => item.id === requirement.classId);
    const subject = state.entities.subjects.find((item) => item.id === requirement.subjectId);
    const assignments = state.teacherAssignments.filter((assignment) => (
      assignment.classId === requirement.classId &&
      assignment.subjectId === requirement.subjectId
    ));
    const mandatoryTeachers = assignments
      .filter((assignment) => assignment.mandatory)
      .map((assignment) => assignment.teacherId)
      .filter((teacherId) => entityExists("teachers", teacherId));
    const possibleTeachers = assignments
      .filter((assignment) => !assignment.mandatory)
      .map((assignment) => assignment.teacherId)
      .filter((teacherId) => entityExists("teachers", teacherId));
    const roomIds = state.subjectRooms
      .filter((link) => link.subjectId === requirement.subjectId)
      .map((link) => link.roomId)
      .filter((roomId) => entityExists("rooms", roomId));

    return segments.map((segment, index) => {
      const teacherText = teacherRequestText(mandatoryTeachers, possibleTeachers);
      const roomText = roomIds.length
        ? `${roomIds.length} ${roomIds.length === 1 ? "sala" : "salas"}`
        : "Sem sala";
      const semesterText = subjectSemesterText(subject);
      const warnings = [];
      if (!schoolClass) warnings.push("Turma em falta.");
      if (!subject) warnings.push("Disciplina em falta.");
      if (!mandatoryTeachers.length && !possibleTeachers.length) warnings.push("Sem professor associado.");
      if (!roomIds.length) warnings.push("Sem sala permitida.");
      if (subject?.semester && !subject.pairedSubjectId) warnings.push("Disciplina semestral sem disciplina-par.");
      return {
        id: `${requirement.id}_${index}`,
        classId: requirement.classId,
        className: schoolClass?.name || "Turma em falta",
        subjectId: requirement.subjectId,
        subjectName: subject?.name || "Disciplina em falta",
        format: requirement.format,
        sequenceIndex: index,
        blockCount: segment,
        duration: segment * duration,
        label: `${blockLabel(segment)} · dia ${index + 1}`,
        dayRule: dayRuleText(index, segments.length),
        mandatoryTeachers,
        possibleTeachers,
        teacherText,
        roomIds,
        roomText,
        semester: Boolean(subject?.semester),
        pairedSubjectId: subject?.pairedSubjectId || "",
        semesterText,
        missingTeacher: !mandatoryTeachers.length && !possibleTeachers.length,
        missingRoom: !roomIds.length,
        warnings
      };
    });
  });
}

function teacherRequestText(mandatoryTeachers, possibleTeachers) {
  if (mandatoryTeachers.length) {
    return `Obrigatorio: ${mandatoryTeachers.map((teacherId) => entityName("teachers", teacherId)).join(", ")}`;
  }
  if (possibleTeachers.length) {
    return `Possivel: ${possibleTeachers.map((teacherId) => entityName("teachers", teacherId)).join(", ")}`;
  }
  return "Sem professor";
}

function blockLabel(blockCount) {
  if (blockCount === 1) return "bloco simples";
  if (blockCount === 2) return "bloco duplo";
  if (blockCount === 3) return "bloco triplo";
  return `${blockCount} blocos seguidos`;
}

function dayRuleText(index, total) {
  if (total <= 1) return "pode ficar em qualquer dia";
  return `dia ${index + 1} de ${total}; tem de ficar noutro dia`;
}

function baseLessonDuration() {
  const lessonBlock = state.blockTypes.find((block) => block.kind === "lesson");
  if (lessonBlock?.duration) return Number(lessonBlock.duration);
  const lessonPeriod = state.periods.find((period) => period.kind === "lesson");
  return Number(lessonPeriod?.duration) || 50;
}

function renderClassManager() {
  ensureActiveClassSelection();
  const query = String(els.classManagerSearch.value || "").trim().toLowerCase();
  const items = state.entities.classes.filter((item) => {
    const text = `${item.name} ${entitySummary("classes", item)}`.toLowerCase();
    return !query || text.includes(query);
  });

  if (!items.length) {
    els.classManagerList.innerHTML = `<div class="empty-selection">${query ? "Sem resultados." : "Ainda nao ha turmas."}</div>`;
  } else {
    els.classManagerList.innerHTML = items.map((item) => {
      const active = state.ui.activeClassId === item.id;
      return `
        <button class="picker-item ${active ? "is-active" : ""}" type="button" data-class-manager-id="${escapeAttr(item.id)}">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(entitySummary("classes", item))}</span>
        </button>
      `;
    }).join("");
    els.classManagerList.querySelectorAll("[data-class-manager-id]").forEach((button) => {
      button.addEventListener("click", () => {
        state.ui.activeClassId = button.dataset.classManagerId;
        persistAndRender();
      });
    });
  }

  renderClassDetail();
}

function ensureActiveClassSelection() {
  if (state.ui.activeClassId && state.entities.classes.some((item) => item.id === state.ui.activeClassId)) return;
  state.ui.activeClassId = state.entities.classes[0]?.id || null;
}

function renderClassDetail() {
  const schoolClass = state.entities.classes.find((item) => item.id === state.ui.activeClassId);
  els.classDetailEdit.disabled = !schoolClass;
  els.classDetailSchedule.disabled = !schoolClass;

  if (!schoolClass) {
    els.classDetailTitle.textContent = "Seleciona uma turma";
    els.classDetailSubtitle.textContent = "Cria ou escolhe uma turma para ver o plano.";
    els.classDetailBody.innerHTML = `<div class="empty-selection">Ainda nao ha turmas configuradas.</div>`;
    return;
  }

  const requirements = state.classRequirements.filter((requirement) => requirement.classId === schoolClass.id);
  const lessons = lessonsForSchedule("classes", schoolClass.id);
  const lunch = lunchWindowForEntity("classes", schoolClass.id);
  const freeAfternoons = Number(schoolClass.freeAfternoons ?? state.generator.defaultFreeAfternoons);
  const totalBlocks = requirements.reduce((sum, requirement) => sum + formatBlockCount(requirement.format), 0);

  els.classDetailTitle.textContent = schoolClass.name;
  els.classDetailSubtitle.textContent = entitySummary("classes", schoolClass);
  els.classDetailBody.innerHTML = `
    <div class="summary-grid class-summary-grid">
      <div class="summary-card">
        <strong>${escapeHtml(String(requirements.length))}</strong>
        <span>disciplinas</span>
      </div>
      <div class="summary-card">
        <strong>${escapeHtml(String(totalBlocks))}</strong>
        <span>aulas semanais</span>
      </div>
      <div class="summary-card">
        <strong>${escapeHtml(String(freeAfternoons))}</strong>
        <span>tardes livres</span>
      </div>
      <div class="summary-card">
        <strong>${escapeHtml(String(lessons.length))}</strong>
        <span>aulas colocadas</span>
      </div>
    </div>

    <div class="class-detail-grid">
      <section class="modal-section">
        <h3>Regras da turma</h3>
        <div class="detail-line">
          <strong>Almoco</strong>
          <span>${escapeHtml(lunch.start)}-${escapeHtml(lunch.end)} · minimo ${baseLessonDuration()} min livres nos dias com aulas</span>
        </div>
        <div class="detail-line">
          <strong>Tarde livre</strong>
          <span>${escapeHtml(String(freeAfternoons))} dias sem aulas depois de ${escapeHtml(state.generator.freeAfternoonCutoff)}</span>
        </div>
      </section>

      <section class="modal-section">
        <h3>Disciplinas da turma</h3>
        <div class="relation-list class-requirements-list">
          ${requirements.length ? requirements.map((requirement) => renderClassRequirementDetail(schoolClass.id, requirement)).join("") : `<div class="empty-selection">Sem disciplinas configuradas para esta turma.</div>`}
        </div>
      </section>
    </div>
  `;
}

function renderClassRequirementDetail(classId, requirement) {
  const subject = state.entities.subjects.find((item) => item.id === requirement.subjectId);
  const formatOk = isValidFormat(requirement.format);
  const semester = subjectSemesterText(subject);
  return `
    <div class="relation-item detail-relation">
      <div>
        <strong>${escapeHtml(subject?.name || "Disciplina em falta")}</strong>
        <span>Formato ${escapeHtml(requirement.format)} · ${formatBlockCount(requirement.format)} aulas${formatOk ? "" : " · formato a rever"}</span>
        <div class="chip-row">
          <span class="chip">${escapeHtml(teacherSummaryForRequirement(classId, requirement.subjectId))}</span>
          <span class="chip">${escapeHtml(roomsSummaryForSubject(requirement.subjectId))}</span>
          ${semester ? `<span class="chip">${escapeHtml(semester)}</span>` : ""}
        </div>
      </div>
    </div>
  `;
}

function teacherSummaryForRequirement(classId, subjectId) {
  const assignments = state.teacherAssignments.filter((assignment) => assignment.classId === classId && assignment.subjectId === subjectId);
  if (!assignments.length) return "Sem professor";
  const mandatory = assignments.filter((assignment) => assignment.mandatory).map((assignment) => entityName("teachers", assignment.teacherId));
  const possible = assignments.filter((assignment) => !assignment.mandatory).map((assignment) => entityName("teachers", assignment.teacherId));
  const parts = [];
  if (mandatory.length) parts.push(`Obrigatorio: ${mandatory.join(", ")}`);
  if (possible.length) parts.push(`Possivel: ${possible.join(", ")}`);
  return parts.join(" · ");
}

function roomsSummaryForSubject(subjectId) {
  const roomIds = state.subjectRooms.filter((link) => link.subjectId === subjectId).map((link) => link.roomId);
  if (!roomIds.length) return "Sem sala";
  if (roomIds.length === state.entities.rooms.length && roomIds.length > 0) return "Todas as salas";
  return `${roomIds.length} ${roomIds.length === 1 ? "sala" : "salas"}`;
}

function subjectSemesterText(subject) {
  if (!subject?.semester) return "";
  const pair = subject.pairedSubjectId ? entityName("subjects", subject.pairedSubjectId) : "";
  return pair ? `Semestral com ${pair}` : "Semestral sem par";
}

function renderScheduleViewer() {
  ensureActiveScheduleSelection();
  renderSchedulePicker();
  renderEntityScheduleBoard();
}

function renderSchedulePicker() {
  const query = String(els.scheduleSearch.value || "").trim().toLowerCase();
  renderSchedulePickerList("teachers", els.scheduleTeachersList, query);
  renderSchedulePickerList("classes", els.scheduleClassesList, query);
}

function renderSchedulePickerList(type, container, query) {
  const items = state.entities[type].filter((item) => {
    const text = `${item.name} ${entitySummary(type, item)}`.toLowerCase();
    return !query || text.includes(query);
  });
  if (!items.length) {
    container.innerHTML = `<div class="empty-selection">${query ? "Sem resultados." : `Sem ${type === "teachers" ? "professores" : "turmas"}.`}</div>`;
    return;
  }
  container.innerHTML = items.map((item) => {
    const active = state.ui.activeSchedule?.type === type && state.ui.activeSchedule?.id === item.id;
    return `
      <button class="picker-item ${active ? "is-active" : ""}" type="button" data-schedule-type="${escapeAttr(type)}" data-id="${escapeAttr(item.id)}">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(entitySummary(type, item))}</span>
      </button>
    `;
  }).join("");
  container.querySelectorAll("[data-schedule-type]").forEach((button) => {
    button.addEventListener("click", () => {
      openScheduleView(button.dataset.scheduleType, button.dataset.id);
    });
  });
}

function renderEntityScheduleBoard() {
  const active = state.ui.activeSchedule;
  const entity = active ? state.entities[active.type]?.find((item) => item.id === active.id) : null;
  if (!active || !entity) {
    els.scheduleViewerTitle.textContent = "Seleciona um horario";
    els.scheduleViewerSubtitle.textContent = "Escolhe um professor ou uma turma na lista.";
    renderEmptyScheduleBoard(els.entityScheduleBoard);
    els.scheduleViewerEmpty.classList.add("is-hidden");
    return;
  }

  const label = active.type === "teachers" ? "Professor" : "Turma";
  els.scheduleViewerTitle.textContent = `${label}: ${entity.name}`;
  els.scheduleViewerSubtitle.textContent = active.type === "teachers"
    ? entitySummary("teachers", entity)
    : entitySummary("classes", entity);

  const lessons = lessonsForSchedule(active.type, active.id);
  els.scheduleViewerEmpty.classList.toggle("is-hidden", lessons.length > 0);
  renderReadOnlyScheduleBoard(els.entityScheduleBoard, lessons);
}

function renderEmptyScheduleBoard(target) {
  renderReadOnlyScheduleBoard(target, []);
}

function renderReadOnlyScheduleBoard(target, lessons) {
  const start = timeToMinutes(state.settings.start);
  const end = timeToMinutes(state.settings.end);
  const snap = state.settings.snap;
  const slots = Math.max(1, Math.ceil((end - start) / snap));
  const height = slots * state.settings.slotHeight;
  document.documentElement.style.setProperty("--slot-height", `${state.settings.slotHeight}px`);
  target.style.setProperty("--slots", String(slots));

  const headers = [
    `<div class="time-header"></div>`,
    ...DAYS.map((day) => `<div class="day-header">${escapeHtml(day.label)}</div>`)
  ].join("");
  const marks = buildTimeMarks(start, end).map((mark) => {
    const top = ((mark - start) / snap) * state.settings.slotHeight;
    return `<div class="time-mark" style="top: ${top}px"><span>${minutesToTime(mark)}</span></div>`;
  }).join("");
  const axis = `<div class="time-axis" style="height: ${height}px">${marks}</div>`;
  const columns = DAYS.map((day) => {
    const dayLessons = lessons
      .filter((lesson) => lesson.day === day.id)
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
    return `<div class="day-column" data-day="${day.id}" style="height: ${height}px">${dayLessons.map(renderReadOnlyLesson).join("")}</div>`;
  }).join("");
  target.innerHTML = headers + axis + columns;
}

function renderReadOnlyLesson(lesson) {
  const start = timeToMinutes(state.settings.start);
  const snap = state.settings.snap;
  const top = Math.max(0, ((timeToMinutes(lesson.start) - start) / snap) * state.settings.slotHeight);
  const height = Math.max(18, (lesson.duration / snap) * state.settings.slotHeight - 2);
  const end = minutesToTime(timeToMinutes(lesson.start) + lesson.duration);
  const title = lesson.title || lessonTitle(lesson);
  return `
    <div class="schedule-event is-readonly" data-kind="lesson"
      style="top: ${top}px; height: ${height}px; --event-color: ${escapeAttr(lesson.color || lessonColor(lesson))}">
      <div class="event-line">${escapeHtml(title)} ${escapeHtml(lesson.start)} - ${escapeHtml(end)}</div>
    </div>
  `;
}

function lessonsForSchedule(type, id) {
  return state.scheduledLessons.filter((lesson) => (
    type === "teachers" ? lesson.teacherId === id : lesson.classId === id
  ));
}

function lessonTitle(lesson) {
  const subject = entityName("subjects", lesson.subjectId);
  const schoolClass = entityName("classes", lesson.classId);
  const teacher = entityName("teachers", lesson.teacherId);
  if (state.ui.activeSchedule?.type === "teachers") return `${schoolClass} · ${subject}`;
  if (state.ui.activeSchedule?.type === "classes") return `${subject} · ${teacher}`;
  return `${schoolClass} · ${subject}`;
}

function lessonColor(lesson) {
  const index = state.entities.subjects.findIndex((subject) => subject.id === lesson.subjectId);
  return COLOR_POOL[index >= 0 ? index % COLOR_POOL.length : 0];
}

function openScheduleView(type, id) {
  state.ui.activeTab = "horarios";
  state.ui.activeSchedule = { type, id };
  persistAndRender();
}

function ensureActiveScheduleSelection() {
  const active = state.ui.activeSchedule;
  if (active && state.entities[active.type]?.some((item) => item.id === active.id)) return;
  const firstTeacher = state.entities.teachers[0];
  const firstClass = state.entities.classes[0];
  if (firstTeacher) {
    state.ui.activeSchedule = { type: "teachers", id: firstTeacher.id };
  } else if (firstClass) {
    state.ui.activeSchedule = { type: "classes", id: firstClass.id };
  } else {
    state.ui.activeSchedule = null;
  }
}

function renderPeriodBlock(period) {
  const start = timeToMinutes(state.settings.start);
  const snap = state.settings.snap;
  const top = Math.max(0, ((timeToMinutes(period.start) - start) / snap) * state.settings.slotHeight);
  const height = Math.max(18, (period.duration / snap) * state.settings.slotHeight - 2);
  const warnings = validatePeriod(period);
  const classes = [
    "schedule-event",
    state.ui.selectedPeriodId === period.id ? "is-selected" : "",
    warnings.length ? "is-invalid" : ""
  ].filter(Boolean).join(" ");

  return `
    <div class="${classes}" data-period-id="${escapeAttr(period.id)}" data-kind="${escapeAttr(period.kind)}"
      style="top: ${top}px; height: ${height}px; --event-color: ${escapeAttr(period.color || KIND_COLORS[period.kind] || KIND_COLORS.other)}">
      <div class="event-line">${escapeHtml(period.title)} ${escapeHtml(period.start)} - ${escapeHtml(minutesToTime(timeToMinutes(period.start) + period.duration))}</div>
      <div class="resize-handle" aria-hidden="true"></div>
    </div>
  `;
}

function renderEntities() {
  renderEntityList("teachers", "#teachers-list");
  renderEntityList("classes", "#classes-list");
  renderEntityList("rooms", "#rooms-list");
  renderEntityList("subjects", "#subjects-list");
}

function renderEntityList(type, selector) {
  const list = document.querySelector(selector);
  const query = String(document.querySelector(`[data-search="${type}"]`)?.value || "").trim().toLowerCase();
  const items = state.entities[type].filter((item) => {
    const text = `${item.name} ${entitySummary(type, item)}`.toLowerCase();
    return !query || text.includes(query);
  });
  if (!items.length) {
    list.innerHTML = `<div class="empty-selection">${query ? "Sem resultados." : "Ainda nao ha registos."}</div>`;
    return;
  }
  list.innerHTML = items.map((item) => `
    <div class="entity-item">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="entity-meta">${escapeHtml(entitySummary(type, item))}</div>
      </div>
      <div class="entity-actions">
        ${type === "teachers" || type === "classes" ? `<button class="edit-mini" type="button" data-view-schedule="${escapeAttr(type)}" data-id="${escapeAttr(item.id)}">Horario</button>` : ""}
        <button class="edit-mini" type="button" data-edit-entity="${escapeAttr(type)}" data-id="${escapeAttr(item.id)}">Editar</button>
        <button class="delete-mini" type="button" data-delete-entity="${escapeAttr(type)}" data-id="${escapeAttr(item.id)}" aria-label="Apagar ${escapeAttr(item.name)}">x</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-view-schedule]").forEach((button) => {
    button.addEventListener("click", () => {
      openScheduleView(button.dataset.viewSchedule, button.dataset.id);
    });
  });

  list.querySelectorAll("[data-edit-entity]").forEach((button) => {
    button.addEventListener("click", () => {
      openEntityDialog(button.dataset.editEntity, button.dataset.id);
    });
  });

  list.querySelectorAll("[data-delete-entity]").forEach((button) => {
    button.addEventListener("click", () => {
      deleteEntity(button.dataset.deleteEntity, button.dataset.id);
    });
  });
}

function entitySummary(type, item) {
  if (type === "teachers") {
    const assignments = state.teacherAssignments.filter((assignment) => assignment.teacherId === item.id);
    const mandatory = assignments.filter((assignment) => assignment.mandatory).length;
    const min = Number(item.minLessons ?? state.generator.defaultTeacherMax);
    const max = Number(item.maxLessons ?? state.generator.defaultTeacherMax);
    const load = min === max ? `${max} aulas` : `${min}-${max} aulas`;
    const lunch = lunchWindowForEntity(type, item.id);
    if (!assignments.length) return `${load} · almoco ${lunch.start}-${lunch.end} · sem turmas associadas`;
    return `${load} · almoco ${lunch.start}-${lunch.end} · ${assignments.length} associacoes · ${mandatory} obrigatorias`;
  }
  if (type === "classes") {
    const requirements = state.classRequirements.filter((requirement) => requirement.classId === item.id);
    const freeAfternoons = Number(item.freeAfternoons ?? state.generator.defaultFreeAfternoons);
    const lunch = lunchWindowForEntity(type, item.id);
    if (!requirements.length) return `${freeAfternoons} tardes livres · almoco ${lunch.start}-${lunch.end} · sem disciplinas`;
    return `${freeAfternoons} tardes livres · almoco ${lunch.start}-${lunch.end} · ${requirements.length} disciplinas`;
  }
  if (type === "rooms") {
    const subjectCount = state.subjectRooms.filter((link) => link.roomId === item.id).length;
    const features = item.features ? ` · ${item.features}` : "";
    return `${subjectCount} disciplinas podem usar${features}`;
  }
  if (type === "subjects") {
    const roomCount = state.subjectRooms.filter((link) => link.subjectId === item.id).length;
    const semester = subjectSemesterText(item);
    const roomText = !roomCount
      ? "Sem salas permitidas"
      : roomCount === state.entities.rooms.length && roomCount > 0
        ? "Todas as salas"
        : `${roomCount} salas permitidas`;
    return semester ? `${roomText} · ${semester}` : roomText;
  }
  return "";
}

function openEntityDialog(type, id = null) {
  const entity = id ? state.entities[type].find((item) => item.id === id) : null;
  dialogDraft = {
    type,
    id,
    name: entity?.name || "",
    minLessons: Number(entity?.minLessons ?? state.generator.defaultTeacherMax),
    maxLessons: Number(entity?.maxLessons ?? state.generator.defaultTeacherMax),
    freeAfternoons: Number(entity?.freeAfternoons ?? state.generator.defaultFreeAfternoons),
    lunchStart: entity?.lunchStart || state.generator.lunchStart,
    lunchEnd: entity?.lunchEnd || state.generator.lunchEnd,
    features: entity?.features || entity?.meta || "",
    semester: Boolean(entity?.semester),
    pairedSubjectId: entity?.pairedSubjectId || "",
    assignments: id
      ? state.teacherAssignments
        .filter((assignment) => assignment.teacherId === id)
        .map((assignment) => ({ ...assignment }))
      : [],
    roomIds: id
      ? state.subjectRooms
        .filter((link) => link.subjectId === id)
        .map((link) => link.roomId)
      : [],
    requirements: id
      ? state.classRequirements
        .filter((requirement) => requirement.classId === id)
        .map((requirement) => ({ ...requirement }))
      : []
  };

  els.entityDialogTitle.textContent = `${id ? "Editar" : "Criar"} ${entityTypeLabel(type).toLowerCase()}`;
  els.entityDialogDelete.classList.toggle("is-hidden", !id);
  renderEntityDialogBody();
  els.entityDialog.showModal();
}

function closeEntityDialog() {
  dialogDraft = null;
  els.entityDialog.close();
}

function renderEntityDialogBody() {
  if (!dialogDraft) return;
  const type = dialogDraft.type;
  if (type === "teachers") {
    els.entityDialogBody.innerHTML = renderTeacherDialog();
  }
  if (type === "classes") {
    els.entityDialogBody.innerHTML = renderClassDialog();
  }
  if (type === "rooms") {
    els.entityDialogBody.innerHTML = renderRoomDialog();
  }
  if (type === "subjects") {
    els.entityDialogBody.innerHTML = renderSubjectDialog();
  }
  bindEntityDialogBody();
}

function renderTeacherDialog() {
  return `
    <div class="modal-grid">
      ${renderNameField("Nome do professor")}
      <section class="modal-section">
        <h3>Carga horaria</h3>
        <div class="form-grid two-columns">
          <label>
            Minimo de aulas
            <input id="modal-min-lessons" type="number" min="0" max="40" value="${escapeAttr(dialogDraft.minLessons)}">
          </label>
          <label>
            Maximo de aulas
            <input id="modal-max-lessons" type="number" min="1" max="40" value="${escapeAttr(dialogDraft.maxLessons)}">
          </label>
        </div>
      </section>
      <section class="modal-section">
        <h3>Almoco</h3>
        <div class="form-grid two-columns">
          <label>
            Inicio
            <input id="modal-lunch-start" type="time" step="300" value="${escapeAttr(dialogDraft.lunchStart)}">
          </label>
          <label>
            Fim
            <input id="modal-lunch-end" type="time" step="300" value="${escapeAttr(dialogDraft.lunchEnd)}">
          </label>
        </div>
        <p class="helper-text">Nos dias com aulas, o horario tem de deixar pelo menos um bloco livre dentro desta janela.</p>
      </section>
      <section class="modal-section">
        <h3>Turmas e disciplinas</h3>
        <div class="modal-tool-row">
          <select id="modal-assignment-class">${optionsHtml(state.entities.classes, "Turma")}</select>
          <select id="modal-assignment-subject">${optionsHtml(state.entities.subjects, "Disciplina")}</select>
          <label class="inline-checkbox">
            <input id="modal-assignment-mandatory" type="checkbox">
            Obrigatoria
          </label>
          <button id="modal-add-assignment" class="button secondary" type="button">Adicionar</button>
        </div>
        <div class="relation-list">
          ${dialogDraft.assignments.length ? dialogDraft.assignments.map((assignment, index) => `
            <div class="relation-item">
              <div>
                <strong>${escapeHtml(entityName("classes", assignment.classId))} · ${escapeHtml(entityName("subjects", assignment.subjectId))}</strong>
                <span>${assignment.mandatory ? "Obrigatoria" : "Possibilidade"}</span>
              </div>
              <button class="delete-mini" type="button" data-remove-assignment="${index}">x</button>
            </div>
          `).join("") : `<div class="empty-selection">Sem associacoes. Cria turmas e disciplinas primeiro, depois associa aqui.</div>`}
        </div>
      </section>
    </div>
  `;
}

function renderClassDialog() {
  return `
    <div class="modal-grid">
      ${renderNameField("Nome da turma")}
      <section class="modal-section">
        <h3>Tardes livres</h3>
        <label>
          Tardes livres desejadas
          <input id="modal-free-afternoons" type="number" min="0" max="5" value="${escapeAttr(dialogDraft.freeAfternoons)}">
        </label>
        <p class="helper-text">Uma tarde livre significa nao ter aulas depois das ${escapeHtml(state.generator.freeAfternoonCutoff)}.</p>
      </section>
      <section class="modal-section">
        <h3>Almoco</h3>
        <div class="form-grid two-columns">
          <label>
            Inicio
            <input id="modal-lunch-start" type="time" step="300" value="${escapeAttr(dialogDraft.lunchStart)}">
          </label>
          <label>
            Fim
            <input id="modal-lunch-end" type="time" step="300" value="${escapeAttr(dialogDraft.lunchEnd)}">
          </label>
        </div>
        <p class="helper-text">Esta turma precisa de pelo menos um bloco livre dentro desta janela em cada dia com aulas.</p>
      </section>
      <section class="modal-section">
        <h3>Disciplinas da turma</h3>
        <div class="modal-tool-row">
          <select id="modal-requirement-subject">${optionsHtml(state.entities.subjects, "Disciplina")}</select>
          <input id="modal-requirement-format" type="text" placeholder="Formato: 1+1, 2+1, 2+2">
          <button id="modal-add-requirement" class="button secondary" type="button">Adicionar</button>
        </div>
        <p class="helper-text">Ex.: 2+1 significa 2 aulas seguidas num dia e 1 aula solta noutro dia. 2+2+1 usa tres dias diferentes.</p>
        <div class="relation-list">
          ${dialogDraft.requirements.length ? dialogDraft.requirements.map((requirement, index) => `
            <div class="relation-item">
              <div>
                <strong>${escapeHtml(entityName("subjects", requirement.subjectId))}</strong>
                <span>Formato ${escapeHtml(requirement.format)}</span>
              </div>
              <button class="delete-mini" type="button" data-remove-requirement="${index}">x</button>
            </div>
          `).join("") : `<div class="empty-selection">Sem disciplinas configuradas para esta turma.</div>`}
        </div>
      </section>
    </div>
  `;
}

function renderRoomDialog() {
  return `
    <div class="modal-grid">
      ${renderNameField("Nome da sala")}
      <label>
        Caracteristicas
        <input id="modal-features" type="text" value="${escapeAttr(dialogDraft.features)}" placeholder="computadores, laboratorio, quadro">
      </label>
    </div>
  `;
}

function renderSubjectDialog() {
  const pairOptions = state.entities.subjects
    .filter((subject) => subject.id !== dialogDraft.id)
    .map((subject) => `<option value="${escapeAttr(subject.id)}" ${subject.id === dialogDraft.pairedSubjectId ? "selected" : ""}>${escapeHtml(subject.name)}</option>`)
    .join("");
  return `
    <div class="modal-grid">
      ${renderNameField("Nome da disciplina")}
      <section class="modal-section">
        <h3>Semestres</h3>
        <label class="inline-checkbox">
          <input id="modal-subject-semester" type="checkbox" ${dialogDraft.semester ? "checked" : ""}>
          Disciplina semestral
        </label>
        <label>
          Intercala com
          <select id="modal-subject-pair">
            <option value="">Sem disciplina-par</option>
            ${pairOptions}
          </select>
        </label>
        <p class="helper-text">Usa isto para casos como TIC e Cidadania: ocupam o mesmo tipo de slot, mas alternam por semestre.</p>
      </section>
      <section class="modal-section">
        <h3>Salas onde pode ser dada</h3>
        <div class="modal-tool-row">
          <select id="modal-room-select">${optionsHtml(state.entities.rooms, "Sala")}</select>
          <button id="modal-add-room" class="button secondary" type="button">Adicionar</button>
          <button id="modal-all-rooms" class="button secondary" type="button">Todas</button>
          <button id="modal-clear-rooms" class="button secondary" type="button">Limpar</button>
        </div>
        <div class="chip-row">
          ${dialogDraft.roomIds.length ? dialogDraft.roomIds.map((roomId) => `
            <span class="chip">
              ${escapeHtml(entityName("rooms", roomId))}
              <button type="button" data-remove-room="${escapeAttr(roomId)}">x</button>
            </span>
          `).join("") : `<div class="empty-selection">Ainda nao ha salas permitidas para esta disciplina.</div>`}
        </div>
      </section>
    </div>
  `;
}

function renderNameField(placeholder) {
  return `
    <label>
      Nome
      <input id="modal-name" type="text" value="${escapeAttr(dialogDraft.name)}" placeholder="${escapeAttr(placeholder)}" required>
    </label>
  `;
}

function bindEntityDialogBody() {
  const nameInput = document.querySelector("#modal-name");
  nameInput?.addEventListener("input", () => {
    dialogDraft.name = nameInput.value;
  });

  const featuresInput = document.querySelector("#modal-features");
  featuresInput?.addEventListener("input", () => {
    dialogDraft.features = featuresInput.value;
  });

  const minLessonsInput = document.querySelector("#modal-min-lessons");
  minLessonsInput?.addEventListener("input", () => {
    dialogDraft.minLessons = clamp(Number(minLessonsInput.value) || 0, 0, 40);
  });

  const maxLessonsInput = document.querySelector("#modal-max-lessons");
  maxLessonsInput?.addEventListener("input", () => {
    dialogDraft.maxLessons = clamp(Number(maxLessonsInput.value) || state.generator.defaultTeacherMax, 1, 40);
  });

  const freeAfternoonsInput = document.querySelector("#modal-free-afternoons");
  freeAfternoonsInput?.addEventListener("input", () => {
    dialogDraft.freeAfternoons = clamp(Number(freeAfternoonsInput.value) || 0, 0, 5);
  });

  const lunchStartInput = document.querySelector("#modal-lunch-start");
  lunchStartInput?.addEventListener("input", () => {
    dialogDraft.lunchStart = lunchStartInput.value || state.generator.lunchStart;
  });

  const lunchEndInput = document.querySelector("#modal-lunch-end");
  lunchEndInput?.addEventListener("input", () => {
    dialogDraft.lunchEnd = lunchEndInput.value || state.generator.lunchEnd;
  });

  const semesterInput = document.querySelector("#modal-subject-semester");
  semesterInput?.addEventListener("change", () => {
    dialogDraft.semester = Boolean(semesterInput.checked);
  });

  const pairInput = document.querySelector("#modal-subject-pair");
  pairInput?.addEventListener("change", () => {
    dialogDraft.pairedSubjectId = pairInput.value;
  });

  document.querySelector("#modal-add-assignment")?.addEventListener("click", () => {
    const classId = document.querySelector("#modal-assignment-class")?.value;
    const subjectId = document.querySelector("#modal-assignment-subject")?.value;
    const mandatory = Boolean(document.querySelector("#modal-assignment-mandatory")?.checked);
    if (!classId || !subjectId) return;
    const existing = dialogDraft.assignments.find((assignment) => assignment.classId === classId && assignment.subjectId === subjectId);
    if (existing) {
      existing.mandatory = mandatory;
    } else {
      dialogDraft.assignments.push({ id: uid("teacher_assignment"), classId, subjectId, mandatory });
    }
    renderEntityDialogBody();
  });

  document.querySelectorAll("[data-remove-assignment]").forEach((button) => {
    button.addEventListener("click", () => {
      dialogDraft.assignments.splice(Number(button.dataset.removeAssignment), 1);
      renderEntityDialogBody();
    });
  });

  document.querySelector("#modal-add-requirement")?.addEventListener("click", () => {
    const subjectId = document.querySelector("#modal-requirement-subject")?.value;
    const format = String(document.querySelector("#modal-requirement-format")?.value || "").trim();
    if (!subjectId || !format) return;
    const existing = dialogDraft.requirements.find((requirement) => requirement.subjectId === subjectId);
    if (existing) {
      existing.format = format;
    } else {
      dialogDraft.requirements.push({ id: uid("class_requirement"), subjectId, format });
    }
    renderEntityDialogBody();
  });

  document.querySelectorAll("[data-remove-requirement]").forEach((button) => {
    button.addEventListener("click", () => {
      dialogDraft.requirements.splice(Number(button.dataset.removeRequirement), 1);
      renderEntityDialogBody();
    });
  });

  document.querySelector("#modal-add-room")?.addEventListener("click", () => {
    const roomId = document.querySelector("#modal-room-select")?.value;
    if (!roomId || dialogDraft.roomIds.includes(roomId)) return;
    dialogDraft.roomIds.push(roomId);
    renderEntityDialogBody();
  });

  document.querySelector("#modal-all-rooms")?.addEventListener("click", () => {
    dialogDraft.roomIds = state.entities.rooms.map((room) => room.id);
    renderEntityDialogBody();
  });

  document.querySelector("#modal-clear-rooms")?.addEventListener("click", () => {
    dialogDraft.roomIds = [];
    renderEntityDialogBody();
  });

  document.querySelectorAll("[data-remove-room]").forEach((button) => {
    button.addEventListener("click", () => {
      dialogDraft.roomIds = dialogDraft.roomIds.filter((roomId) => roomId !== button.dataset.removeRoom);
      renderEntityDialogBody();
    });
  });
}

function saveDialogEntity() {
  if (!dialogDraft) return;
  dialogDraft.name = String(document.querySelector("#modal-name")?.value || "").trim();
  dialogDraft.features = String(document.querySelector("#modal-features")?.value || "").trim();
  dialogDraft.minLessons = clamp(Number(document.querySelector("#modal-min-lessons")?.value) || 0, 0, 40);
  dialogDraft.maxLessons = clamp(Number(document.querySelector("#modal-max-lessons")?.value) || state.generator.defaultTeacherMax, 1, 40);
  dialogDraft.freeAfternoons = clamp(Number(document.querySelector("#modal-free-afternoons")?.value) || 0, 0, 5);
  dialogDraft.lunchStart = document.querySelector("#modal-lunch-start")?.value || state.generator.lunchStart;
  dialogDraft.lunchEnd = document.querySelector("#modal-lunch-end")?.value || state.generator.lunchEnd;
  dialogDraft.semester = Boolean(document.querySelector("#modal-subject-semester")?.checked);
  dialogDraft.pairedSubjectId = document.querySelector("#modal-subject-pair")?.value || "";
  if (!dialogDraft.name) return;

  const type = dialogDraft.type;
  let id = dialogDraft.id;
  if (!id) {
    id = uid(type);
    state.entities[type].push({ id, name: dialogDraft.name });
  }

  const entity = state.entities[type].find((item) => item.id === id);
  if (!entity) return;
  entity.name = dialogDraft.name;
  if (type === "teachers") {
    entity.minLessons = dialogDraft.minLessons;
    entity.maxLessons = dialogDraft.maxLessons;
    entity.lunchStart = dialogDraft.lunchStart;
    entity.lunchEnd = dialogDraft.lunchEnd;
  }
  if (type === "classes") {
    entity.freeAfternoons = dialogDraft.freeAfternoons;
    entity.lunchStart = dialogDraft.lunchStart;
    entity.lunchEnd = dialogDraft.lunchEnd;
  }
  if (type === "rooms") {
    entity.features = dialogDraft.features;
    entity.meta = dialogDraft.features;
  }
  if (type === "subjects") {
    entity.semester = dialogDraft.semester;
    entity.pairedSubjectId = dialogDraft.semester ? dialogDraft.pairedSubjectId : "";
  }

  if (type === "teachers") {
    state.teacherAssignments = state.teacherAssignments.filter((assignment) => assignment.teacherId !== id);
    dialogDraft.assignments.forEach((assignment) => {
      state.teacherAssignments.push({
        id: assignment.id || uid("teacher_assignment"),
        teacherId: id,
        classId: assignment.classId,
        subjectId: assignment.subjectId,
        mandatory: Boolean(assignment.mandatory)
      });
    });
  }

  if (type === "subjects") {
    state.subjectRooms = state.subjectRooms.filter((link) => link.subjectId !== id);
    dialogDraft.roomIds.forEach((roomId) => {
      state.subjectRooms.push({
        id: uid("subject_room"),
        subjectId: id,
        roomId
      });
    });
  }

  if (type === "classes") {
    state.ui.activeClassId = id;
    state.classRequirements = state.classRequirements.filter((requirement) => requirement.classId !== id);
    dialogDraft.requirements.forEach((requirement) => {
      state.classRequirements.push({
        id: requirement.id || uid("class_requirement"),
        classId: id,
        subjectId: requirement.subjectId,
        format: requirement.format
      });
    });
  }

  closeEntityDialog();
  persistAndRender();
}

function deleteDialogEntity() {
  if (!dialogDraft?.id) return closeEntityDialog();
  deleteEntity(dialogDraft.type, dialogDraft.id);
  closeEntityDialog();
}

function renderRuleForms() {
  els.constraintDay.innerHTML = DAYS.map((day) => `<option value="${day.id}">${escapeHtml(day.label)}</option>`).join("");
  if (!els.constraintStart.value) els.constraintStart.value = state.settings.start;
  if (!els.constraintEnd.value) els.constraintEnd.value = minutesToTime(Math.min(timeToMinutes(state.settings.end), timeToMinutes(state.settings.start) + 50));
  renderConstraintEntityOptions();
}

function renderGeneratorSettings() {
  els.teacherGapPriority.value = state.generator.teacherGapPriority;
  els.defaultTeacherMax.value = String(state.generator.defaultTeacherMax);
  els.lunchStart.value = state.generator.lunchStart;
  els.lunchEnd.value = state.generator.lunchEnd;
  els.freeAfternoonCutoff.value = state.generator.freeAfternoonCutoff;
  els.defaultFreeAfternoons.value = String(state.generator.defaultFreeAfternoons);
}

function renderOptions(select, items, placeholder) {
  const current = select.value;
  select.innerHTML = [
    `<option value="">${escapeHtml(placeholder)}</option>`,
    ...items.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)}</option>`)
  ].join("");
  if (items.some((item) => item.id === current)) {
    select.value = current;
  }
}

function optionsHtml(items, placeholder) {
  return [
    `<option value="">${escapeHtml(placeholder)}</option>`,
    ...items.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)}</option>`)
  ].join("");
}

function renderConstraintEntityOptions() {
  const type = els.constraintType.value;
  renderOptions(els.constraintEntity, state.entities[type] || [], entityTypeLabel(type));
}

function renderRules() {
  if (!state.constraints.length) {
    els.constraintsList.innerHTML = `<div class="empty-selection">Adiciona bloqueios de disponibilidade para professores, turmas ou salas.</div>`;
  } else {
    els.constraintsList.innerHTML = state.constraints.map((rule) => {
      const day = DAYS.find((item) => item.id === rule.day)?.label || rule.day;
      return `
        <div class="rule-item">
          <div>
            <strong>${escapeHtml(entityName(rule.type, rule.entityId))}</strong>
            <div class="rule-meta">${escapeHtml(entityTypeLabel(rule.type))} · ${escapeHtml(day)} · ${escapeHtml(rule.start)}-${escapeHtml(rule.end)}</div>
          </div>
          <button class="delete-mini" type="button" data-delete-constraint="${escapeAttr(rule.id)}" aria-label="Apagar bloqueio">x</button>
        </div>
      `;
    }).join("");
  }

  els.constraintsList.querySelectorAll("[data-delete-constraint]").forEach((button) => {
    button.addEventListener("click", () => {
      state.constraints = state.constraints.filter((rule) => rule.id !== button.dataset.deleteConstraint);
      persistAndRender();
    });
  });
}

function renderValidation() {
  const issues = collectIssues();
  if (!issues.length) {
    els.validationSummary.innerHTML = `
      <div class="validation-item ok">
        <div>
          <strong>Sem problemas criticos no alpha.</strong>
          <div class="rule-meta">O modelo de tempos esta coerente e os dados base podem ser usados na proxima fase do gerador.</div>
        </div>
      </div>
    `;
    return;
  }
  els.validationSummary.innerHTML = issues.map((issue) => `
    <div class="validation-item ${escapeAttr(issue.level)}">
      <div>
        <strong>${escapeHtml(issue.title)}</strong>
        <div class="rule-meta">${escapeHtml(issue.detail)}</div>
      </div>
    </div>
  `).join("");
}

function renderSummary() {
  const lessonMinutes = state.periods
    .filter((period) => period.kind === "lesson")
    .reduce((sum, period) => sum + period.duration, 0);
  const requests = buildLessonRequests();
  const summary = [
    ["Blocos", state.periods.length],
    ["Minutos de aula", lessonMinutes],
    ["Aulas a gerar", requests.length],
    ["Blocos a gerar", requests.reduce((sum, request) => sum + request.blockCount, 0)],
    ["Professores", state.entities.teachers.length],
    ["Turmas", state.entities.classes.length],
    ["Salas", state.entities.rooms.length],
    ["Disciplinas", state.entities.subjects.length],
    ["Semestrais", state.entities.subjects.filter((subject) => subject.semester).length],
    ["Assoc. prof.", state.teacherAssignments.length],
    ["Plano turmas", state.classRequirements.length],
    ["Salas/discip.", state.subjectRooms.length],
    ["Bloqueios", state.constraints.length]
  ];
  els.projectSummary.innerHTML = summary.map(([label, value]) => `
    <div class="summary-card">
      <strong>${escapeHtml(String(value))}</strong>
      <span>${escapeHtml(label)}</span>
    </div>
  `).join("");
}

function beginPointerDrag(event, payload) {
  if (event.button !== undefined && event.button !== 0) return;
  pointerDrag = {
    ...payload,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    moved: false,
    ghost: null
  };
  event.preventDefault();
  document.addEventListener("pointermove", handlePointerDragMove);
  document.addEventListener("pointerup", handlePointerDragEnd, { once: true });
}

function handlePointerDragMove(event) {
  if (!pointerDrag) return;
  pointerDrag.lastX = event.clientX;
  pointerDrag.lastY = event.clientY;
  const distance = Math.hypot(event.clientX - pointerDrag.startX, event.clientY - pointerDrag.startY);
  if (!pointerDrag.moved && distance < 5) {
    return;
  }
  if (!pointerDrag.moved) {
    pointerDrag.moved = true;
    pointerDrag.ghost = createDragGhost(pointerDrag);
    document.body.append(pointerDrag.ghost);
  }
  updateDragGhost(pointerDrag.ghost, event.clientX, event.clientY);
  updateActiveDropColumn(event.clientX, event.clientY);
}

function handlePointerDragEnd() {
  document.removeEventListener("pointermove", handlePointerDragMove);
  if (!pointerDrag) return;
  const dropColumn = activeDropColumn;
  const payload = pointerDrag;
  clearActiveDropColumn();
  if (payload.ghost) {
    payload.ghost.remove();
  }
  pointerDrag = null;

  if (!payload.moved || !dropColumn) {
    return;
  }

  applyPointerDrop(payload, dropColumn);
  suppressNextClick = true;
  window.setTimeout(() => {
    suppressNextClick = false;
  }, 0);
}

function createDragGhost(payload) {
  const ghost = document.createElement("div");
  ghost.className = "drag-ghost";
  ghost.style.setProperty("--event-color", payload.color || KIND_COLORS[payload.kind] || KIND_COLORS.other);
  ghost.innerHTML = `
    <strong>${escapeHtml(payload.title)}</strong>
    <span>${payload.duration} min · ${escapeHtml(KIND_LABELS[payload.kind] || "Outro")}</span>
  `;
  updateDragGhost(ghost, payload.lastX, payload.lastY);
  return ghost;
}

function updateDragGhost(ghost, x, y) {
  if (!ghost) return;
  ghost.style.left = `${x + 14}px`;
  ghost.style.top = `${y + 14}px`;
}

function updateActiveDropColumn(x, y) {
  const column = document.elementFromPoint(x, y)?.closest(".day-column") || null;
  if (column === activeDropColumn) return;
  clearActiveDropColumn();
  activeDropColumn = column;
  if (activeDropColumn) {
    activeDropColumn.classList.add("is-drop-target");
  }
}

function clearActiveDropColumn() {
  if (activeDropColumn) {
    activeDropColumn.classList.remove("is-drop-target");
  }
  activeDropColumn = null;
}

function applyPointerDrop(payload, column) {
  const day = column.dataset.day;
  if (!day) return;

  if (payload.type === "template") {
    const block = state.blockTypes.find((item) => item.id === payload.blockId);
    if (!block) return;
    const start = yToStartMinutes(column, payload.lastY, 0, block.duration);
    const period = {
      id: uid("period"),
      day,
      title: block.title,
      start: minutesToTime(start),
      duration: block.duration,
      kind: block.kind,
      color: block.color,
      note: ""
    };
    state.periods.push(period);
    state.ui.selectedPeriodId = period.id;
  }

  if (payload.type === "period") {
    const period = findPeriod(payload.periodId);
    if (!period) return;
    const start = yToStartMinutes(column, payload.lastY, payload.offsetMinutes || 0, period.duration);
    period.day = day;
    period.start = minutesToTime(start);
    state.ui.selectedPeriodId = period.id;
  }

  persistAndRender();
}

function handleResizeMove(event) {
  if (!resizeState) return;
  const period = findPeriod(resizeState.id);
  if (!period) return;
  const deltaSlots = Math.round((event.clientY - resizeState.startY) / state.settings.slotHeight);
  const maxDuration = timeToMinutes(state.settings.end) - timeToMinutes(period.start);
  period.duration = clamp(snapDuration(resizeState.initialDuration + deltaSlots * state.settings.snap), state.settings.snap, maxDuration);
  renderBoard();
  renderSelectedForm();
}

function handleResizeEnd() {
  document.removeEventListener("pointermove", handleResizeMove);
  resizeState = null;
  persistAndRender();
}

function updateSelectedPeriodFromForm() {
  const period = selectedPeriod();
  if (!period) return;
  period.title = els.selectedTitle.value.trim() || "Sem nome";
  period.day = els.selectedDay.value;
  period.start = minutesToTime(clampStart(timeToMinutes(els.selectedStart.value || state.settings.start), Number(els.selectedDuration.value) || period.duration));
  period.duration = clampDuration(Number(els.selectedDuration.value) || state.settings.snap, period.start);
  period.kind = els.selectedKind.value;
  if (!period.color || period.color === KIND_COLORS.lesson || period.color === KIND_COLORS.break || period.color === KIND_COLORS.lunch || period.color === KIND_COLORS.other) {
    period.color = KIND_COLORS[period.kind] || KIND_COLORS.other;
  }
  persist();
  renderBoard();
  renderSelectedForm();
  renderValidation();
  renderSummary();
}

function validatePeriod(period) {
  const warnings = [];
  const start = timeToMinutes(period.start);
  const end = start + period.duration;
  const scheduleStart = timeToMinutes(state.settings.start);
  const scheduleEnd = timeToMinutes(state.settings.end);

  if (start < scheduleStart || end > scheduleEnd) {
    warnings.push("Fora do intervalo definido para o dia.");
  }
  if (period.duration % state.settings.snap !== 0) {
    warnings.push("A duracao nao encaixa na grelha atual.");
  }
  const overlap = state.periods.find((other) => (
    other.id !== period.id &&
    other.day === period.day &&
    intervalsOverlap(start, end, timeToMinutes(other.start), timeToMinutes(other.start) + other.duration)
  ));
  if (overlap) {
    warnings.push(`Sobrepoe-se a "${overlap.title}".`);
  }
  return warnings;
}

function collectIssues() {
  const issues = [];
  const start = timeToMinutes(state.settings.start);
  const end = timeToMinutes(state.settings.end);

  if (end <= start) {
    issues.push({
      level: "error",
      title: "Horario diario invalido",
      detail: "A hora de fim tem de ser posterior a hora de inicio."
    });
  }

  state.periods.forEach((period) => {
    validatePeriod(period).forEach((warning) => {
      issues.push({
        level: warning.includes("Sobrepoe") ? "error" : "warn",
        title: `${period.title} em ${dayLabel(period.day)}`,
        detail: `${period.start}-${minutesToTime(timeToMinutes(period.start) + period.duration)} · ${warning}`
      });
    });
  });

  DAYS.forEach((day) => {
    const lessons = state.periods.filter((period) => period.day === day.id && period.kind === "lesson");
    if (!lessons.length) {
      issues.push({
        level: "warn",
        title: `${day.label} sem aulas`,
        detail: "Pode ser intencional, mas o gerador precisara de blocos de aula para este dia."
      });
    }
  });

  state.entities.teachers.forEach((teacher) => {
    const min = Number(teacher.minLessons ?? state.generator.defaultTeacherMax);
    const max = Number(teacher.maxLessons ?? state.generator.defaultTeacherMax);
    const lunch = lunchWindowForEntity("teachers", teacher.id);
    if (min > max) {
      issues.push({
        level: "error",
        title: `${teacher.name} tem carga invalida`,
        detail: "O minimo de aulas do professor nao pode ser maior do que o maximo."
      });
    }
    if (timeToMinutes(lunch.end) <= timeToMinutes(lunch.start)) {
      issues.push({
        level: "error",
        title: `${teacher.name} tem almoco invalido`,
        detail: "A hora final do almoco tem de ser posterior a hora inicial."
      });
    }
    const mandatoryLoad = teacherMandatoryLoad(teacher.id);
    if (mandatoryLoad > max) {
      issues.push({
        level: "error",
        title: `${teacher.name} excede o maximo`,
        detail: `Tem ${mandatoryLoad} aulas obrigatorias e o maximo definido e ${max}.`
      });
    }
  });

  state.teacherAssignments.forEach((assignment) => {
    if (!entityExists("teachers", assignment.teacherId) || !entityExists("classes", assignment.classId) || !entityExists("subjects", assignment.subjectId)) {
      issues.push({
        level: "error",
        title: "Associacao de professor invalida",
        detail: "Uma associacao professor/turma/disciplina aponta para dados que ja nao existem."
      });
    }
  });

  state.subjectRooms.forEach((link) => {
    if (!entityExists("subjects", link.subjectId) || !entityExists("rooms", link.roomId)) {
      issues.push({
        level: "error",
        title: "Sala de disciplina invalida",
        detail: "Uma disciplina tem uma sala permitida que ja nao existe."
      });
    }
  });

  state.classRequirements.forEach((requirement) => {
    if (!entityExists("classes", requirement.classId) || !entityExists("subjects", requirement.subjectId)) {
      issues.push({
        level: "error",
        title: "Plano de turma invalido",
        detail: "Uma turma tem uma disciplina configurada que ja nao existe."
      });
    }
    if (!isValidFormat(requirement.format)) {
      issues.push({
        level: "warn",
        title: "Formato de blocos estranho",
        detail: `${entityName("classes", requirement.classId)} · ${entityName("subjects", requirement.subjectId)} usa "${requirement.format}". Usa formatos como 1+1, 2+1 ou 2+2+1. Cada numero e um dia diferente.`
      });
    }
    const subject = state.entities.subjects.find((item) => item.id === requirement.subjectId);
    if (subject?.semester && subject.pairedSubjectId) {
      const hasPairInClass = state.classRequirements.some((item) => (
        item.classId === requirement.classId && item.subjectId === subject.pairedSubjectId
      ));
      if (!hasPairInClass) {
        issues.push({
          level: "warn",
          title: `${entityName("classes", requirement.classId)} tem ${subject.name} sem par`,
          detail: `Como ${subject.name} e semestral, adiciona tambem ${entityName("subjects", subject.pairedSubjectId)} ao plano da turma.`
        });
      }
    }
  });

  buildLessonRequests().forEach((request) => {
    if (request.missingTeacher) {
      issues.push({
        level: "warn",
        title: `${request.className} · ${request.subjectName} sem professor`,
        detail: "Associa pelo menos um professor obrigatorio ou possivel para esta turma e disciplina."
      });
    }
    if (request.missingRoom) {
      issues.push({
        level: "warn",
        title: `${request.subjectName} sem sala para gerar`,
        detail: "Define salas permitidas na disciplina antes de gerar horarios."
      });
    }
  });

  state.entities.subjects.forEach((subject) => {
    if (!state.subjectRooms.some((link) => link.subjectId === subject.id)) {
      issues.push({
        level: "warn",
        title: `${subject.name} sem salas`,
        detail: "Define pelo menos uma sala onde esta disciplina pode ser dada."
      });
    }
    if (subject.semester && !subject.pairedSubjectId) {
      issues.push({
        level: "warn",
        title: `${subject.name} sem par semestral`,
        detail: "Escolhe a disciplina com que alterna por semestre."
      });
    }
    if (subject.semester && subject.pairedSubjectId && !entityExists("subjects", subject.pairedSubjectId)) {
      issues.push({
        level: "error",
        title: `${subject.name} tem par invalido`,
        detail: "A disciplina-par semestral ja nao existe."
      });
    }
  });

  state.entities.classes.forEach((schoolClass) => {
    const lunch = lunchWindowForEntity("classes", schoolClass.id);
    if (timeToMinutes(lunch.end) <= timeToMinutes(lunch.start)) {
      issues.push({
        level: "error",
        title: `${schoolClass.name} tem almoco invalido`,
        detail: "A hora final do almoco tem de ser posterior a hora inicial."
      });
    }
    if (!state.classRequirements.some((requirement) => requirement.classId === schoolClass.id)) {
      issues.push({
        level: "warn",
        title: `${schoolClass.name} sem disciplinas`,
        detail: "Define as disciplinas e formatos de blocos da turma."
      });
    }
  });

  state.entities.teachers.forEach((teacher) => {
    const lessons = lessonsForSchedule("teachers", teacher.id);
    const lunch = lunchWindowForEntity("teachers", teacher.id);
    if (lessons.length && !scheduleHasLunchEveryTeachingDay(lessons, lunch.start, lunch.end)) {
      issues.push({
        level: "error",
        title: `${teacher.name} sem almoco valido`,
        detail: `Em todos os dias com aulas tem de existir pelo menos ${baseLessonDuration()} min livres entre ${lunch.start} e ${lunch.end}.`
      });
    }
  });

  state.entities.classes.forEach((schoolClass) => {
    const lessons = lessonsForSchedule("classes", schoolClass.id);
    const required = Number(schoolClass.freeAfternoons ?? state.generator.defaultFreeAfternoons);
    const lunch = lunchWindowForEntity("classes", schoolClass.id);
    if (lessons.length && !scheduleHasLunchEveryTeachingDay(lessons, lunch.start, lunch.end)) {
      issues.push({
        level: "error",
        title: `${schoolClass.name} sem almoco valido`,
        detail: `Em todos os dias com aulas tem de existir pelo menos ${baseLessonDuration()} min livres entre ${lunch.start} e ${lunch.end}.`
      });
    }
    if (lessons.length) {
      const freeCount = countFreeAfternoons(lessons);
      if (freeCount < required) {
        issues.push({
          level: "error",
          title: `${schoolClass.name} sem tardes livres suficientes`,
          detail: `Tem ${freeCount} tardes livres e precisa de ${required}. Tarde livre significa sem aulas depois de ${state.generator.freeAfternoonCutoff}.`
        });
      }
    }
  });

  state.constraints.forEach((rule) => {
    const blockedStart = timeToMinutes(rule.start);
    const blockedEnd = timeToMinutes(rule.end);
    if (!entityExists(rule.type, rule.entityId)) {
      issues.push({
        level: "error",
        title: "Bloqueio com entidade em falta",
        detail: "Um bloqueio referencia uma entidade que ja nao existe."
      });
    }
    if (blockedEnd <= blockedStart) {
      issues.push({
        level: "error",
        title: "Bloqueio invalido",
        detail: "A hora final do bloqueio tem de ser posterior a hora inicial."
      });
    }
  });

  if ((state.teacherAssignments.length || state.classRequirements.length) && (!state.entities.rooms.length || !state.periods.some((period) => period.kind === "lesson"))) {
    issues.push({
      level: "warn",
      title: "Geracao ainda incompleta",
      detail: "Para gerar horarios reais vao ser precisas salas e blocos de aula no modelo semanal."
    });
  }

  return issues;
}

function teacherMandatoryLoad(teacherId) {
  return state.teacherAssignments
    .filter((assignment) => assignment.teacherId === teacherId && assignment.mandatory)
    .reduce((sum, assignment) => {
      const requirement = state.classRequirements.find((item) => item.classId === assignment.classId && item.subjectId === assignment.subjectId);
      return sum + formatBlockCount(requirement?.format);
    }, 0);
}

function lunchWindowForEntity(type, id) {
  const entity = state.entities[type]?.find((item) => item.id === id);
  return {
    start: entity?.lunchStart || state.generator.lunchStart,
    end: entity?.lunchEnd || state.generator.lunchEnd
  };
}

function scheduleHasLunchEveryTeachingDay(lessons, lunchStart = state.generator.lunchStart, lunchEnd = state.generator.lunchEnd) {
  return DAYS.every((day) => {
    const dayLessons = lessons.filter((lesson) => lesson.day === day.id);
    if (!dayLessons.length) return true;
    return hasLunchGap(dayLessons, lunchStart, lunchEnd);
  });
}

function hasLunchGap(dayLessons, lunchStartValue = state.generator.lunchStart, lunchEndValue = state.generator.lunchEnd) {
  const lunchStart = timeToMinutes(lunchStartValue);
  const lunchEnd = timeToMinutes(lunchEndValue);
  const requiredGap = baseLessonDuration();
  const occupied = dayLessons
    .map((lesson) => ({
      start: Math.max(timeToMinutes(lesson.start), lunchStart),
      end: Math.min(timeToMinutes(lesson.start) + lesson.duration, lunchEnd)
    }))
    .filter((lesson) => lesson.start < lesson.end)
    .sort((a, b) => a.start - b.start);
  let cursor = lunchStart;
  for (const lesson of occupied) {
    if (lesson.start - cursor >= requiredGap) return true;
    cursor = Math.max(cursor, lesson.end);
  }
  return lunchEnd - cursor >= requiredGap;
}

function countFreeAfternoons(lessons) {
  const cutoff = timeToMinutes(state.generator.freeAfternoonCutoff);
  return DAYS.filter((day) => {
    const dayLessons = lessons.filter((lesson) => lesson.day === day.id);
    return dayLessons.every((lesson) => timeToMinutes(lesson.start) + lesson.duration <= cutoff);
  }).length;
}

function formatBlockCount(format) {
  return parseFormatSegments(format).reduce((sum, part) => sum + part, 0);
}

function deleteEntity(type, id) {
  state.entities[type] = state.entities[type].filter((item) => item.id !== id);
  if (type === "subjects") {
    state.entities.subjects.forEach((subject) => {
      if (subject.pairedSubjectId === id) {
        subject.pairedSubjectId = "";
      }
    });
  }
  if (type === "classes" && state.ui.activeClassId === id) {
    state.ui.activeClassId = state.entities.classes[0]?.id || null;
  }
  state.obligations = state.obligations.filter((rule) => (
    rule.teacherId !== id && rule.classId !== id && rule.subjectId !== id
  ));
  state.constraints = state.constraints.filter((rule) => !(rule.type === type && rule.entityId === id));
  state.teacherAssignments = state.teacherAssignments.filter((assignment) => (
    assignment.teacherId !== id && assignment.classId !== id && assignment.subjectId !== id
  ));
  state.subjectRooms = state.subjectRooms.filter((link) => link.subjectId !== id && link.roomId !== id);
  state.classRequirements = state.classRequirements.filter((requirement) => requirement.classId !== id && requirement.subjectId !== id);
  persistAndRender();
}

function exportJson() {
  downloadBlob(JSON.stringify(state, null, 2), "horario-alpha.json", "application/json");
}

function importJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      state = normalizeState(JSON.parse(String(reader.result)));
      persistAndRender();
    } catch (error) {
      window.alert("Nao consegui ler esse ficheiro JSON.");
    } finally {
      els.jsonFile.value = "";
    }
  });
  reader.readAsText(file);
}

function exportCsv() {
  const rows = [
    ["Dia", "Inicio", "Fim", "Tipo", "Nome"],
    ...state.periods
      .slice()
      .sort((a, b) => DAYS.findIndex((day) => day.id === a.day) - DAYS.findIndex((day) => day.id === b.day) || timeToMinutes(a.start) - timeToMinutes(b.start))
      .map((period) => [
        dayLabel(period.day),
        period.start,
        minutesToTime(timeToMinutes(period.start) + period.duration),
        KIND_LABELS[period.kind] || "Outro",
        period.title
      ])
  ];
  const csv = rows.map((row) => row.map(csvCell).join(";")).join("\n");
  downloadBlob(`\ufeff${csv}`, "horario-alpha.csv", "text/csv;charset=utf-8");
}

function persistAndRender() {
  persist();
  render();
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  showSaveStatus();
}

function showSaveStatus() {
  els.saveStatus.textContent = "Guardado localmente";
  window.clearTimeout(showSaveStatus.timer);
  showSaveStatus.timer = window.setTimeout(() => {
    els.saveStatus.textContent = "Tudo em dia";
  }, 1200);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    return createDefaultState();
  }
}

function normalizeState(input) {
  const defaults = createDefaultState();
  const next = {
    ...defaults,
    ...input,
    settings: {
      ...defaults.settings,
      ...(input.settings || {})
    },
    entities: {
      ...defaults.entities,
      ...(input.entities || {})
    },
    generator: {
      ...defaults.generator,
      ...(input.generator || {})
    },
    ui: {
      ...defaults.ui,
      ...(input.ui || {})
    }
  };
  next.blockTypes = Array.isArray(input.blockTypes) ? input.blockTypes : defaults.blockTypes;
  next.periods = Array.isArray(input.periods) ? input.periods : defaults.periods;
  next.obligations = [];
  next.constraints = Array.isArray(input.constraints) ? input.constraints : [];
  next.teacherAssignments = Array.isArray(input.teacherAssignments) ? input.teacherAssignments : [];
  next.subjectRooms = Array.isArray(input.subjectRooms) ? input.subjectRooms : [];
  next.classRequirements = Array.isArray(input.classRequirements) ? input.classRequirements : [];
  next.scheduledLessons = Array.isArray(input.scheduledLessons) ? input.scheduledLessons : [];
  next.settings.snap = Number(next.settings.snap) || 5;
  next.settings.slotHeight = input.version && input.version >= 2 ? Number(next.settings.slotHeight) || 7 : 7;
  next.generator.defaultTeacherMax = clamp(Number(next.generator.defaultTeacherMax) || 22, 1, 40);
  next.generator.teacherGapPriority = ["high", "medium", "low"].includes(next.generator.teacherGapPriority) ? next.generator.teacherGapPriority : "high";
  next.generator.lunchStart = next.generator.lunchStart || "12:00";
  next.generator.lunchEnd = next.generator.lunchEnd || "14:00";
  next.generator.freeAfternoonCutoff = next.generator.freeAfternoonCutoff || "13:10";
  next.generator.defaultFreeAfternoons = clamp(Number(next.generator.defaultFreeAfternoons ?? 2), 0, 5);
  next.version = 5;
  Object.keys(next.entities).forEach((type) => {
    next.entities[type] = Array.isArray(next.entities[type]) ? next.entities[type].map((item) => ({
      id: item.id || uid(type),
      name: item.name || "Sem nome",
      meta: item.meta || "",
      features: item.features || item.meta || "",
      minLessons: type === "teachers" ? Number(item.minLessons ?? next.generator.defaultTeacherMax) : item.minLessons,
      maxLessons: type === "teachers" ? Number(item.maxLessons ?? next.generator.defaultTeacherMax) : item.maxLessons,
      freeAfternoons: type === "classes" ? clamp(Number(item.freeAfternoons ?? next.generator.defaultFreeAfternoons), 0, 5) : item.freeAfternoons,
      lunchStart: type === "teachers" || type === "classes" ? item.lunchStart || next.generator.lunchStart : item.lunchStart,
      lunchEnd: type === "teachers" || type === "classes" ? item.lunchEnd || next.generator.lunchEnd : item.lunchEnd,
      semester: type === "subjects" ? Boolean(item.semester) : item.semester,
      pairedSubjectId: type === "subjects" ? item.pairedSubjectId || "" : item.pairedSubjectId
    })) : [];
  });
  next.periods = next.periods.map((period) => ({
    id: period.id || uid("period"),
    day: period.day || "seg",
    title: period.title || "Sem nome",
    start: period.start || next.settings.start,
    duration: Number(period.duration) || 50,
    kind: period.kind || "lesson",
    color: period.color || KIND_COLORS[period.kind] || KIND_COLORS.other,
    note: period.note || ""
  }));
  next.teacherAssignments = next.teacherAssignments.map((assignment) => ({
    id: assignment.id || uid("teacher_assignment"),
    teacherId: assignment.teacherId,
    classId: assignment.classId,
    subjectId: assignment.subjectId,
    mandatory: Boolean(assignment.mandatory)
  })).filter((assignment) => assignment.teacherId && assignment.classId && assignment.subjectId);
  next.subjectRooms = next.subjectRooms.map((link) => ({
    id: link.id || uid("subject_room"),
    subjectId: link.subjectId,
    roomId: link.roomId
  })).filter((link) => link.subjectId && link.roomId);
  next.classRequirements = next.classRequirements.map((requirement) => ({
    id: requirement.id || uid("class_requirement"),
    classId: requirement.classId,
    subjectId: requirement.subjectId,
    format: requirement.format || "1+1"
  })).filter((requirement) => requirement.classId && requirement.subjectId);
  next.scheduledLessons = next.scheduledLessons.map((lesson) => ({
    id: lesson.id || uid("scheduled_lesson"),
    day: lesson.day || "seg",
    start: lesson.start || next.settings.start,
    duration: Number(lesson.duration) || 50,
    title: lesson.title || "",
    teacherId: lesson.teacherId || "",
    classId: lesson.classId || "",
    subjectId: lesson.subjectId || "",
    roomId: lesson.roomId || "",
    color: lesson.color || ""
  })).filter((lesson) => lesson.teacherId || lesson.classId);
  if (next.ui.activeClassId && !next.entities.classes.some((item) => item.id === next.ui.activeClassId)) {
    next.ui.activeClassId = null;
  }
  return next;
}

function createDefaultState() {
  const lessonColor = KIND_COLORS.lesson;
  const breakColor = KIND_COLORS.break;
  return {
    version: 5,
    settings: {
      start: "08:15",
      end: "18:30",
      snap: 5,
      slotHeight: 7
    },
    blockTypes: [
      { id: "block_lesson_50", title: "Aula", duration: 50, kind: "lesson", color: lessonColor },
      { id: "block_lesson_45", title: "Aula curta", duration: 45, kind: "lesson", color: "#0369a1" },
      { id: "block_break_10", title: "Intervalo", duration: 10, kind: "break", color: breakColor },
      { id: "block_break_15", title: "Intervalo grande", duration: 15, kind: "break", color: "#f59e0b" },
      { id: "block_lunch_60", title: "Almoco", duration: 60, kind: "lunch", color: KIND_COLORS.lunch }
    ],
    periods: [
      { id: uid("period"), day: "seg", title: "Aula 1", start: "08:15", duration: 50, kind: "lesson", color: lessonColor, note: "" },
      { id: uid("period"), day: "seg", title: "Intervalo", start: "09:05", duration: 10, kind: "break", color: breakColor, note: "" },
      { id: uid("period"), day: "seg", title: "Aula 2", start: "09:15", duration: 50, kind: "lesson", color: lessonColor, note: "" },
      { id: uid("period"), day: "seg", title: "Intervalo grande", start: "10:05", duration: 15, kind: "break", color: "#f59e0b", note: "" },
      { id: uid("period"), day: "seg", title: "Aula 3", start: "10:20", duration: 55, kind: "lesson", color: lessonColor, note: "" }
    ],
    entities: {
      teachers: [],
      classes: [],
      rooms: [],
      subjects: []
    },
    generator: {
      teacherGapPriority: "high",
      defaultTeacherMax: 22,
      lunchStart: "12:00",
      lunchEnd: "14:00",
      freeAfternoonCutoff: "13:10",
      defaultFreeAfternoons: 2
    },
    obligations: [],
    constraints: [],
    teacherAssignments: [],
    subjectRooms: [],
    classRequirements: [],
    scheduledLessons: [],
    ui: {
      activeTab: "editor",
      selectedPeriodId: null,
      activeSchedule: null,
      activeClassId: null
    }
  };
}

function normalizePeriodsToSettings() {
  state.periods.forEach((period) => {
    period.duration = clampDuration(period.duration, period.start);
    period.start = minutesToTime(clampStart(timeToMinutes(period.start), period.duration));
  });
}

function parseDragPayload(raw) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

function yToStartMinutes(column, clientY, offsetMinutes, duration) {
  const rect = column.getBoundingClientRect();
  const rawSlots = Math.round((clientY - rect.top) / state.settings.slotHeight);
  const rawMinutes = timeToMinutes(state.settings.start) + rawSlots * state.settings.snap - offsetMinutes;
  return clampStart(rawMinutes, duration);
}

function clampStart(minutes, duration) {
  const start = timeToMinutes(state.settings.start);
  const end = timeToMinutes(state.settings.end);
  const snapped = snapMinute(minutes);
  return clamp(snapped, start, Math.max(start, end - duration));
}

function clampDuration(duration, startTime) {
  const start = timeToMinutes(startTime);
  const maxDuration = Math.max(state.settings.snap, timeToMinutes(state.settings.end) - start);
  return clamp(snapDuration(duration), state.settings.snap, maxDuration);
}

function snapMinute(minutes) {
  const start = timeToMinutes(state.settings.start);
  const snap = state.settings.snap;
  return start + Math.round((minutes - start) / snap) * snap;
}

function snapDuration(minutes) {
  const snap = state.settings.snap;
  return Math.max(snap, Math.round(minutes / snap) * snap);
}

function buildTimeMarks(start, end) {
  const marks = [];
  const first = Math.ceil(start / 30) * 30;
  for (let minute = first; minute <= end; minute += 30) {
    marks.push(minute);
  }
  return marks;
}

function selectedPeriod() {
  return findPeriod(state.ui.selectedPeriodId);
}

function findPeriod(id) {
  return state.periods.find((period) => period.id === id);
}

function entityExists(type, id) {
  return Boolean(state.entities[type]?.some((item) => item.id === id));
}

function entityName(type, id) {
  return state.entities[type]?.find((item) => item.id === id)?.name || "Em falta";
}

function entityTypeLabel(type) {
  return {
    teachers: "Professor",
    classes: "Turma",
    rooms: "Sala",
    subjects: "Disciplina"
  }[type] || "Entidade";
}

function dayLabel(id) {
  return DAYS.find((day) => day.id === id)?.label || id;
}

function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function isValidFormat(format) {
  return /^\d+(\+\d+)*$/.test(String(format || "").trim());
}

function parseFormatSegments(format) {
  if (!isValidFormat(format)) return [];
  return String(format).split("+").map((part) => Number(part)).filter((part) => part > 0);
}

function timeToMinutes(time) {
  const [hours, minutes] = String(time || "00:00").split(":").map(Number);
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

function minutesToTime(totalMinutes) {
  const minutes = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function uid(prefix) {
  if (window.crypto?.randomUUID) {
    return `${prefix}_${window.crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
}

function csvCell(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}
