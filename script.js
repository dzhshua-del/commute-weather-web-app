const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";

const state = {
  unit: "celsius",
  location: {
    name: "San Francisco",
    admin1: "California",
    country: "United States",
    latitude: 37.7749,
    longitude: -122.4194,
  },
};

const elements = {
  search: document.querySelector(".search-box input"),
  searchBox: document.querySelector(".search-box"),
  searchContainer: document.querySelector(".search-container"),
  suggestions: document.querySelector(".search-suggestions"),
  unitToggle: document.querySelector(".unit-toggle"),
  locationButton: document.querySelector(".location-button"),
  locationName: document.querySelector(".location-button strong"),
  locationRegion: document.querySelector(".location-button small"),
  pageTitle: document.querySelector(".page-heading h1"),
  date: document.querySelector(".eyebrow"),
  weatherStatus: document.querySelector(".weather-status"),
  temperature: document.querySelector(".temperature"),
  feelsLike: document.querySelector(".feels-like"),
  description: document.querySelector(".hero-description"),
  heroFooter: document.querySelector(".hero-footer"),
  hourly: document.querySelector(".hourly-card"),
  week: document.querySelector(".week-card"),
  air: document.querySelector(".air-card"),
  placeList: document.querySelector(".place-list"),
  addPlace: document.querySelector(".places-label button"),
};
let searchTimer;
let searchRequest = 0;
let weatherRequest = 0;
let searchResults = [];
let selectedSuggestion = -1;

function formatTemperature(value) {
  if (value == null) return "--";
  return `${Math.round(value)}°`;
}

function formatDate(dateString, options) {
  return new Intl.DateTimeFormat("en-US", options).format(new Date(`${dateString}T12:00:00`));
}

function weatherDescription(code) {
  const descriptions = {
    0: "Clear sky",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Icy fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Light showers",
    81: "Rain showers",
    82: "Heavy showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Heavy thunderstorm with hail",
  };
  return descriptions[code] || "Mixed conditions";
}

function weatherIcon(code) {
  if (code === 0 || code === 1) return "☀";
  if ([2, 45, 48].includes(code)) return "◒";
  if ([3, 51, 53, 55].includes(code)) return "☁";
  if (code >= 71) return "❄";
  if (code >= 51) return "☂";
  return "◒";
}

function iconClass(code) {
  if (code === 0 || code === 1) return "sun-icon";
  if ([2, 45, 48].includes(code)) return "partly-icon";
  if ([51, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) return "rain-icon";
  return "cloud-icon";
}

function showError(message) {
  const existing = document.querySelector(".weather-error");
  if (existing) existing.remove();

  const alert = document.createElement("div");
  alert.className = "weather-error";
  alert.setAttribute("role", "alert");
  alert.textContent = message;
  alert.style.cssText =
    "position:fixed;right:24px;bottom:24px;z-index:20;padding:12px 16px;border-radius:9px;background:#fff0ee;color:#9f4c43;font-size:12px;box-shadow:0 8px 24px #26334d20";
  document.body.appendChild(alert);
  setTimeout(() => alert.remove(), 5000);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
  return response.json();
}

async function loadWeather(location = state.location) {
  const requestId = ++weatherRequest;
  state.location = location;
  elements.locationName.textContent = location.name;
  elements.locationRegion.textContent =
    [location.admin1, location.country].filter(Boolean).join(", ") || "Local time";

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,relative_humidity_2m",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,uv_index_max",
    temperature_unit: state.unit,
    wind_speed_unit: "kmh",
    timezone: "auto",
    forecast_days: "5",
  });

  try {
    const data = await fetchJson(`${WEATHER_URL}?${params}`);
    if (requestId !== weatherRequest) return;
    renderWeather(data);
  } catch (error) {
    console.error(error);
    if (requestId === weatherRequest) {
      showError("Unable to load weather data. Please try again.");
    }
  }
}

