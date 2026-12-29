import "./style.css";
import "./clock.css";
import "toastify-js/src/toastify.css";
import Toastify from "toastify-js";
import moment from "moment-timezone";
import { createClockElement } from "./clockComponent";
import { timeToDegreeValue } from "./time";
import { loadCities } from "./cities";
import { TIMEZONES, formatUtcOffset, populateTimezoneSelect } from "./timezones";

const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "17:00";
const DEFAULT_TIMEZONE_STRING = "Asia/Kolkata";

// DOM references
const addCityBtn = document.querySelector("#addCity");
const startTimeInput = document.getElementById("start-time");
const endTimeInput = document.getElementById("end-time");
const selectedTimezone = document.getElementById("timezone");
const addCityTimezoneSelect = document.getElementById("city-offset");
const cityNameInput = document.getElementById("city-name");
const resultContainer = document.getElementById("result");
const myLiveClockEl = document.getElementById("my-live-clock");
const myLiveTzEl = document.getElementById("my-live-tz");
const shiftDurationEl = document.getElementById("shift-duration");
const autoDetectBtn = document.getElementById("auto-detect-tz");
const searchInput = document.getElementById("search-input");
const resetBtn = document.getElementById("reset-defaults");
const summaryNoteEl = document.getElementById("summary-note");
const filterButtons = Array.from(document.querySelectorAll(".filter-pill"));
const countEls = {
  all: document.querySelector('[data-count="all"]'),
  cities: document.querySelector('[data-count="cities"]'),
  markets: document.querySelector('[data-count="markets"]'),
  open: document.querySelector('[data-count="open"]'),
};

// State
let cities = loadCities();
let activeFilter = "all";
let searchQuery = "";
let hasAnimatedInitial = false;
let liveCardRefs = [];

function saveCities() {
  localStorage.setItem("cities", JSON.stringify(cities));
}

function showToast(text, isError = false) {
  Toastify({
    text,
    style: {
      background: isError ? "#2b1613" : "#15231b",
      color: isError ? "#ffb4a2" : "#9fe6c0",
    },
    duration: 2800,
    gravity: "bottom",
    position: "right",
  }).showToast();
}

