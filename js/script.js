//Preloader 
// Get the DotLottie player
const preloader = document.querySelector('.preloader');

function loader() {
    setTimeout(function () {
        if (preloader) preloader.style.opacity = '0';
        setTimeout(function () {
            if (preloader) preloader.style.display = 'none';
        }, 2000);
    }, 2000);
}

window.onload = loader;



// JavaScript code for fetching and displaying the weather data

import { OPENWEATHERMAP_TOKEN } from './config.js'

// ============================================
// SEARCH HISTORY — localStorage
// ============================================
const HISTORY_KEY = 'weathernow-search-history';
const MAX_HISTORY = 8;

function getSearchHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch { return []; }
}

function saveToHistory(city) {
    if (!city) return;
    const trimmed = city.trim();
    let history = getSearchHistory();
    // Remove duplicate (case-insensitive)
    history = history.filter(c => c.toLowerCase() !== trimmed.toLowerCase());
    // Add to front
    history.unshift(trimmed);
    // Cap at max
    if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    renderSearchHistory();
}

function removeFromHistory(city) {
    let history = getSearchHistory();
    history = history.filter(c => c.toLowerCase() !== city.toLowerCase());
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    renderSearchHistory();
}

function clearAllHistory() {
    localStorage.removeItem(HISTORY_KEY);
    renderSearchHistory();
}

function renderSearchHistory() {
    const container = document.getElementById('search-history');
    if (!container) return;
    const history = getSearchHistory();

    if (history.length === 0) {
        container.innerHTML = '';
        return;
    }

    let html = '';
    history.forEach(city => {
        html += `<span class="history-chip" data-city="${city}">
      <span class="chip-city">${city}</span>
      <span class="chip-remove" data-remove="${city}" title="Remove">×</span>
    </span>`;
    });
    html += `<button class="history-clear-all" id="clear-all-history">Clear all</button>`;
    container.innerHTML = html;

    // Add event listeners
    container.querySelectorAll('.chip-city').forEach(el => {
        el.addEventListener('click', function () {
            const city = this.parentElement.getAttribute('data-city');
            document.getElementById('input').value = city;
            getWeather();
        });
    });

    container.querySelectorAll('.chip-remove').forEach(el => {
        el.addEventListener('click', function (e) {
            e.stopPropagation();
            removeFromHistory(this.getAttribute('data-remove'));
        });
    });

    const clearBtn = document.getElementById('clear-all-history');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearAllHistory);
    }
}

// Render on page load
document.addEventListener('DOMContentLoaded', renderSearchHistory);


// ============================================
// SKELETON & LOADING HELPERS
// ============================================
function showSkeleton() {
    const skeleton = document.getElementById('skeleton-loader');
    const result = document.getElementById('result');
    const resultContainer = document.querySelector('.result-container');
    if (skeleton) skeleton.style.display = 'block';
    if (result) result.style.display = 'none';
    if (resultContainer) resultContainer.style.display = 'block';
}

function hideSkeleton() {
    const skeleton = document.getElementById('skeleton-loader');
    if (skeleton) skeleton.style.display = 'none';
}


// ============================================
// WEATHER MAP — Leaflet.js
// ============================================
let weatherMap = null;
let weatherMapMarker = null;

