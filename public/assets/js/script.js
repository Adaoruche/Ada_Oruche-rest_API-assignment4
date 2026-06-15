let API_KEY = '0b8779d79f254ab8b8653604261406';
let BASE_URL = 'https://api.weatherapi.com/v1/current.json';

let select         = document.getElementById('citySelect');
let card           = document.getElementById('weatherCard');
let bgLayer        = document.getElementById('bgLayer');
let statusMsg      = document.getElementById('statusMsg');
let cardCity       = document.getElementById('cardCity');
let cardCountry    = document.getElementById('cardCountry');
let cardIcon       = document.getElementById('cardIcon');
let cardTemp       = document.getElementById('cardTemp');
let cardCondition  = document.getElementById('cardCondition');
let detailFeels    = document.getElementById('detailFeels');
let detailHumidity = document.getElementById('detailHumidity');
let detailWind     = document.getElementById('detailWind');
let weatherGrid    = document.getElementById('weatherGrid');
let sunriseVal     = document.getElementById('sunriseVal');
let sunsetVal      = document.getElementById('sunsetVal');
let sunriseLabel   = document.getElementById('sunriseLabel');
let sunsetLabel    = document.getElementById('sunsetLabel');
let sunBarFill     = document.getElementById('sunBarFill');
let sunDot         = document.getElementById('sunDot');
let sunStatus      = document.getElementById('sunStatus');
let precipVal      = document.getElementById('precipVal');
let precipBarFill  = document.getElementById('precipBarFill');
let precipDesc     = document.getElementById('precipDesc');
let aqiScore       = document.getElementById('aqiScore');
let aqiLabel       = document.getElementById('aqiLabel');
let aqiNeedle      = document.getElementById('aqiNeedle');
let pm25           = document.getElementById('pm25');
let pm10           = document.getElementById('pm10');
let o3             = document.getElementById('o3');
let no2            = document.getElementById('no2');
let uvScore        = document.getElementById('uvScore');
let uvLabel        = document.getElementById('uvLabel');
let uvBarFill      = document.getElementById('uvBarFill');

function getTheme(conditionText) {
  let c = conditionText.toLowerCase();
  if (c.includes('thunder') || c.includes('storm'))                        return 'thunder';
  if (c.includes('snow') || c.includes('blizzard') || c.includes('sleet')) return 'snowy';
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower')) return 'rainy';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze'))       return 'fog';
  if (c.includes('cloud') || c.includes('overcast'))                        return 'cloudy';
  if (c.includes('clear') && c.includes('night'))                           return 'clear';
  if (c.includes('sunny') || c.includes('clear'))                           return 'sunny';
  return 'cloudy';
}

function getAqiLabel(index) {
  let labels = ['Good', 'Moderate', 'Unhealthy for Sensitive', 'Unhealthy', 'Very Unhealthy', 'Hazardous'];
  return labels[index - 1] || '—';
}

function getUvLabel(uv) {
  if (uv <= 2)  return 'Low';
  if (uv <= 5)  return 'Moderate';
  if (uv <= 7)  return 'High';
  if (uv <= 10) return 'Very High';
  return 'Extreme';
}

function getPrecipDesc(mm) {
  if (mm === 0)  return 'No precipitation';
  if (mm < 2.5)  return 'Light precipitation';
  if (mm < 10)   return 'Moderate precipitation';
  if (mm < 50)   return 'Heavy precipitation';
  return 'Very heavy precipitation';
}

