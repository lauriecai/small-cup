const CUP_OZ = 6;
const CUP_COUNT = 17;
const TOTAL_OZ = CUP_OZ * CUP_COUNT;
const STOP_HOUR = 20;
const STORAGE_KEY = "small-cup-state";

const progressText = document.querySelector("#progressText");
const detailText = document.querySelector("#detailText");
const primaryButton = document.querySelector("#primaryButton");
const nextText = document.querySelector("#nextText");
const resetButton = document.querySelector("#resetButton");
const schedule = document.querySelector("#schedule");

const formatTime = (date) =>
  new Intl.DateTimeFormat([], {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

const todayKey = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const stopTime = () => {
  const date = new Date();
  date.setHours(STOP_HOUR, 0, 0, 0);
  return date;
};

const loadState = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const state = JSON.parse(raw);
    return state.day === todayKey() ? state : null;
  } catch {
    return null;
  }
};

const saveState = (state) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const clearState = () => {
  localStorage.removeItem(STORAGE_KEY);
};

const buildSchedule = (startedAt) => {
  const start = new Date(startedAt);
  const end = stopTime();
  const windowMs = Math.max(end.getTime() - start.getTime(), 0);
  const intervalMs = CUP_COUNT > 1 ? windowMs / (CUP_COUNT - 1) : 0;

  return Array.from({ length: CUP_COUNT }, (_, index) => {
    const time = new Date(start.getTime() + intervalMs * index);
    return time;
  });
};

const renderSchedule = (state, slots) => {
  schedule.innerHTML = "";

  slots.forEach((slot, index) => {
    const row = document.createElement("div");
    row.className = "slot";
    if (index < state.completed) row.classList.add("done");
    if (index === state.completed && state.completed < CUP_COUNT) row.classList.add("next");

    const cup = document.createElement("span");
    cup.className = "cup-label";
    cup.textContent = `Cup ${index + 1}`;

    const time = document.createElement("span");
    time.className = "cup-time";
    time.textContent = formatTime(slot);

    row.append(cup, time);
    schedule.append(row);
  });
};

const render = () => {
  const state = loadState();
  const end = stopTime();
  const now = new Date();

  if (!state) {
    const afterStop = now >= end;
    progressText.textContent = afterStop ? "Done for today" : "17 cups to go";
    detailText.textContent = `${CUP_OZ}oz each · stop at ${formatTime(end)}`;
    primaryButton.textContent = afterStop ? "Start tomorrow" : "I'm awake";
    primaryButton.disabled = afterStop;
    nextText.textContent = afterStop ? "Come back when you wake up." : "Start when you wake up.";
    resetButton.classList.add("is-hidden");
    resetButton.setAttribute("aria-hidden", "true");
    resetButton.tabIndex = -1;
    schedule.innerHTML = "";
    return;
  }

  const slots = buildSchedule(state.startedAt);
  const remaining = CUP_COUNT - state.completed;
  const ounces = state.completed * CUP_OZ;

  progressText.textContent = remaining === 0 ? "All set" : `${remaining} cups to go`;
  detailText.textContent = `${ounces} / ${TOTAL_OZ} oz`;
  primaryButton.textContent = remaining === 0 ? "Done" : "Drank one cup";
  primaryButton.disabled = remaining === 0;
  resetButton.classList.remove("is-hidden");
  resetButton.removeAttribute("aria-hidden");
  resetButton.tabIndex = 0;

  if (remaining === 0) {
    nextText.textContent = `Finished ${TOTAL_OZ}oz.`;
  } else {
    nextText.textContent = `Next: ${formatTime(slots[state.completed])}`;
  }

  renderSchedule(state, slots);
};

primaryButton.addEventListener("click", () => {
  const current = loadState();

  if (!current) {
    saveState({
      day: todayKey(),
      startedAt: new Date().toISOString(),
      completed: 0,
    });
    render();
    return;
  }

  saveState({
    ...current,
    completed: Math.min(current.completed + 1, CUP_COUNT),
  });
  render();
});

resetButton.addEventListener("click", () => {
  clearState();
  render();
});

render();