function initOrUpdateMap(lat, lon, cityName) {
    const mapSection = document.getElementById('map-section');
    if (mapSection) mapSection.classList.add('active');

    const token = OPENWEATHERMAP_TOKEN;

    if (!weatherMap) {
        weatherMap = L.map('weather-map', {
            zoomControl: true,
            attributionControl: true
        }).setView([lat, lon], 8);

        // Base tile layer (dark themed)
        const darkTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
            maxZoom: 18,
        });

        const lightTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
            maxZoom: 18,
        });

        // Detect theme and pick base
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const baseTile = currentTheme === 'light' ? lightTiles : darkTiles;
        baseTile.addTo(weatherMap);

        // Weather layers
        const tempLayer = L.tileLayer(`https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${token}`, {
            opacity: 0.5,
            maxZoom: 18,
        });

        const precipLayer = L.tileLayer(`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${token}`, {
            opacity: 0.5,
            maxZoom: 18,
        });

        const cloudLayer = L.tileLayer(`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${token}`, {
            opacity: 0.4,
            maxZoom: 18,
        });

        // Layer control
        const overlays = {
            '🌡 Temperature': tempLayer,
            '🌧 Precipitation': precipLayer,
            '☁ Clouds': cloudLayer,
        };

        const baseLayers = {
            'Dark': darkTiles,
            'Light': lightTiles,
        };

        L.control.layers(baseLayers, overlays, { collapsed: true }).addTo(weatherMap);

        // Add temperature layer by default
        tempLayer.addTo(weatherMap);

        // Add marker
        weatherMapMarker = L.marker([lat, lon]).addTo(weatherMap)
            .bindPopup(`<b>${cityName}</b>`)
            .openPopup();
    } else {
        // Update existing map
        weatherMap.setView([lat, lon], 8);
        if (weatherMapMarker) {
            weatherMapMarker.setLatLng([lat, lon])
                .setPopupContent(`<b>${cityName}</b>`)
                .openPopup();
        }
    }

    // Fix map rendering after display change
    setTimeout(() => {
        if (weatherMap) weatherMap.invalidateSize();
    }, 300);
}

// Make map init available globally for geolocation.js
window.initOrUpdateMap = initOrUpdateMap;


// ============================================
// MAIN WEATHER FETCH
// ============================================
window.getWeather = function () {
    var input = document.getElementById("input").value;
    var result = document.getElementById("result");
    var result_container = document.querySelector(".result-container");
    var hourlyChart = document.getElementById("hourlyChart");

    // Show skeleton loading
    showSkeleton();
    hourlyChart.style.display = "block";

    if (input) {
        // Save to search history
        saveToHistory(input);

        const token = OPENWEATHERMAP_TOKEN;
        var url = "https://api.openweathermap.org/data/2.5/weather?q=" + input + "&units=metric&appid=" + token;

        fetch(url)
            .then(function (response) {
                if (response.ok) {
                    return response.json();
                } else {
                    throw new Error("City not found. Please check the name and try again.");
                }
            })
            .then(function (data) {
                var city = data.name;
                var country = data.sys.country;
                var temp = data.main.temp;
                var feels_like = data.main.feels_like;
                var humidity = data.main.humidity;
                var wind = data.wind.speed;
                var description = data.weather[0].description;
                var visibility = data.visibility / 1000;

                const sunrise = data.sys.sunrise;
                const sunset = data.sys.sunset;
                const timezoneOffset = data.timezone;

                let html = '<div class="card-content">';
                html += '<div class="left-side">';
                html += `<p><span class='value city'>${city}, ${country}</span></p>`;
                html += `<p><span class='value temp'>${temp} °C ${getTemperatureIcon(description)}</span></p>`;
                html += `<p><span class='value description' style='text-transform:capitalize'>${description} ${getWeatherIcon(description)}</span></p>`;
                html += `<p><span class='value feels_like'>Feels Like: ${feels_like}°C</span></p>`;
                html += '</div>';
                html += '<div class="separator"></div>';
                html += '<div class="right-side">';
                html += `<p><span class='value sunrise'>Sunrise: ${convertToLocalTime(sunrise, timezoneOffset)} <i class='fas fa-sun'></i></span></p>`;
                html += `<p><span class='value sunset'>Sunset: ${convertToLocalTime(sunset, timezoneOffset)} <i class='fas fa-moon'></i></span></p>`;
                html += `<p><span class='value humidity'>Humidity: ${humidity}% <i class='fas fa-tint'></i></span></p>`;
                html += `<p><span class='value wind'>Wind: ${wind} m/s <i class='fas fa-wind'></i></span></p>`;
                html += `<p><span class='value visibility'>Visibility: ${visibility} km <i class='fas fa-eye'></i></span></p>`;
                html += '</div>';
                html += '</div>';

                result.innerHTML = html;

                // Hide skeleton, show result
                hideSkeleton();
                result_container.style.display = "block";
                result.style.display = "block";

                // Update weather particles
                if (window.updateWeatherParticles) {
                    window.updateWeatherParticles(description);
                }

                // Update weather map
                if (data.coord) {
                    initOrUpdateMap(data.coord.lat, data.coord.lon, `${city}, ${country}`);
                }
            })
            .catch(function (error) {
                hideSkeleton();
                result_container.style.display = "none";
                showToast(error.message);
            });
    } else {
        hideSkeleton();
        showToast("Please enter a city name");
    }
    getGraph();
}