function renderWeather(data) {
  const current = data.current;
  const daily = data.daily;
  const description = weatherDescription(current.weather_code);
  const today = new Date();

  elements.date.innerHTML = `${today
    .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .toUpperCase()} <span class="live-dot"></span> LIVE`;
  elements.pageTitle.innerHTML = `${getGreeting()} <span aria-hidden="true">✦</span>`;
  elements.weatherStatus.innerHTML =
    `<span class="sun-mini" aria-hidden="true">${weatherIcon(current.weather_code)}</span> ${description.toUpperCase()}`;
  elements.temperature.innerHTML = `${Math.round(current.temperature_2m)}<span>°</span>`;
  elements.feelsLike.innerHTML =
    `Feels like <strong>${formatTemperature(current.apparent_temperature)}</strong> ` +
    `<span class="temperature-divider">·</span> H:${formatTemperature(daily.temperature_2m_max[0])} ` +
    `L:${formatTemperature(daily.temperature_2m_min[0])}`;
  elements.description.textContent = getWeatherSummary(current.weather_code);

  elements.heroFooter.innerHTML =
    `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2.5 2.5 0 1 1-2.5 2.5M3 16h9a2.5 2.5 0 1 1-2.5 2.5"/></svg> Wind <strong>${Math.round(current.wind_speed_10m)} km/h</strong></span>` +
    `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s7 8 7 12a7 7 0 0 1-14 0c0-4 7-12 7-12Z"/></svg> Humidity <strong>${Math.round(current.relative_humidity_2m)}%</strong></span>` +
    `<span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg> UV index <strong>${Math.round(daily.uv_index_max[0] ?? 0)} of 10</strong></span>`;

  renderHourly(data);
  renderDaily(data);
  renderPlaceTemperature(current.temperature_2m);
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, Jamie";
  if (hour < 18) return "Good afternoon, Jamie";
  return "Good evening, Jamie";
}

function getWeatherSummary(code) {
  if (code === 0 || code === 1) return "A lovely day to get outside.\nEnjoy the sunshine while it lasts.";
  if (code >= 51 && code <= 82) return "Keep an umbrella close.\nConditions may change during the day.";
  if (code >= 95) return "Stormy conditions are possible.\nStay aware and plan travel carefully.";
  return "A calm day is ahead.\nCheck the hourly forecast for changes.";
}

function renderHourly(data) {
  const now = new Date();
  const items = [];
  for (let i = 0; i < data.hourly.time.length; i += 1) {
    const time = new Date(data.hourly.time[i]);
    if (time >= new Date(now.getTime() - 60 * 60 * 1000) && items.length < 8) {
      items.push(i);
    }
  }
  if (!items.length) items.push(...Array.from({ length: 8 }, (_, i) => i));

  elements.hourly.innerHTML = items
    .map((index, itemIndex) => {
      const time = new Date(data.hourly.time[index]);
      const hour = itemIndex === 0
        ? "Now"
        : time.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      const code = data.hourly.weather_code[index];
      const rain = data.hourly.precipitation_probability[index];
      return `<div class="hour-item">
        <span class="hour-time">${hour}</span>
        <span class="hour-icon ${iconClass(code)}">${weatherIcon(code)}</span>
        <strong>${formatTemperature(data.hourly.temperature_2m[index])}</strong>
        <span class="hour-rain">${rain > 0 ? `${rain}%` : "—"}</span>
      </div>`;
    })
    .join("");
}

function renderDaily(data) {
  const names = data.daily.time.map((date, index) =>
    index === 0 ? "Today" : formatDate(date, { weekday: "long" })
  );
  const rows = names
    .map((name, index) => {
      const code = data.daily.weather_code[index];
      const min = data.daily.temperature_2m_min[index];
      const max = data.daily.temperature_2m_max[index];
      const left = 8 + index * 4;
      const width = 54 + index * 4;
      return `<div class="day-row">
        <strong>${name}</strong>
        <span class="day-weather ${iconClass(code)}">${weatherIcon(code)} <small>${weatherDescription(code)}</small></span>
        <span class="day-range">
          <i class="range-low">${formatTemperature(min)}</i>
          <span class="range-track"><i style="width:${width}%;margin-left:${left}%"></i></span>
          <b>${formatTemperature(max)}</b>
        </span>
      </div>`;
    })
    .join("");

  elements.week.innerHTML =
    `<div class="section-heading compact-heading"><div><h2>${names.length}-day forecast</h2><p>Plan a little ahead</p></div><button class="more-button" type="button" aria-label="More forecast options">···</button></div>` +
    rows;
}

