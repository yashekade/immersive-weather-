const cityInput = document.getElementById('city-input');
const suggestionsList = document.getElementById('suggestions');
const mapPreview = document.getElementById('map-preview');
const mapIframe = document.getElementById('map-iframe');
const weatherInfo = document.getElementById('weather-info');
const errorMsg = document.getElementById('error-msg');

// All DOM Elements for Data
const cityNameEl = document.getElementById('city-name');
const tempEl = document.getElementById('temperature');
const descEl = document.getElementById('description');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const pressureEl = document.getElementById('pressure');
const cloudCoverEl = document.getElementById('cloud-cover');
const precipEl = document.getElementById('precipitation');

const animatedBg = document.getElementById('animated-bg');

let typingTimer;
let lightningInterval; 

// 1. AUTOCOMPLETE
cityInput.addEventListener('input', () => {
    clearTimeout(typingTimer);
    const query = cityInput.value.trim();
    if (query.length < 2) {
        suggestionsList.style.display = 'none'; mapPreview.style.display = 'none'; return;
    }
    typingTimer = setTimeout(() => { fetchCitySuggestions(query); }, 300);
});

async function fetchCitySuggestions(query) {
    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${query}&count=5&language=en&format=json`;
        const response = await fetch(url);
        const data = await response.json();

        suggestionsList.innerHTML = '';
        if (data.results && data.results.length > 0) {
            data.results.forEach(city => {
                const li = document.createElement('li');
                li.innerText = `${city.name}, ${city.country || ''}`;
                
                li.addEventListener('mouseenter', () => {
                    const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${city.longitude-0.1},${city.latitude-0.1},${city.longitude+0.1},${city.latitude+0.1}&layer=mapnik`;
                    mapIframe.src = mapUrl;
                    mapPreview.style.display = 'block';
                });

                li.addEventListener('click', () => {
                    cityInput.value = city.name;
                    suggestionsList.style.display = 'none';
                    mapPreview.style.display = 'none';
                    getWeatherFromCoordinates(city.latitude, city.longitude, city.name);
                });
                suggestionsList.appendChild(li);
            });
            suggestionsList.style.display = 'block';
        } else {
            suggestionsList.style.display = 'none';
        }
    } catch (error) { console.error("Geocoding Error:", error); }
}

