# Weather App

A vanilla HTML, CSS, and JavaScript weather application powered by the **Open-Meteo** Forecast and Geocoding APIs. It supports location search with autocomplete suggestions, temperature unit toggling, live current weather readouts, hourly forecasts, and a 5-day outlook with daily min/max temperature range bars.

## Features

- **Location Search & Autocomplete**: Debounced search against the Open-Meteo Geocoding API with dropdown suggestions and empty/error state messages.
  
- **Current Weather Overview**: Displays location name and region/country, date, time-of-day greeting, live status indicator, weather description, current temperature, "feels like" temperature, daily high/low summary, and a quick weather summary note.
  
- **Unit Toggle**: Switch temperature units cleanly between Celsius (`celsius`) and Fahrenheit (`fahrenheit`) and reload forecast data.
  
- **Hourly Forecast**: Renders hourly time slots (`Now` for the first slot), weather icons, temperatures, and rain/precipitation probability percentages.
  
- **5-Day Daily Forecast**: Displays daily labels (`Today` for day one, weekday names thereafter), weather icons, min/max temperatures, and proportional range bars.
  
- **Race-Condition Safe Requests & Error Alerts**: Tracks request IDs (`weatherRequest` / `requestId`) so stale responses don't overwrite newer ones, and displays a dismissible toast alert when a request fails.

## Tech Stack

- **HTML5** (`index.html`)
- **CSS3** (`style.css`)
- **JavaScript (ES6+)** (`script.js`) — using `fetch`, `async`/`await`, `URLSearchParams`, and `Intl.DateTimeFormat`
  
- **APIs**:
  - [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs) (`https://api.open-meteo.com/v1/forecast`)
  - [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) (`https://geocoding-api.open-meteo.com/v1/search`)

## Project Structure
.
├── index.html
├── style.css
└── script.js
