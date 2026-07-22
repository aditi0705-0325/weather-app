// ==========================================
// 1. GLOBAL CONFIGURATIONS & SELECTIONS
// ==========================================
let savedCities = ["Seoul", "Busan"]; 
let debounceTimeout;

// Local fallback dictionary for instant 1-letter suggestions
const popularCitiesByLetter = {
    a: [{name: "Amsterdam", country: "NL"}, {name: "Athens", country: "GR"}, {name: "Austin", country: "US"}],
    b: [{name: "Bangkok", country: "TH"}, {name: "Berlin", country: "DE"}, {name: "Boston", country: "US"}],
    c: [{name: "Cairo", country: "EG"}, {name: "Chicago", country: "US"}, {name: "Cape Town", country: "ZA"}],
    d: [{name: "Delhi", country: "IN"}, {name: "Dubai", country: "AE"}, {name: "Dublin", country: "IE"}],
    e: [{name: "Edinburgh", country: "GB"}, {name: "Eindhoven", country: "NL"}],
    f: [{name: "Frankfurt", country: "DE"}, {name: "Florence", country: "IT"}],
    g: [{name: "Geneva", country: "CH"}, {name: "Guangzhou", country: "CN"}],
    h: [{name: "Hong Kong", country: "HK"}, {name: "Houston", country: "US"}],
    i: [{name: "Istanbul", country: "TR"}, {name: "Indianapolis", country: "US"}],
    j: [{name: "Jakarta", country: "ID"}, {name: "Johannesburg", country: "ZA"}],
    k: [{name: "Kuala Lumpur", country: "MY"}, {name: "Kyoto", country: "JP"}],
    l: [{name: "London", country: "GB"}, {name: "Los Angeles", country: "US"}, {name: "Lisbon", country: "PT"}],
    m: [{name: "Madrid", country: "ES"}, {name: "Manila", country: "PH"}, {name: "Melbourne", country: "AU"}],
    n: [{name: "New York", country: "US"}, {name: "New Delhi", country: "IN"}],
    o: [{name: "Osaka", country: "JP"}, {name: "Oslo", country: "NO"}],
    p: [{name: "Paris", country: "FR"}, {name: "Prague", country: "CZ"}],
    q: [{name: "Quebec", country: "CA"}, {name: "Quito", country: "EC"}],
    r: [{name: "Rome", country: "IT"}, {name: "Rio de Janeiro", country: "BR"}],
    s: [{name: "Seoul", country: "KR"}, {name: "Singapore", country: "SG"}, {name: "Sydney", country: "AU"}],
    t: [{name: "Tokyo", country: "JP"}, {name: "Toronto", country: "CA"}],
    u: [{name: "Utrecht", country: "NL"}, {name: "Ulaanbaatar", country: "MN"}],
    v: [{name: "Vienna", country: "AT"}, {name: "Vancouver", country: "CA"}],
    w: [{name: "Washington", country: "US"}, {name: "Warsaw", country: "PL"}],
    x: [{name: "Xian", country: "CN"}, {name: "Xiamen", country: "CN"}],
    y: [{name: "Yokohama", country: "JP"}, {name: "Yangon", country: "MM"}],
    z: [{name: "Zurich", country: "CH"}, {name: "Zagreb", country: "HR"}]
};

// Global DOM Selectors
const cityInput = document.getElementById("city-search-input");
const suggestionsList = document.getElementById("suggestions-list");
const searchTriggerBtn = document.getElementById("search-trigger-btn");
const searchOverlay = document.getElementById("search-overlay");
const closeSearchBtn = document.getElementById("close-search-btn");
const executeSearchBtn = document.getElementById("execute-search-btn");
const cityManagerBtn = document.getElementById("city-manager-btn");
const alertContainer = document.querySelector(".alert-container");

