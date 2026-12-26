
const clock = document.querySelector("#clock");

const searchInputs = [
    document.querySelector("#search1"),
    document.querySelector("#search2"),
    document.querySelector("#search3")
];

const cityLists = [
    document.querySelector("#citiesList1"),
    document.querySelector("#citiesList2"),
    document.querySelector("#citiesList3")
];

const compareButton = document.querySelector("#compareButton");
const activitySelect = document.querySelector("#activity");
const message = document.querySelector("#message");
const results = document.querySelector("#results");
const recommendation = document.querySelector("#recommendation");

const weatherCodes = {
    0: "Ясное небо",
    1: "Преимущественно ясно",
    2: "Переменная облачность",
    3: "Пасмурно",
    45: "Туман",
    48: "Изморозь",
    51: "Слабая морось",
    53: "Умеренная морось",
    55: "Сильная морось",
    56: "Слабая ледяная морось",
    57: "Сильная ледяная морось",
    61: "Небольшой дождь",
    63: "Умеренный дождь",
    65: "Сильный дождь",
    66: "Слабый ледяной дождь",
    67: "Сильный ледяной дождь",
    71: "Небольшой снегопад",
    73: "Умеренный снегопад",
    75: "Сильный снегопад",
    77: "Снежные зерна",
    80: "Небольшой ливень",
    81: "Умеренный ливень",
    82: "Сильный ливень",
    85: "Небольшой ливневый снегопад",
    86: "Сильный ливневый снегопад",
    95: "Гроза",
    96: "Гроза с небольшим градом",
    99: "Гроза с сильным градом"
};

const activities = {
    picnic: {
        name: "пикника",
        criteria: [
            {
                name: "Температура от 18 до 28 °C",
                check: day => day.temperature_2m_max >= 18 && day.temperature_2m_max <= 28
            },
            {
                name: "Вероятность осадков не более 20%",
                check: day => day.precipitation_probability_max <= 20
            },
            {
                name: "Ветер не более 5 м/с",
                check: day => day.wind_speed_10m_max <= 5
            },
            {
                name: "УФ-индекс не более 6",
                check: day => day.uv_index_max <= 6
            },
            {
                name: "Солнечное сияние не менее 4 часов",
                check: day => day.sunshine_duration >= 14400
            }
        ]
    },

    fishing: {
        name: "рыбалки",
        criteria: [
            {
                name: "Температура от 10 до 25 °C",
                check: day => day.temperature_2m_max >= 10 && day.temperature_2m_max <= 25
            },
            {
                name: "Вероятность осадков не более 30%",
                check: day => day.precipitation_probability_max <= 30
            },
            {
                name: "Ветер не более 6 м/с",
                check: day => day.wind_speed_10m_max <= 6
            },
            {
                name: "УФ-индекс не более 7",
                check: day => day.uv_index_max <= 7
            },
            {
                name: "Солнечное сияние не менее 3 часов",
                check: day => day.sunshine_duration >= 10800
            }
        ]
    },

    skiing: {
        name: "катания на лыжах",
        criteria: [
            {
                name: "Температура от -10 до 2 °C",
                check: day => day.temperature_2m_max >= -10 && day.temperature_2m_max <= 2
            },
            {
                name: "Вероятность осадков не более 50%",
                check: day => day.precipitation_probability_max <= 50
            },
            {
                name: "Ветер не более 8 м/с",
                check: day => day.wind_speed_10m_max <= 8
            },
            {
                name: "УФ-индекс не более 5",
                check: day => day.uv_index_max <= 5
            },
            {
                name: "Снегопад не менее 1 см",
                check: day => day.snowfall_sum >= 1
            }
        ]
    }
};

async function findCity(name) {
    const params = new URLSearchParams({
        name: name,
        count: 5,
        language: "ru",
        format: "json"
    });

    const response = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?" + params
    );

    if (!response.ok) {
        throw new Error("Не удалось выполнить поиск города");
    }

    const data = await response.json();

    return data.results || [];
}

searchInputs.forEach((input, index) => {
    let timer;

    input.addEventListener("input", function () {
        clearTimeout(timer);

        const name = input.value.trim();

        cityLists[index].innerHTML = "";

        if (name.length < 3) {
            return;
        }

        timer = setTimeout(async function () {
            try {
                const cities = await findCity(name);

                if (input.value.trim() !== name) {
                    return;
                }

                cities.forEach(city => {
                    const option = document.createElement("option");

                    option.value = city.name;

                    if (city.country) {
                        option.label = city.name + ", " + city.country;
                    }

                    cityLists[index].append(option);
                });
            } catch (error) {
                message.textContent = error.message;
            }
        }, 500);
    });
});

async function getSelectedCity(input) {
    const name = input.value.trim();

    if (!name) {
        throw new Error("Заполните все три поля с городами");
    }

    const cities = await findCity(name);

    if (cities.length === 0) {
        throw new Error("Город " + name + " не найден");
    }

    const city = cities.find(
        item => item.name.toLowerCase() === name.toLowerCase()
    ) || cities[0];

    return city;
}

async function getWeatherAPI(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        daily: [
            "temperature_2m_min",
            "temperature_2m_max",
            "weather_code",
            "precipitation_probability_max",
            "wind_speed_10m_max",
            "uv_index_max",
            "sunshine_duration",
            "snowfall_sum"
        ].join(","),
        forecast_days: 7,
        timezone: "auto",
        wind_speed_unit: "ms"
    });

    const url = "https://api.open-meteo.com/v1/forecast?" + params;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Не удалось получить прогноз погоды");
    }

    return await response.json();
}