function renderPlaceTemperature(temperature) {
  const selected = elements.placeList?.querySelector(".place-link.selected .place-temp");
  const selectedName = elements.placeList
    ?.querySelector(".place-link.selected")
    ?.childNodes[1]?.textContent.trim();
  if (selected && selectedName?.toLowerCase() === state.location.name.toLowerCase()) {
    selected.textContent = formatTemperature(temperature);
  }
}

function formatLocationDetails(location, query) {
  const parts = [];
  if (
    /^\d[\d\s-]*$/.test(query.trim()) &&
    location.postcodes?.some((postcode) => postcode.replace(/\s/g, "") === query.trim().replace(/\s/g, ""))
  ) {
    parts.push(query.trim());
  }
  if (location.admin2 && location.admin2 !== location.name) parts.push(location.admin2);
  if (location.admin1) parts.push(location.admin1);
  if (location.country) {
    parts.push(
      location.country_code
        ? `${location.country} (${location.country_code})`
        : location.country
    );
  }
  return parts.join(", ") || "Location";
}

function showSearchMessage(message) {
  elements.suggestions.replaceChildren();
  const item = document.createElement("div");
  item.className = "search-message";
  item.textContent = message;
  elements.suggestions.append(item);
  elements.suggestions.hidden = false;
  elements.search.setAttribute("aria-expanded", "true");
}