// ==========================================
// 2. INITIALIZATION ON DOM LOAD
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    // --- Alert Slider Carousel Logic ---
    const slider = document.querySelector(".alert-slider");
    const cards = document.querySelectorAll(".alert-card");
    const dots = document.querySelectorAll(".dot");

    if (slider && cards.length > 0) {
        const observerOptions = {
            root: slider,
            threshold: 0.5
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const cardIndex = Array.from(cards).indexOf(entry.target);
                    dots.forEach((dot) => {
                        if (parseInt(dot.getAttribute("data-index")) === cardIndex) {
                            dot.classList.add("active");
                        } else {
                            dot.classList.remove("active");
                        }
                    });
                }
            });
        }, observerOptions);

        cards.forEach((card) => observer.observe(card));
    }

    // --- Bottom Left City Manager Panel Trigger ---
    if (cityManagerBtn && alertContainer) {
        cityManagerBtn.addEventListener("click", () => {
            alertContainer.classList.toggle("active");
            updateCitySlider();
        });
    }

    // --- Search Overlay Popup Control ---
    if (searchTriggerBtn && searchOverlay && cityInput) {
        searchTriggerBtn.addEventListener("click", () => {
            searchOverlay.style.setProperty("display", "block", "important");
            searchOverlay.classList.remove("hidden");
            cityInput.focus();
        });
    }

    if (closeSearchBtn && searchOverlay && cityInput) {
        closeSearchBtn.addEventListener("click", () => {
            closeSearchInterface();
        });
    }

    // --- Search Triggers Fixed ---
    if (executeSearchBtn) {
        executeSearchBtn.addEventListener("click", (e) => {
            e.preventDefault();
            handleSearch();
        });
    }

    if (cityInput) {
        cityInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                handleSearch();
            }
        });

        cityInput.addEventListener("input", (e) => {
            const query = e.target.value.trim();
            clearTimeout(debounceTimeout);
            
            if (!query) {
                suggestionsList.style.display = "none";
                return;
            }

            if (query.length === 1) {
                const letter = query.toLowerCase();
                const mockMatches = popularCitiesByLetter[letter] || [];
                displaySuggestions(mockMatches);
                return;
            }

            debounceTimeout = setTimeout(() => {
                fetchCitySuggestions(query);
            }, 50);
        });
    }
    
    // Auto-run slide cycle for insights card deck
    const insightsSlider = document.querySelector('.insights-slider');
    const insightsDots = document.querySelectorAll('.ins-dot');
    let currentInsightIndex = 0;
    const totalInsights = 4;

    if (insightsSlider) {
        setInterval(() => {
            currentInsightIndex = (currentInsightIndex + 1) % totalInsights;
            insightsSlider.style.transform = `translateX(-${currentInsightIndex * 100}%)`;
            insightsDots.forEach((dot, idx) => {
                dot.classList.toggle('active', idx === currentInsightIndex);
            });
        }, 4000);
    }
});

// ==========================================
// 3. CORE APPLICATION LOGIC & ACTIONS (OPEN-METEO)
// ==========================================

function closeSearchInterface() {
    if (searchOverlay) {
        searchOverlay.classList.add("hidden"); 
        searchOverlay.style.setProperty("display", "none", "important");
    }
    if (suggestionsList) {
        suggestionsList.style.display = "none";
    }
    if (cityInput) {
        cityInput.value = ""; 
    }
}