function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatDuration(startTime, endTime) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  const diff = (end - start + 1440) % 1440;
  if (diff === 0) return "0h 00m window";
  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m window`;
}

function saveSettingsToLocalStorage(
  startTime,
  endTime,
  timezoneValue,
  timezoneLocalString
) {
  localStorage.setItem("startTime", startTime);
  localStorage.setItem("endTime", endTime);
  localStorage.setItem("timezoneValue", timezoneValue);
  localStorage.setItem("timezoneLocalString", timezoneLocalString);
}

function fetchSettingsFromLocalStorage() {
  return {
    startTime: localStorage.getItem("startTime") || DEFAULT_START_TIME,
    endTime: localStorage.getItem("endTime") || DEFAULT_END_TIME,
    timezoneValue: localStorage.getItem("timezoneValue") || "5.5",
    timezoneLocalString:
      localStorage.getItem("timezoneLocalString") || DEFAULT_TIMEZONE_STRING,
  };
}

function getSelectedTimezoneString(selectElement) {
  const selectedOption = selectElement.options[selectElement.selectedIndex];
  return selectedOption?.dataset.timezone || DEFAULT_TIMEZONE_STRING;
}

function getCurrentTime(timezone) {
  return new Date().toLocaleString("en-GB", {
    timeZone: timezone,
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getNowDegreesInTimezone(timezone) {
  const now = moment.tz(timezone);
  return (now.hours() * 60 + now.minutes() + now.seconds() / 60) * 0.25;
}

function isEntryOpenNow(city, startTime, endTime) {
  const targetNow = moment.tz(city.timeZoneString);
  if (city.isMarket && targetNow.isoWeekday() >= 6) {
    return { isOpen: false, isWeekend: true };
  }

  const openTime = city.isMarket ? city.openTime : startTime;
  const closeTime = city.isMarket ? city.closeTime : endTime;
  const nowMinutes = targetNow.hours() * 60 + targetNow.minutes();
  const startMinutes = timeToMinutes(openTime);
  const endMinutes = timeToMinutes(closeTime);

  if (startMinutes === endMinutes) {
    return { isOpen: false, isWeekend: false };
  }

  const isOpen =
    startMinutes < endMinutes
      ? nowMinutes >= startMinutes && nowMinutes < endMinutes
      : nowMinutes >= startMinutes || nowMinutes < endMinutes;

  return { isOpen, isWeekend: false };
}

function convertTimeToCity(sourceTimeZone, time, targetTimeZone) {
  const sourceTime = moment.tz(time, "HH:mm", sourceTimeZone);
  return sourceTime.clone().tz(targetTimeZone).format("HH:mm");
}

function initializeSettings() {
  const { startTime, endTime, timezoneLocalString } =
    fetchSettingsFromLocalStorage();

  populateTimezoneSelect(selectedTimezone, timezoneLocalString);
  populateTimezoneSelect(addCityTimezoneSelect, DEFAULT_TIMEZONE_STRING);

  startTimeInput.value = startTime;
  endTimeInput.value = endTime;
  shiftDurationEl.textContent = formatDuration(startTime, endTime);
}

function updateMastheadClock(myTimezone) {
  myLiveClockEl.textContent = getCurrentTime(myTimezone);
  myLiveTzEl.textContent = `${myTimezone} · ${formatUtcOffset(myTimezone)}`;
}

function handleTimeInput() {
  const startTime = startTimeInput.value || DEFAULT_START_TIME;
  const endTime = endTimeInput.value || DEFAULT_END_TIME;
  const selectedOption =
    selectedTimezone.options[selectedTimezone.selectedIndex];
  const timezoneValue = selectedOption?.value || "5.5";
  const timezoneLocalString = getSelectedTimezoneString(selectedTimezone);

  saveSettingsToLocalStorage(
    startTime,
    endTime,
    timezoneValue,
    timezoneLocalString
  );
  shiftDurationEl.textContent = formatDuration(startTime, endTime);
  convertTime();
}

function updateFilterCounts(startTime, endTime) {
  const total = cities.length;
  let marketCount = 0;
  let openCount = 0;

  cities.forEach((city) => {
    if (city.isMarket) marketCount += 1;
    if (isEntryOpenNow(city, startTime, endTime).isOpen) openCount += 1;
  });

  countEls.all.textContent = String(total);
  countEls.cities.textContent = String(total - marketCount);
  countEls.markets.textContent = String(marketCount);
  countEls.open.textContent = String(openCount);
}

function getFilteredCities(startTime, endTime) {
  const q = searchQuery.trim().toLowerCase();

  return cities.filter((city) => {
    if (activeFilter === "cities" && city.isMarket) return false;
    if (activeFilter === "markets" && !city.isMarket) return false;
    if (activeFilter === "open" && !isEntryOpenNow(city, startTime, endTime).isOpen) {
      return false;
    }

    if (!q) return true;
    return (
      city.name.toLowerCase().includes(q) ||
      city.timeZoneString.toLowerCase().includes(q)
    );
  });
}

function setStatusBadgeText(badgeEl, status) {
  badgeEl.classList.toggle("is-open", status.isOpen);
  if (status.isOpen) {
    badgeEl.textContent = "Open";
  } else if (status.isWeekend) {
    badgeEl.textContent = "Weekend";
  } else {
    badgeEl.textContent = "Closed";
  }
}

function createEmptyState() {
  const box = document.createElement("div");
  box.className = "empty-state";

  const title = document.createElement("h2");
  title.className = "empty-title";
  title.textContent = "No dials match this view";
  box.appendChild(title);

  const copy = document.createElement("p");
  copy.className = "empty-copy";
  copy.textContent =
    activeFilter === "open"
      ? "None of your tracked cities or markets are currently in session."
      : "Try clearing your search or switching back to all dials.";
  box.appendChild(copy);

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "btn-ghost";
  clearBtn.textContent = "Show all dials";
  clearBtn.addEventListener("click", () => {
    setActiveFilter("all");
    searchQuery = "";
    searchInput.value = "";
    convertTime();
  });
  box.appendChild(clearBtn);

  return box;
}

function createCityCard(
  city,
  myTimezone,
  startTime,
  endTime,
  nowDeg,
  staggerIndex,
  onRemove
) {
  const cityStartTime = city.isMarket ? city.openTime : startTime;
  const cityEndTime = city.isMarket ? city.closeTime : endTime;

  const resultStartTime = convertTimeToCity(
    city.timeZoneString,
    cityStartTime,
    myTimezone
  );
  const resultEndTime = convertTimeToCity(
    city.timeZoneString,
    cityEndTime,
    myTimezone
  );

  const startDeg = timeToDegreeValue(resultStartTime);
  const endDeg = timeToDegreeValue(resultEndTime);
  const wrapsMidnight = startDeg > endDeg;
  const status = isEntryOpenNow(city, startTime, endTime);

  const card = document.createElement("article");
  card.className = `resultTime${city.isMarket ? " is-market" : ""}${
    !hasAnimatedInitial && staggerIndex < 12 ? " is-entering" : ""
  }`;
  if (!hasAnimatedInitial && staggerIndex < 12) {
    card.style.setProperty("--stagger", String(staggerIndex));
  }

  // Top metadata row: badges + remove button
  const topRow = document.createElement("div");
  topRow.className = "card-top";

  const badges = document.createElement("div");
  badges.className = "card-badges";

  const typeBadge = document.createElement("span");
  typeBadge.className = `type-badge${city.isMarket ? " badge-market" : ""}`;
  typeBadge.textContent = city.isMarket ? "Market" : "City";
  badges.appendChild(typeBadge);

  const statusBadge = document.createElement("span");
  statusBadge.className = "status-badge";
  setStatusBadgeText(statusBadge, status);
  badges.appendChild(statusBadge);

  topRow.appendChild(badges);

  const removeBtn = document.createElement("button");
  removeBtn.className = "removeBtn";
  removeBtn.type = "button";
  removeBtn.textContent = "×";
  removeBtn.title = `Remove ${city.name}`;
  removeBtn.setAttribute("aria-label", `Remove ${city.name}`);
  removeBtn.addEventListener("click", onRemove);
  topRow.appendChild(removeBtn);

  card.appendChild(topRow);

  // Precision 24h SVG GMT dial
  const dial = createClockElement({
    startDeg,
    endDeg,
    nowDeg,
    isMarket: Boolean(city.isMarket),
    isOpen: status.isOpen,
    label: `${city.name} hours in ${myTimezone}: ${resultStartTime} to ${resultEndTime}`,
  });
  card.appendChild(dial.element);

  // Meta readout block
  const meta = document.createElement("div");
  meta.className = "card-meta";

  const nameEl = document.createElement("h3");
  nameEl.className = "city";
  nameEl.textContent = city.name;
  meta.appendChild(nameEl);

  const timeRangeEl = document.createElement("div");
  timeRangeEl.className = "cityTime";
  timeRangeEl.textContent = `${resultStartTime} – ${resultEndTime}`;
  if (wrapsMidnight) {
    const nextDay = document.createElement("span");
    nextDay.className = "next-day-tag";
    nextDay.textContent = "+1d";
    timeRangeEl.appendChild(nextDay);
  }
  meta.appendChild(timeRangeEl);

  const divider = document.createElement("div");
  divider.className = "card-divider";
  meta.appendChild(divider);

  const footerRow = document.createElement("div");
  footerRow.className = "card-footer-row";

  const localNowWrap = document.createElement("span");
  const localLabel = document.createElement("span");
  localLabel.className = "local-now-label";
  localLabel.textContent = "Local";
  const currentTimeEl = document.createElement("span");
  currentTimeEl.className = "currentCityTime";
  currentTimeEl.textContent = getCurrentTime(city.timeZoneString);
  localNowWrap.append(localLabel, currentTimeEl);

  const offsetEl = document.createElement("span");
  offsetEl.textContent = formatUtcOffset(city.timeZoneString);

  footerRow.append(localNowWrap, offsetEl);
  meta.appendChild(footerRow);

  const tzEl = document.createElement("div");
  tzEl.className = "timeZoneString";
  tzEl.textContent = city.timeZoneString;
  meta.appendChild(tzEl);

  card.appendChild(meta);

  return { card, currentTimeEl, statusBadge, dial };
}

function removeCity(cityToRemove) {
  cities = cities.filter((city) => city !== cityToRemove);
  saveCities();
  convertTime();
  showToast(`Removed ${cityToRemove.name}`);
}

function setActiveFilter(nextFilter) {
  activeFilter = nextFilter;
  filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === nextFilter;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
}

function convertTime() {
  const { startTime, endTime } = fetchSettingsFromLocalStorage();
  const myTimezone = getSelectedTimezoneString(selectedTimezone);
  const nowDeg = getNowDegreesInTimezone(myTimezone);

  updateMastheadClock(myTimezone);
  updateFilterCounts(startTime, endTime);

  const visibleCities = getFilteredCities(startTime, endTime);
  summaryNoteEl.textContent = `Showing ${visibleCities.length} of ${cities.length} · DST-adjusted in ${myTimezone}`;

  liveCardRefs = [];

  if (visibleCities.length === 0) {
    resultContainer.replaceChildren(createEmptyState());
    hasAnimatedInitial = true;
    return;
  }

  const grid = document.createElement("div");
  grid.className = "clockDiv";

  visibleCities.forEach((city, idx) => {
    const { card, currentTimeEl, statusBadge, dial } = createCityCard(
      city,
      myTimezone,
      startTime,
      endTime,
      nowDeg,
      idx,
      () => removeCity(city)
    );
    liveCardRefs.push({
      city,
      currentTimeEl,
      statusBadge,
      dial,
    });
    grid.appendChild(card);
  });

  resultContainer.replaceChildren(grid);
  hasAnimatedInitial = true;
}

function formatCityName(rawName) {
  return rawName
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function addCity() {
  const formattedName = formatCityName(cityNameInput.value);
  const cityOffset = parseFloat(addCityTimezoneSelect.value);

  if (!formattedName || Number.isNaN(cityOffset)) {
    showToast("Enter a valid city or exchange name.", true);
    return;
  }

  const alreadyExists = cities.some(
    (city) => city.name.toLowerCase() === formattedName.toLowerCase()
  );

  if (alreadyExists) {
    showToast(`"${formattedName}" is already on the board.`, true);
    return;
  }

  const cityTimezone = getSelectedTimezoneString(addCityTimezoneSelect);
  cities.unshift({
    name: formattedName,
    offset: cityOffset,
    isMarket: false,
    timeZoneString: cityTimezone,
  });
  saveCities();
  cityNameInput.value = "";
  setActiveFilter("all");
  searchQuery = "";
  searchInput.value = "";
  showToast(`Added ${formattedName}`);
  convertTime();
}

function autoDetectTimezone() {
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const match = TIMEZONES.find((tz) => tz.timeZoneString === detected);

  if (!match) {
    showToast(`Detected "${detected}", which isn't in the preset list.`, true);
    return;
  }

  Array.from(selectedTimezone.options).forEach((option) => {
    option.selected = option.dataset.timezone === detected;
  });
  handleTimeInput();
  showToast(`Set reference timezone to ${match.name}`);
}