// ============================================
// TOAST NOTIFICATION (replaces alert)
// ============================================
function showToast(message) {
    // Remove existing toast
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%) translateY(20px);
    background: var(--color-bg-mid, #111827);
    color: var(--color-text-primary, #f1f5f9);
    border: 1px solid var(--color-glass-border, rgba(255,255,255,0.08));
    padding: 12px 24px;
    border-radius: 12px;
    font-family: 'DM Sans', system-ui, sans-serif;
    font-size: 0.9rem;
    z-index: 10000;
    opacity: 0;
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    backdrop-filter: blur(12px);
  `;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    // Auto dismiss
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}


// To know more weather data
function showContent(humidity, wind, visibility, sunrise, sunset, timezoneOffset) {
    var result = document.getElementById("result");
    var result_container = document.querySelector(".result-container");

    let html =
        "<p><span class='value sunrise'>" +
        "Sunrise: " + convertToLocalTime(sunrise, timezoneOffset) +
        " <i class='fas fa-sun'></i> </span></p>";

    html +=
        "<p><span class='value sunset'>" +
        "Sunset: " + convertToLocalTime(sunset, timezoneOffset) +
        " <i class='fas fa-moon'></i> </span></p>";

    html +=
        "<p><span class='value humidityl'>Humidity:</span> <span class='value'>" +
        humidity +
        " % <i class='fas fa-tint fa-lg'></i></span></p>";

    html +=
        "<p><span class='value wind'>Wind:</span> <span class='value'>" +
        wind +
        " m/s <i class='fas fa-wind fa-lg'></i></span></p>";

    html +=
        "<p><span class='value visibility'>" +
        "Visibility: " + visibility + " km <i class='fas fa-eye fa-lg'></i></span></p>";

    result.innerHTML = html;

    hideSkeleton();
    result_container.style.display = "block";
    result.style.display = "block";
}

// Convert UNIX timestamp to local time in AM/PM format
function convertToLocalTime(unixTimestamp, timezoneOffset) {
    const localTime = new Date((unixTimestamp + timezoneOffset) * 1000);
    let hours = localTime.getUTCHours();
    const minutes = localTime.getUTCMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutesFormatted = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutesFormatted} ${ampm}`;
}



function getWeatherIcon(description) {
    var iconMappings = {
        "clear sky": "<i class='fas fa-sun'></i>",
        "few clouds": "<i class='fas fa-cloud-sun'></i>",
        "scattered clouds": "<i class='fas fa-cloud'></i>",
        "broken clouds": "<i class='fas fa-cloud'></i>",
        "overcast clouds": "<i class='fas fa-cloud'></i>",
        "fog": "<i class='fas fa-smog'></i>",
        "mist": "<i class='fas fa-smog'></i>",
        "haze": "<i class='fas fa-smog'></i>",
        "light rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "moderate rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "heavy rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "light snow": "<i class='fas fa-snowflake'></i>",
        "snow": "<i class='fas fa-snowflake'></i>",
    };

    if (iconMappings.hasOwnProperty(description.toLowerCase())) {
        return iconMappings[description.toLowerCase()];
    }
    return "";
}

function getTemperatureIcon(description) {
    var iconMappings = {
        "clear sky": "<i class='fas fa-sun'></i>",
        "few clouds": "<i class='fas fa-sun'></i>",
        "scattered clouds": "<i class='fas fa-cloud-sun'></i>",
        "broken clouds": "<i class='fas fa-cloud-sun'></i>",
        "overcast clouds": "<i class='fas fa-cloud'></i>",
        "fog": "<i class='fas fa-smog'></i>",
        "mist": "<i class='fas fa-smog'></i>",
        "haze": "<i class='fas fa-smog'></i>",
        "light rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "moderate rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "heavy rain": "<i class='fas fa-cloud-showers-heavy'></i>",
        "light snow": "<i class='fas fa-snowflake'></i>",
        "snow": "<i class='fas fa-snowflake'></i>",
    };

    if (iconMappings.hasOwnProperty(description.toLowerCase())) {
        return iconMappings[description.toLowerCase()];
    }
    return "";
}

// Function for displaying graph for weather
async function getGraph() {
    var cityInput = document.getElementById("input").value;
    if (cityInput) {
        const weatherData = await fetchWeatherData(cityInput);

        if (weatherData) {
            updateChart(weatherData);
        }
    } else {
        // Silently skip if no input (don't alert)
        console.log('No city input for graph.');
    }
}

// Function to fetch data for the weather graph for a given city
async function fetchWeatherData(cityName) {
    try {
        const token = OPENWEATHERMAP_TOKEN;
        var url =
            "https://api.openweathermap.org/data/2.5/forecast?q=" +
            cityName +
            "&units=metric&appid=" +
            token;
        const response = await fetch(url);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching weather data:', error);
        return null;
    }
}

// Function to update the line graph with new data
function updateChart(data) {
    const hourlyTemperature = data?.list?.map(item => item.main.temp);
    const hourlyTime = data?.list?.map(item => new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    hourlyChart.data.labels = hourlyTime;
    hourlyChart.data.datasets[0].data = hourlyTemperature;
    hourlyChart.update();
}


// Check if the hourlyChart already exists, and destroy it if it does
if (window.hourlyChart instanceof Chart) {
    window.hourlyChart.destroy();
}

// If you're using Chart.js, make sure hourlyChart is defined correctly in your script
const ctx = document.getElementById('hourlyChart').getContext('2d');
window.hourlyChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Hourly Temperatures',
            data: [],
            borderColor: '#f0a830',
            backgroundColor: 'rgba(240, 168, 48, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#f0a830',
            pointBorderColor: '#0a0e1a',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
        }]
    },
    options: {
        responsive: true,
        plugins: {
            legend: {
                labels: { color: 'rgba(241, 245, 249, 0.6)', font: { family: 'DM Sans' } }
            }
        },
        scales: {
            x: {
                title: { display: true, text: 'Hour', color: 'rgba(241, 245, 249, 0.6)', font: { family: 'DM Sans' } },
                ticks: { color: 'rgba(241, 245, 249, 0.4)', font: { family: 'DM Sans' } },
                grid: { color: 'rgba(255, 255, 255, 0.05)' }
            },
            y: {
                title: { display: true, text: 'Temperature (°C)', color: 'rgba(241, 245, 249, 0.6)', font: { family: 'DM Sans' } },
                ticks: { color: 'rgba(241, 245, 249, 0.4)', font: { family: 'DM Sans' } },
                grid: { color: 'rgba(255, 255, 255, 0.05)' },
                beginAtZero: true
            }
        }
    }
});

// Define the selectedDropdown function
function selectedDropdown(event) {
    event.preventDefault();
    const target = event.currentTarget;
    const dropbtn = document.querySelector('.dropbtn');

    dropbtn.textContent = target.textContent;
    dropbtn.name = target.getAttribute('name');

    // Update chart options based on selection
    switch (dropbtn.name) {
        case 'bar':
            hourlyChart.options.scales.y.beginAtZero = true;
            break;
        case 'doughnut':
            hourlyChart.options = {};
            break;
        case 'polarArea':
            hourlyChart.options = {};
            break;
        case 'radar':
            hourlyChart.options.elements = { line: { borderWidth: 3 } };
            break;
        default:
            hourlyChart.options.scales = {
                x: { title: { display: true, text: 'Hour' } },
                y: { title: { display: true, text: 'Temperature (°C)' } }
            };
            break;
    }
    hourlyChart.config.type = dropbtn.name;
    hourlyChart.update();
}

document.querySelectorAll('.dropdown-content a').forEach(item => {
    item.addEventListener('click', selectedDropdown);
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        getWeather();
    }
});

window.addEventListener("load", function () {
    const currentYear = new Date().getFullYear();
    document.getElementById("copyrightYear").textContent = currentYear;
});