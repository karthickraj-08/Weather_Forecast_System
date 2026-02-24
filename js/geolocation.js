import { OPENWEATHERMAP_TOKEN } from './config.js'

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


window.getCurrLoc = function () {

    var result = document.getElementById("result");
    var result_container = document.querySelector(".result-container");

    // Show skeleton loading
    showSkeleton();

    if (navigator.geolocation) {
        console.log("Geolocation is supported. Getting location...");
        navigator.geolocation.getCurrentPosition(showPosition, showError);
    } else {
        document.getElementById('weather-info').innerHTML = "Geolocation is not supported by this browser.";
        console.error("Geolocation is not supported by this browser.");
    }



    function showPosition(position) {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        const token = OPENWEATHERMAP_TOKEN;

        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${token}&units=metric`;

        fetch(url)
            .then(function (response) {
                if (response.ok) {
                    return response.json();
                } else {
                    throw new Error("Something went wrong");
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
                if (data.coord && window.initOrUpdateMap) {
                    window.initOrUpdateMap(data.coord.lat, data.coord.lon, `${city}, ${country}`);
                }
            })
            .catch(function (error) {
                hideSkeleton();
                result_container.style.display = "none";
                // Use toast if available, else console
                console.error(error.message);
            });
    }

    function showError(error) {
        let errorMessage = "";
        switch (error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = "User denied the request for Geolocation.";
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = "Location information is unavailable.";
                break;
            case error.TIMEOUT:
                errorMessage = "The request to get user location timed out.";
                break;
            case error.UNKNOWN_ERROR:
                errorMessage = "An unknown error occurred.";
                break;
        }
        hideSkeleton();
        document.getElementById('weather-info').innerHTML = errorMessage;
        console.error("Geolocation error: ", errorMessage);
    }

    getGraph();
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
        fog: "<i class='fas fa-smog'></i>",
        mist: "<i class='fas fa-smog'></i>",
        haze: "<i class='fas fa-smog'></i>",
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
        fog: "<i class='fas fa-smog'></i>",
        mist: "<i class='fas fa-smog'></i>",
        haze: "<i class='fas fa-smog'></i>",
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



async function getWeatherApiUrl() {
    try {
        const position = await getCurrentPositionPromise();
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const token = OPENWEATHERMAP_TOKEN;
        const apiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${token}&units=metric`;
        return apiUrl;
    } catch (error) {
        console.error('Error retrieving geolocation:', error);
        return null;
    }
}

async function getForecastApiUrl() {
    try {
        const position = await getCurrentPositionPromise();
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const token = OPENWEATHERMAP_TOKEN;
        const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${token}&units=metric`;
        return apiUrl;
    } catch (error) {
        console.error('Error retrieving geolocation:', error);
        return null;
    }
}

// Geolocation Promise
function getCurrentPositionPromise() {
    return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
    });
}


// Check if the hourlyChart already exists, and destroy it if it does
if (window.hourlyChart instanceof Chart) {
    window.hourlyChart.destroy();
}

// Chart.js initialization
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


// Function to update the line graph with new data
function updateChart(data) {
    const hourlyTemperature = data?.list?.map(item => item.main.temp);
    const hourlyTime = data?.list?.map(item => new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    if (hourlyTime && hourlyTemperature) {
        hourlyChart.data.labels = hourlyTime;
        hourlyChart.data.datasets[0].data = hourlyTemperature;
        hourlyChart.update();
    } else {
        console.log("Data for chart update is missing or invalid.");
    }
}


// Function to fetch data for the weather graph
async function fetchWeatherData() {
    try {
        const url = await getForecastApiUrl();
        const response = await fetch(url);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching weather data:', error);
        return null;
    }
}

// Function for displaying graph for weather
async function getGraph() {
    const url = await getWeatherApiUrl();

    const response = await fetch(url);
    const data = await response.json();
    var cityInput = data.name;

    if (cityInput) {
        const weatherData = await fetchWeatherData();
        if (weatherData) {
            const forecast_url = await getForecastApiUrl();
            fetch(forecast_url)
                .then(response => response.json())
                .then(data => {
                    updateChart(data);
                })
                .catch(error => console.error('Error fetching data:', error));
        }
    } else {
        console.log('Current City is not accessible.');
    }
}




// Define the selectedDropdown function
function selectedDropdown(event) {
    event.preventDefault();
    const target = event.currentTarget;
    const dropbtn = document.querySelector('.dropbtn');

    dropbtn.textContent = target.textContent;
    dropbtn.name = target.getAttribute('name');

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
        getCurrLoc();
    }
});


window.addEventListener("load", function () {
    const currentYear = new Date().getFullYear();
    document.getElementById("copyrightYear").textContent = currentYear;
});