function resetDefaults() {
  localStorage.removeItem("cities");
  cities = loadCities();
  saveCities();
  setActiveFilter("all");
  searchQuery = "";
  searchInput.value = "";
  hasAnimatedInitial = false;
  convertTime();
  showToast("Restored default cities and markets");
}

// Live 1-second tick for masthead clock, card clocks, status badges, and SVG needles
setInterval(() => {
  const { startTime, endTime } = fetchSettingsFromLocalStorage();
  const myTimezone = getSelectedTimezoneString(selectedTimezone);
  const nowDeg = getNowDegreesInTimezone(myTimezone);

  updateMastheadClock(myTimezone);
  updateFilterCounts(startTime, endTime);

  liveCardRefs.forEach(({ city, currentTimeEl, statusBadge, dial }) => {
    currentTimeEl.textContent = getCurrentTime(city.timeZoneString);
    const status = isEntryOpenNow(city, startTime, endTime);
    setStatusBadgeText(statusBadge, status);
    dial.updateNow(nowDeg, status.isOpen);
  });
}, 1000);

// Event listeners
startTimeInput.addEventListener("input", handleTimeInput);
endTimeInput.addEventListener("input", handleTimeInput);
addCityBtn.addEventListener("click", addCity);
selectedTimezone.addEventListener("change", handleTimeInput);
autoDetectBtn.addEventListener("click", autoDetectTimezone);
resetBtn.addEventListener("click", resetDefaults);

cityNameInput.addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    addCity();
  }
});

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  convertTime();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveFilter(btn.dataset.filter);
    convertTime();
  });
});

// Initialize settings and populate dropdowns before first render
saveCities();
initializeSettings();
convertTime();