function renderSearchResults(results, query) {
  elements.suggestions.replaceChildren();
  searchResults = results;
  selectedSuggestion = -1;

  if (!results.length) {
    showSearchMessage("No matches. Try a more specific place or postal code.");
    return;
  }

  results.forEach((location, index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "search-suggestion";
    option.id = `location-suggestion-${index}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");

    const name = document.createElement("strong");
    name.textContent = location.name;
    const details = document.createElement("span");
    details.textContent = formatLocationDetails(location, query);
    option.append(name, details);
    option.addEventListener("mousedown", (event) => event.preventDefault());
    option.addEventListener("click", () => selectLocation(index));
    elements.suggestions.append(option);
  });

  elements.suggestions.hidden = false;
  elements.search.setAttribute("aria-expanded", "true");
}

function rankLocationResult(location, query) {
  const normalize = (value) => value.trim().toLocaleLowerCase().replace(/\s*,\s*/g, ", ");
  const normalizedQuery = normalize(query);
  const exactPostcode = location.postcodes?.some(
    (postcode) => postcode.replace(/\s/g, "").toLocaleLowerCase() === normalizedQuery.replace(/\s/g, "")
  );
  const exactName = normalize(location.name) === normalizedQuery;
  const exactLocation = [
    [location.name, location.admin1, location.country],
    [location.name, location.admin2, location.admin1, location.country],
  ].some((parts) => normalize(parts.filter(Boolean).join(", ")) === normalizedQuery);
  return exactPostcode ? 0 : exactLocation ? 1 : exactName ? 2 : 3;
}

function closeSearchResults() {
  elements.suggestions.hidden = true;
  elements.search.setAttribute("aria-expanded", "false");
  elements.search.removeAttribute("aria-activedescendant");
  selectedSuggestion = -1;
}

function setActiveSuggestion(index) {
  const options = [...elements.suggestions.querySelectorAll(".search-suggestion")];
  if (!options.length) return;
  selectedSuggestion = (index + options.length) % options.length;
  options.forEach((option, optionIndex) => {
    const isSelected = optionIndex === selectedSuggestion;
    option.setAttribute("aria-selected", String(isSelected));
    if (isSelected) {
      elements.search.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    }
  });
}

function selectLocation(index) {
  const result = searchResults[index];
  if (!result) return;
  elements.search.value = "";
  closeSearchResults();
  elements.searchContainer.classList.remove("search-open");
  loadWeather({
    name: result.name,
    admin2: result.admin2,
    admin1: result.admin1,
    country: result.country,
    country_code: result.country_code,
    latitude: result.latitude,
    longitude: result.longitude,
  });
}

async function searchLocations(query) {
  const normalizedQuery = query.trim();
  const requestId = ++searchRequest;
  searchResults = [];
  if (normalizedQuery.length < 2) {
    closeSearchResults();
    return [];
  }

  showSearchMessage("Searching locations...");
  try {
    const data = await fetchJson(
      `${GEO_URL}?name=${encodeURIComponent(normalizedQuery)}&count=10&language=en&format=json`
    );
    if (requestId !== searchRequest) return [];
    const results = data.results || [];
    results.sort((left, right) => rankLocationResult(left, normalizedQuery) - rankLocationResult(right, normalizedQuery));
    renderSearchResults(results, normalizedQuery);
    return results;
  } catch (error) {
    console.error(error);
    if (requestId === searchRequest) {
      showSearchMessage("Search failed. Check your connection and try again.");
    }
    return [];
  }
}

async function searchCity(query) {
  clearTimeout(searchTimer);
  const results = await searchLocations(query);
  if (results.length) selectLocation(0);
}

elements.search?.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchRequest += 1;
  searchResults = [];
  closeSearchResults();
  searchTimer = setTimeout(() => searchLocations(elements.search.value), 250);
});

elements.search?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    if (searchResults.length && !elements.suggestions.hidden) {
      if (selectedSuggestion >= 0) {
        selectLocation(selectedSuggestion);
      } else if (searchResults.length === 1) {
        selectLocation(0);
      }
    } else {
      searchLocations(elements.search.value);
    }
  } else if (event.key === "ArrowDown" && !elements.suggestions.hidden) {
    event.preventDefault();
    setActiveSuggestion(selectedSuggestion + 1);
  } else if (event.key === "ArrowUp" && !elements.suggestions.hidden) {
    event.preventDefault();
    setActiveSuggestion(selectedSuggestion <= 0 ? searchResults.length - 1 : selectedSuggestion - 1);
  } else if (event.key === "Escape") {
    closeSearchResults();
  }
});

elements.searchBox?.addEventListener("submit", (event) => event.preventDefault());
elements.searchBox?.addEventListener("click", () => {
  elements.searchContainer.classList.add("search-open");
  elements.search.focus();
});
elements.search?.addEventListener("focus", () => elements.searchContainer.classList.add("search-open"));
elements.search?.addEventListener("blur", () => {
  setTimeout(() => {
    if (!elements.searchContainer.contains(document.activeElement)) closeSearchResults();
  }, 100);
});

elements.unitToggle?.addEventListener("click", () => {
  state.unit = state.unit === "celsius" ? "fahrenheit" : "celsius";
  elements.unitToggle.querySelectorAll("span").forEach((span) => {
    span.classList.toggle(
      "unit-active",
      (state.unit === "celsius" && span.textContent === "°C") ||
        (state.unit === "fahrenheit" && span.textContent === "°F")
    );
  });
  loadWeather();
});

elements.locationButton?.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Location services are not supported by this browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      await loadWeather({
        name: "My location",
        admin1: "Current position",
        country: "",
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
    },
    () => showError("Location access was denied.")
  );
});

elements.addPlace?.addEventListener("click", () => {
  elements.searchContainer.classList.add("search-open");
  elements.search?.focus();
});

document.querySelectorAll(".place-link").forEach((place) => {
  place.addEventListener("click", (event) => {
    event.preventDefault();
    document.querySelectorAll(".place-link").forEach((item) => item.classList.remove("selected"));
    place.classList.add("selected");
    const cityName = place.childNodes[1]?.textContent.trim();
    if (cityName) searchCity(cityName);
  });
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLower?.() === "k") {
    event.preventDefault();
    elements.searchContainer.classList.add("search-open");
    elements.search?.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!elements.searchContainer.contains(event.target)) closeSearchResults();
});

loadWeather();