function updateClock() {
    const now = new Date();

    clock.textContent = now.toLocaleString("ru-RU");
}

function formatDate(date) {
    const day = new Date(date + "T00:00:00");

    return day.toLocaleDateString("ru-RU", {
        weekday: "long",
        day: "numeric",
        month: "long"
    });
}

function getDayData(daily, index) {
    return {
        temperature_2m_min: daily.temperature_2m_min[index],
        temperature_2m_max: daily.temperature_2m_max[index],
        precipitation_probability_max: daily.precipitation_probability_max[index],
        wind_speed_10m_max: daily.wind_speed_10m_max[index],
        uv_index_max: daily.uv_index_max[index],
        sunshine_duration: daily.sunshine_duration[index],
        snowfall_sum: daily.snowfall_sum[index],
        weather_code: daily.weather_code[index],
        date: daily.time[index]
    };
}

function calculateScore(day, activity) {
    const criteria = activities[activity].criteria;

    const passed = criteria.filter(criterion => {
        const values = [
            day.temperature_2m_max,
            day.precipitation_probability_max,
            day.wind_speed_10m_max,
            day.uv_index_max,
            day.sunshine_duration,
            day.snowfall_sum
        ];

        if (values.some(value => value === null || value === undefined)) {
            return false;
        }

        return criterion.check(day);
    });

    return {
        score: passed.length,
        passed: passed.map(criterion => criterion.name)
    };
}

function renderTable(citiesData, activity) {
    results.innerHTML = "";

    const table = document.createElement("table");
    const header = document.createElement("thead");
    const headerRow = document.createElement("tr");

    const headings = [
        "Город",
        "Дата",
        "Температура",
        "Погода",
        "Осадки",
        "Ветер",
        "УФ-индекс",
        "Солнце",
        "Снег",
        "Баллы"
    ];

    headings.forEach(heading => {
        const th = document.createElement("th");
        th.textContent = heading;
        headerRow.append(th);
    });

    header.append(headerRow);

    const tbody = document.createElement("tbody");

    citiesData.forEach(city => {
        city.days.forEach(day => {
            const row = document.createElement("tr");

            const score = calculateScore(day, activity);

            const values = [
                city.name,
                formatDate(day.date),
                day.temperature_2m_min + " ... " + day.temperature_2m_max + " °C",
                weatherCodes[day.weather_code] || "Нет данных",
                day.precipitation_probability_max + "%",
                day.wind_speed_10m_max + " м/с",
                day.uv_index_max,
                (day.sunshine_duration / 3600).toFixed(1) + " ч",
                day.snowfall_sum + " см",
                score.score + " / 5"
            ];

            values.forEach(value => {
                const td = document.createElement("td");
                td.textContent = value;
                row.append(td);
            });

            tbody.append(row);
        });
    });

    table.append(header, tbody);
    results.append(table);
}

function renderRecommendation(citiesData, activity) {
    let bestDay = null;

    citiesData.forEach(city => {
        city.days.forEach(day => {
            const result = calculateScore(day, activity);

            if (!bestDay || result.score > bestDay.score) {
                bestDay = {
                    city: city.name,
                    date: day.date,
                    score: result.score,
                    passed: result.passed,
                    day: day
                };
            }
        });
    });

    recommendation.innerHTML = "";

    const title = document.createElement("h3");
    title.textContent = "Лучший вариант для " + activities[activity].name;

    const cityText = document.createElement("p");
    cityText.textContent = "Город: " + bestDay.city;

    const dateText = document.createElement("p");
    dateText.textContent = "Дата: " + formatDate(bestDay.date);

    const scoreText = document.createElement("p");
    scoreText.textContent = "Выполнено критериев: " + bestDay.score + " из 5";

    const explanation = document.createElement("p");

    if (bestDay.passed.length > 0) {
        explanation.textContent =
            "Подходящие условия: " + bestDay.passed.join("; ") + ".";
    } else {
        explanation.textContent =
            "В этот день ни один из выбранных критериев не выполнен.";
    }

    recommendation.append(
        title,
        cityText,
        dateText,
        scoreText,
        explanation
    );
}

async function compareWeather() {
    message.textContent = "";
    results.innerHTML = "";
    recommendation.textContent = "Загружаем прогноз погоды...";

    compareButton.disabled = true;

    try {
        const cities = await Promise.all(
            searchInputs.map(input => getSelectedCity(input))
        );

        const uniqueCities = new Set(
            cities.map(city => city.latitude + "," + city.longitude)
        );

        if (uniqueCities.size !== 3) {
            throw new Error("Выберите три разных города");
        }

        const citiesData = await Promise.all(
            cities.map(async city => {
                const data = await getWeatherAPI(
                    city.latitude,
                    city.longitude
                );

                const days = data.daily.time.map((date, index) => {
                    return getDayData(data.daily, index);
                });

                return {
                    name: city.name,
                    days: days
                };
            })
        );

        const activity = activitySelect.value;

        renderTable(citiesData, activity);
        renderRecommendation(citiesData, activity);

    } catch (error) {
        message.textContent = error.message;
        recommendation.textContent = "Не удалось выполнить сравнение.";
    } finally {
        compareButton.disabled = false;
    }
}

compareButton.addEventListener("click", compareWeather);

updateClock();

setInterval(updateClock, 1000);