function timeToMinutes(timeStr) {
  let [time, period] = timeStr.split(' ');
  let [hours, minutes] = time.split(':').map(Number);
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function renderSun(astro, localtime) {
  let sunrise = astro.sunrise;
  let sunset  = astro.sunset;

  sunriseVal.textContent   = sunrise;
  sunsetVal.textContent    = sunset;
  sunriseLabel.textContent = sunrise;
  sunsetLabel.textContent  = sunset;

  let timeParts      = localtime.split(' ');
  let timeOnly       = timeParts[1];
  let hourMin        = timeOnly.split(':').map(Number);
  let currentMinutes = hourMin[0] * 60 + hourMin[1];
  let sunriseMin     = timeToMinutes(sunrise);
  let sunsetMin      = timeToMinutes(sunset);
  let totalDaylight  = sunsetMin - sunriseMin;
  let elapsed        = currentMinutes - sunriseMin;
  let percent        = Math.min(Math.max((elapsed / totalDaylight) * 100, 0), 100);

  sunBarFill.style.width = percent + '%';
  sunDot.style.left      = percent + '%';

  if (currentMinutes < sunriseMin) {
    sunStatus.textContent = 'Before sunrise';
  } else if (currentMinutes > sunsetMin) {
    sunStatus.textContent = 'After sunset';
  } else {
    let remaining = sunsetMin - currentMinutes;
    let hrs       = Math.floor(remaining / 60);
    let mins      = remaining % 60;
    sunStatus.textContent = `${hrs}h ${mins}m until sunset`;
  }
}

function renderPrecip(precipMm) {
  let capped  = Math.min(precipMm, 50);
  let percent = (capped / 50) * 100;
  precipVal.textContent     = precipMm.toFixed(1);
  precipBarFill.style.width = percent + '%';
  precipDesc.textContent    = getPrecipDesc(precipMm);
}

function renderAqi(air) {
  let index   = air['us-epa-index'];
  let percent = ((index - 1) / 5) * 100;
  aqiScore.textContent  = index;
  aqiLabel.textContent  = getAqiLabel(index);
  aqiNeedle.style.left  = percent + '%';
  pm25.textContent      = air.pm2_5.toFixed(1) + ' µg';
  pm10.textContent      = air.pm10.toFixed(1) + ' µg';
  o3.textContent        = air.o3.toFixed(1) + ' µg';
  no2.textContent       = air.no2.toFixed(1) + ' µg';
}

function renderUv(uvIndex) {
  let percent         = Math.min((uvIndex / 11) * 100, 100);
  uvScore.textContent = uvIndex;
  uvLabel.textContent = getUvLabel(uvIndex);
  uvBarFill.style.width = percent + '%';
}

async function fetchWeather(city) {
  card.classList.remove('visible');
  weatherGrid.classList.remove('visible');
  statusMsg.innerHTML = `<span class="loader"></span> Fetching weather for ${city}…`;
  statusMsg.classList.remove('error-msg');

  let url = `${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(city)}&aqi=yes`;

  try {
    let res  = await fetch(url);
    if (!res.ok) {
      let errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `HTTP ${res.status}`);
    }
    let data = await res.json();
    renderWeather(data);
  } catch (err) {
    statusMsg.textContent = `⚠ ${err.message}`;
    statusMsg.classList.add('error-msg');
  }
}

function renderWeather(data) {
  let loc   = data.location;
  let cur   = data.current;
  let astro = data.forecast?.forecastday?.[0]?.astro;

  cardCity.textContent       = loc.name;
  cardCountry.textContent    = `${loc.region ? loc.region + ', ' : ''}${loc.country}`;
  cardTemp.innerHTML         = `${Math.round(cur.temp_c)}<sup>°C</sup>`;
  cardCondition.textContent  = cur.condition.text;
  detailFeels.textContent    = Math.round(cur.feelslike_c);
  detailHumidity.textContent = cur.humidity;
  detailWind.textContent     = Math.round(cur.wind_kph);

  let iconSrc        = 'https:' + cur.condition.icon.replace('64x64', '128x128');
  cardIcon.src           = iconSrc;
  cardIcon.alt           = cur.condition.text;
  cardIcon.style.display = 'block';

  bgLayer.className = `bg-layer ${getTheme(cur.condition.text)}`;

  renderPrecip(cur.precip_mm);
  renderAqi(cur.air_quality);
  renderUv(cur.uv);

  if (astro) {
    renderSun(astro, loc.localtime);
  } else {
    fetchAstro(loc.name, loc.localtime);
  }

  requestAnimationFrame(() => {
    card.classList.add('visible');
    weatherGrid.classList.add('visible');
  });

  statusMsg.textContent = `Last updated: ${loc.localtime}`;
}

async function fetchAstro(city, localtime) {
  let url = `https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${encodeURIComponent(city)}&days=1&aqi=no`;
  try {
    let res   = await fetch(url);
    let data  = await res.json();
    let astro = data.forecast?.forecastday?.[0]?.astro;
    if (astro) renderSun(astro, localtime);
  } catch (e) {
    sunStatus.textContent = 'Sun data unavailable';
  }
}

select.addEventListener('change', () => {
  let city = select.value;
  if (!city) return;
  fetchWeather(city);
});