// 2. FETCH DETAILED WEATHER
async function getWeatherFromCoordinates(lat, lon, cityName) {
    weatherInfo.style.display = 'none'; errorMsg.style.display = 'none';
    try {
        // Updated URL to fetch all 6 new detailed metrics
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,cloud_cover,surface_pressure,wind_speed_10m,weather_code`;
        const response = await fetch(url);
        const data = await response.json();
        updateUI(data.current, cityName);
    } catch (error) {
        errorMsg.innerText = "Failed to load weather data."; errorMsg.style.display = 'block';
    }
}

// 3. UI UPDATE & DATA POPULATION
function updateUI(current, cityName) {
    cityNameEl.innerText = cityName;
    tempEl.innerText = Math.round(current.temperature_2m);
    
    // Injecting the new detailed data
    feelsLikeEl.innerText = `${Math.round(current.apparent_temperature)}°C`;
    humidityEl.innerText = `${current.relative_humidity_2m}%`;
    windEl.innerText = `${current.wind_speed_10m} km/h`;
    pressureEl.innerText = `${Math.round(current.surface_pressure)} hPa`;
    cloudCoverEl.innerText = `${current.cloud_cover}%`;
    precipEl.innerText = `${current.precipitation} mm`;

    const code = current.weather_code;
    let description = "Clear";
    let bgCondition = "Clear";
    let severity = "moderate";

    if (code === 0) { description = "Clear Sky"; bgCondition = "Clear"; severity = "light"; }
    else if (code === 1) { description = "Mainly Clear"; bgCondition = "Clouds"; severity = "light"; }
    else if (code === 2) { description = "Partly Cloudy"; bgCondition = "Clouds"; severity = "moderate"; }
    else if (code === 3) { description = "Overcast"; bgCondition = "Clouds"; severity = "heavy"; }
    
    else if ([51, 61, 80].includes(code)) { description = "Light Rain"; bgCondition = "Rain"; severity = "light"; }
    else if ([53, 63, 81].includes(code)) { description = "Moderate Rain"; bgCondition = "Rain"; severity = "moderate"; }
    else if ([55, 65, 82].includes(code)) { description = "Heavy Rain"; bgCondition = "Rain"; severity = "heavy"; }
    
    else if ([71, 85].includes(code)) { description = "Light Snow"; bgCondition = "Snow"; severity = "light"; }
    else if (code === 73) { description = "Moderate Snow"; bgCondition = "Snow"; severity = "moderate"; }
    else if ([75, 86].includes(code)) { description = "Heavy Snow"; bgCondition = "Snow"; severity = "heavy"; }
    
    else if ([95, 96, 99].includes(code)) { 
        description = "Thunderstorm"; bgCondition = "Thunderstorm"; 
        severity = code === 95 ? "moderate" : "heavy"; 
    }

    descEl.innerText = description;
    changeBackground(bgCondition, severity);
    weatherInfo.style.display = 'block';
}

// 4. ADVANCED ANIMATION ENGINE
function changeBackground(condition, severity) {
    animatedBg.innerHTML = '';
    document.body.className = ''; 
    clearInterval(lightningInterval); 

    let particleMultiplier = severity === "light" ? 0.5 : (severity === "heavy" ? 2.5 : 1);

    switch (condition) {
        case 'Clear':
            document.body.classList.add('bg-clear');
            createSun(); // Inject the new sun!
            break;
        case 'Clouds':
            document.body.classList.add(severity === 'heavy' ? 'bg-heavy-clouds' : 'bg-clouds');
            createClouds(6 * particleMultiplier, severity);
            // Add a sun peeking behind light clouds
            if(severity === 'light') createSun(); 
            break;
        case 'Rain':
            document.body.classList.add('bg-rain');
            createRain(50 * particleMultiplier, severity);
            createClouds(3, 'heavy');
            break;
        case 'Snow':
            document.body.classList.add('bg-snow');
            createSnow(40 * particleMultiplier, severity);
            break;
        case 'Thunderstorm':
            document.body.classList.add('bg-thunder');
            createRain(80 * particleMultiplier, 'heavy');
            createClouds(4, 'heavy');
            createLightning(severity);
            break;
    }
}

// Particle Generators
function createSun() {
    let sun = document.createElement('div');
    sun.classList.add('sun-element');
    animatedBg.appendChild(sun);
}

function createClouds(count, severity) {
    for (let i = 0; i < count; i++) {
        let wrapper = document.createElement('div');
        wrapper.classList.add('cloud-wrapper');
        let shape = document.createElement('div');
        shape.classList.add('cloud-shape');
        if (severity === 'heavy') wrapper.classList.add('cloud-dark');
        
        let scale = Math.random() * 0.8 + 0.5;
        wrapper.style.transform = `scale(${scale})`;
        wrapper.style.top = `${Math.random() * 40}vh`; 
        wrapper.style.left = `-${Math.random() * 300}px`;
        let speedBase = severity === 'heavy' ? 15 : 25;
        wrapper.style.animationDuration = `${Math.random() * 15 + speedBase}s`;
        
        wrapper.appendChild(shape);
        animatedBg.appendChild(wrapper);
    }
}

function createRain(count, severity) {
    for (let i = 0; i < count; i++) {
        let drop = document.createElement('div');
        drop.classList.add('drop');
        drop.style.height = `${Math.random() * 15 + 10}px`;
        drop.style.left = `${Math.random() * 100}vw`;
        drop.style.top = `-${Math.random() * 20}vh`; 
        let speed = severity === 'heavy' ? 0.4 : 0.7;
        drop.style.animationDuration = `${Math.random() * 0.3 + speed}s`;
        drop.style.animationDelay = `${Math.random() * 2}s`;
        if (severity === 'heavy') drop.style.transform = 'rotate(10deg)'; 
        animatedBg.appendChild(drop);
    }
}

function createSnow(count, severity) {
    for (let i = 0; i < count; i++) {
        let flake = document.createElement('div');
        flake.classList.add('flake');
        let sizeBase = severity === 'heavy' ? 6 : 3;
        flake.style.width = `${Math.random() * 5 + sizeBase}px`;
        flake.style.height = flake.style.width;
        flake.style.left = `${Math.random() * 100}vw`;
        flake.style.top = `-${Math.random() * 20}vh`;
        let speed = severity === 'heavy' ? 2 : 4;
        flake.style.animationDuration = `${Math.random() * 3 + speed}s`;
        flake.style.animationDelay = `${Math.random() * 3}s`;
        animatedBg.appendChild(flake);
    }
}

function createLightning(severity) {
    let flash = document.createElement('div');
    flash.classList.add('lightning-flash');
    animatedBg.appendChild(flash);

    let intervalTime = severity === 'heavy' ? 4000 : 8000;
    lightningInterval = setInterval(() => {
        if (Math.random() > 0.4) { 
            flash.classList.remove('spark-active');
            void flash.offsetWidth; 
            flash.classList.add('spark-active');
        }
    }, intervalTime);
}

// Hide dropdown on outside click
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) {
        suggestionsList.style.display = 'none'; mapPreview.style.display = 'none';
    }
});