async function handleSearch() {
    if (!cityInput) return;
    const query = cityInput.value.trim();
    if (!query) return;

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    
    try {
        const response = await fetch(geoUrl);
        const geoData = await response.json();
        
        if (geoData.results && geoData.results.length > 0) {
            const { latitude, longitude, name } = geoData.results[0];
            
            // 2. Weather Fetch with correct daily parameter declarations
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=auto`;
            const weatherResponse = await fetch(weatherUrl);
            const data = await weatherResponse.json();
            
            const codeMap = {
                0: { text: "Clear sky", icon: "☀️" },
                1: { text: "Mainly clear", icon: "🌤" },
                2: { text: "Partly cloudy", icon: "☁️" },
                3: { text: "Overcast", icon: "☁️" },
                45: { text: "Fog", icon: "🌫️" },
                48: { text: "Depositing rime fog", icon: "🌫️" },
                51: { text: "Light drizzle", icon: "⛆" },
                53: { text: "Moderate drizzle", icon: "⛆" },
                55: { text: "Dense drizzle", icon: "⛆" },
                61: { text: "Slight rain", icon: "⛆" },
                63: { text: "Moderate rain", icon: "⛆" },
                65: { text: "Heavy rain", icon: "⛆" },
                71: { text: "Slight snow", icon: "❄️" },
                73: { text: "Moderate snow", icon: "❄️" },
                75: { text: "Heavy snow", icon: "❄️" },
                80: { text: "Slight rain showers", icon: "⛆" },
                81: { text: "Moderate rain showers", icon: "⛆" },
                82: { text: "Violent rain showers", icon: "⛈️" },
                95: { text: "Thunderstorm", icon: "⛈️" }
            };
            
            // 3. Process Current Weather
            const currentData = data.current;
            const weatherCondition = codeMap[currentData.weather_code] || { text: "Clear", icon: "☀️" };
            const currentTemp = Math.round(currentData.temperature_2m);
            const maxTemp = data.daily ? Math.round(data.daily.temperature_2m_max[0]) : currentTemp;
            const minTemp = data.daily ? Math.round(data.daily.temperature_2m_min[0]) : currentTemp;

            const elCity = document.querySelector(".city-name");
            const elTemp = document.querySelector(".temperature");
            const elCond = document.querySelector(".condition");
            const elFeels = document.querySelector(".feels-like");
            const elHighLow = document.querySelector(".high-low");

            if(elCity) elCity.textContent = name;
            if(elTemp) elTemp.textContent = `${currentTemp}°`;
            if(elCond) elCond.textContent = weatherCondition.text;
            if(elFeels) elFeels.textContent = `Feels like ${currentTemp}°`;
            if(elHighLow) elHighLow.textContent = `↑${maxTemp}°/↓${minTemp}°`;
            
            // 4. GENERATE CITY TIME-SPECIFIC HOURLY FORECAST
            const hourlyContainer = document.getElementById("hourly-forecast-row");
            if (hourlyContainer && data.hourly && data.hourly.time) {
                hourlyContainer.innerHTML = ""; 
                const targetCityTime = new Date(currentData.time);
                const startHourBoundary = new Date(targetCityTime.getTime() + (1 * 60 * 60 * 1000));
                let renderedCount = 0;
                
                for (let i = 0; i < data.hourly.time.length; i++) {
                    const itemTime = new Date(data.hourly.time[i]);
                    if (itemTime.getTime() < startHourBoundary.getTime()) continue;
                    if (renderedCount >= 24) break; 
                    
                    const tempVal = Math.round(data.hourly.temperature_2m[i]);
                    const conditionCode = data.hourly.weather_code[i];
                    const popVal = data.hourly.precipitation_probability[i];
                    const itemCondition = codeMap[conditionCode] || { text: "Clear", icon: "☀️" };
                    
                    let hours = itemTime.getHours();
                    const ampm = hours >= 12 ? 'pm' : 'am';
                    hours = hours % 12;
                    hours = hours ? hours : 12; 
                    const timeLabel = `${hours}:00 ${ampm}`;
                    
                    const hourlyItem = document.createElement("div");
                    hourlyItem.classList.add("hourly-item");
                    hourlyItem.innerHTML = `
                        <span class="hour">${timeLabel}</span>
                        <span class="weather-icon">${itemCondition.icon}</span>
                        <span class="hourly-temp">${tempVal}°</span>
                        <span class="precipitation">💧 ${popVal}%</span>
                    `;
                    hourlyContainer.appendChild(hourlyItem);
                    renderedCount++;
                }
            }
            
           // 5. GENERATE DYNAMIC DAILY FORECAST
const dailyContainer = document.getElementById("daily-forecast-container");
if (dailyContainer && data.daily && data.daily.time) {
    dailyContainer.innerHTML = ""; 
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 0; i < data.daily.time.length; i++) {
        const dateObj = new Date(data.daily.time[i]);
        const dayLabel = dayNames[dateObj.getDay()];
        
        const maxT = Math.round(data.daily.temperature_2m_max[i]);
        const minT = Math.round(data.daily.temperature_2m_min[i]);
        
        const dayCode = data.daily.weather_code[i];
        const dayCondition = codeMap[dayCode] || { icon: "☁️" };
        
        // 🌟 CHANGE THIS LINE: It now grabs the real max rain probability for that day!
        const rainChance = data.daily.precipitation_probability_max ? data.daily.precipitation_probability_max[i] : 0; 

        const forecastRow = document.createElement("div");
        forecastRow.classList.add("forecast-row");
        forecastRow.innerHTML = `
            <span class="day-name">${dayLabel}</span>
            <span class="rain-chance">💧 ${rainChance}%</span>
            <span class="weather-icons">${dayCondition.icon}</span>
            <span class="temp">${maxT}° ${minT}°</span>
        `;
        dailyContainer.appendChild(forecastRow);
    }

    const footerDiv = document.createElement("div");
    footerDiv.classList.add("forecast-footer");
    footerDiv.innerHTML = `
        <span>7-day forecast</span>
        <span class="arrow">&gt;</span>
    `;
    dailyContainer.appendChild(footerDiv);
}
            
            registerNewCity(name);
            if (typeof closeSearchInterface === "function") {
                closeSearchInterface();
            }
        } else {
            alert("City not found! Please check spelling.");
        }
    } catch (error) {
        console.error("Error executing dynamic weather processing layout:", error);
    }
}
async function fetchCitySuggestions(query) {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
    try {
        const response = await fetch(geoUrl);
        const data = await response.json();
        displaySuggestions(data.results || []);
    } catch (error) {
        console.error("Error fetching suggestions:", error);
    }
}

function displaySuggestions(cities) {
    if (!suggestionsList) return;
    suggestionsList.innerHTML = "";
    
    if (cities.length === 0) {
        suggestionsList.style.display = "none";
        return;
    }

    cities.forEach(city => {
        const item = document.createElement("div");
        item.classList.add("suggestion-item");
        
        const adminText = city.admin1 ? `, ${city.admin1}` : "";
        item.textContent = `${city.name}${adminText}, ${city.country}`;
        
        item.addEventListener("click", () => {
            if (cityInput) {
                cityInput.value = city.name;
                suggestionsList.style.display = "none";
                handleSearch(); 
            }
        });
        
        suggestionsList.appendChild(item);
    });

    suggestionsList.style.display = "block";
}

function updateCitySlider() {
    const sliderContainer = document.querySelector(".alert-slider");
    if (!sliderContainer) return;

    sliderContainer.innerHTML = ""; 

    savedCities.forEach((city, index) => {
        const card = document.createElement("div");
        card.className = "alert-card city-slide-card";
        card.setAttribute("data-index", index);
        card.style.cursor = "pointer";
        
        card.innerHTML = `
            <h3>${city}</h3>
            <p>Tap to view weather</p>
        `;

        card.addEventListener("click", () => {
            if (cityInput) {
                cityInput.value = city;
                handleSearch(); 
                if (alertContainer) alertContainer.classList.remove("active");
            }
        });

        sliderContainer.appendChild(card);
    });
}

function registerNewCity(cityName) {
    if (cityName && !savedCities.includes(cityName)) {
        savedCities.push(cityName);
        updateCitySlider();
    }
}

document.addEventListener("click", (e) => {
    if (suggestionsList && cityInput && e.target !== cityInput && e.target !== suggestionsList) {
        suggestionsList.style.display = "none";
    }
});