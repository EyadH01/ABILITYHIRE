const PLACE_CATEGORIES = {
    restaurants: { en: "Restaurants", ar: "مطاعم", color: "#fb7185" },
    hotels: { en: "Hotels", ar: "فنادق", color: "#a78bfa" },
    shops: { en: "Shops", ar: "محلات", color: "#fb923c" },
    hospitals_and_clinics: { en: "Hospitals and clinics", ar: "مستشفيات وعيادات", color: "#38bdf8" },
    rehabilitation_centers: { en: "Rehabilitation centers", ar: "مراكز تأهيل", color: "#4ade80" },
    street_features: { en: "Ramps, elevators, toilets, parking", ar: "منحدرات ومصاعد ودورات مياه ومواقف", color: "#facc15" },
};

const PLACE_FEATURES = {
    wheelchair_entrance: { en: "Wheelchair accessible", ar: "مهيأ للكراسي المتحركة" },
    wheelchair_limited: { en: "Partly wheelchair accessible", ar: "مهيأ جزئياً للكراسي المتحركة" },
    wheelchair_restroom: { en: "Accessible restroom", ar: "دورة مياه مهيأة" },
    rehabilitation_services: { en: "Rehabilitation services", ar: "خدمات تأهيل" },
    elevator: { en: "Elevator", ar: "مصعد" },
    ramp: { en: "Wheelchair ramp", ar: "منحدر للكراسي المتحركة" },
    accessible_toilet: { en: "Accessible toilet", ar: "دورة مياه مهيأة" },
    lowered_kerb: { en: "Lowered kerb", ar: "رصيف منخفض" },
    accessible_parking: { en: "Disabled parking space", ar: "موقف لذوي الإعاقة" },
    tactile_paving: { en: "Tactile paving", ar: "أرضية ملموسة للمكفوفين" },
    braille: { en: "Braille signs", ar: "لوحات برايل" },
    speech_output: { en: "Speech output", ar: "إرشاد صوتي" },
    hearing_loop: { en: "Hearing loop", ar: "حلقة سمعية" },
    sign_language: { en: "Sign language", ar: "لغة إشارة" },
};

const MAP_CITIES = {
    "Amman": { ar: "عمّان", center: { lat: 31.9539, lng: 35.9106 } },
    "Irbid": { ar: "إربد", center: { lat: 32.5556, lng: 35.85 } },
    "Zarqa": { ar: "الزرقاء", center: { lat: 32.0728, lng: 36.088 } },
    "Madaba": { ar: "مادبا", center: { lat: 31.7165, lng: 35.7939 } },
    "Ma'an": { ar: "معان", center: { lat: 30.1962, lng: 35.736 } },
    "Jerash": { ar: "جرش", center: { lat: 32.2747, lng: 35.8961 } },
};

const EXPLORER_TEXTS = {
    en: {
        title: "Accessible places in Jordan",
        filterLabel: "Filter by disability type:",
        filterAll: "All",
        filterMobility: "Mobility",
        filterVisual: "Visual",
        filterHearing: "Hearing",
        filterCognitive: "Cognitive",
        nearestButton: "Nearest center to you",
        cityLabel: "City:",
        chooseCity: "Choose a city",
        legend: "Places on the map",
        mapLabel: "Map of accessible places",
        category: "Category",
        features: "Accessibility",
        address: "Address",
        phone: "Phone",
        directions: "Directions",
        notAvailable: "Not available",
        notConfirmed: "Wheelchair access is not confirmed",
        placesShown: "places shown on the map",
        loadFailed: "Places could not be loaded.",
        locationUnknown: "Your location is not known yet.",
        nearestIs: "The nearest center to you is:",
    },
    ar: {
        title: "مراكز ذوي الاحتياجات الخاصة في الأردن",
        filterLabel: "تصفية حسب نوع الإعاقة:",
        filterAll: "الكل",
        filterMobility: "حركية",
        filterVisual: "بصرية",
        filterHearing: "سمعية",
        filterCognitive: "معرفية",
        nearestButton: "أقرب مركز إليك",
        cityLabel: "المدينة:",
        chooseCity: "اختر مدينة",
        legend: "الأماكن على الخريطة",
        mapLabel: "خريطة الأماكن المهيأة",
        category: "التصنيف",
        features: "التسهيلات",
        address: "العنوان",
        phone: "رقم الهاتف",
        directions: "الاتجاهات",
        notAvailable: "غير متوفر",
        notConfirmed: "لم يتم تأكيد تهيئة المكان للكراسي المتحركة",
        placesShown: "مكان ظاهر على الخريطة",
        loadFailed: "تعذر تحميل الأماكن.",
        locationUnknown: "لم يتم تحديد موقعك بعد.",
        nearestIs: "أقرب مركز إليك هو:",
    },
};

function createPlacesExplorer(getLanguage) {
    const categoryBoxes = {};
    const markersByPlaceId = new Map();
    const visibleCategories = () => Object.keys(categoryBoxes).filter(category => categoryBoxes[category].checked);
    let map = null;
    let infoWindow = null;
    let clusterer = null;
    let places = [];
    let pendingRequest = null;

    const text = key => EXPLORER_TEXTS[getLanguage()][key];
    const label = entry => entry[getLanguage()];

    function announce(message) {
        document.getElementById("map-message").textContent = message;
    }

    function addLine(container, title, value) {
        const line = document.createElement("div");
        const heading = document.createElement("b");
        heading.textContent = `${title}: `;
        line.append(heading, value);
        container.appendChild(line);
    }

    function describeFeatures(place) {
        const features = place.features.map(feature => (PLACE_FEATURES[feature] ? label(PLACE_FEATURES[feature]) : feature));
        return features.length > 0 ? features.join(" · ") : text("notConfirmed");
    }

    function placeTitle(place) {
        return place.name || (PLACE_FEATURES[place.features[0]] ? label(PLACE_FEATURES[place.features[0]]) : label(PLACE_CATEGORIES[place.category]));
    }

    function describePlace(place) {
        const container = document.createElement("div");
        container.className = "place-details";
        container.dir = getLanguage() === "ar" ? "rtl" : "ltr";
        const title = document.createElement("strong");
        title.textContent = placeTitle(place);
        container.appendChild(title);
        addLine(container, text("category"), label(PLACE_CATEGORIES[place.category]));
        addLine(container, text("features"), describeFeatures(place));
        addLine(container, text("address"), place.address || text("notAvailable"));
        addLine(container, text("phone"), place.phone_number || text("notAvailable"));
        const directions = document.createElement("a");
        directions.href = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
        directions.target = "_blank";
        directions.rel = "noopener";
        directions.textContent = text("directions");
        container.appendChild(directions);
        return container;
    }

    function createMarker(place) {
        const marker = new google.maps.Marker({
            position: { lat: place.latitude, lng: place.longitude },
            title: placeTitle(place),
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: PLACE_CATEGORIES[place.category].color,
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2,
            },
        });
        marker.addListener("click", () => {
            infoWindow.setContent(describePlace(place));
            infoWindow.open({ map, anchor: marker });
        });
        return marker;
    }

    function hideMarkers(markers) {
        if (clusterer) clusterer.removeMarkers(markers);
        markers.forEach(marker => marker.setMap(null));
    }

    function removeAllMarkers() {
        hideMarkers([...markersByPlaceId.values()]);
        markersByPlaceId.clear();
    }

    function showMarkers() {
        const visible = visibleCategories();
        const shownPlaces = places.filter(place => visible.includes(place.category));
        const shownIds = new Set(shownPlaces.map(place => place.id));
        const outdatedIds = [...markersByPlaceId.keys()].filter(id => !shownIds.has(id));
        hideMarkers(outdatedIds.map(id => markersByPlaceId.get(id)));
        outdatedIds.forEach(id => markersByPlaceId.delete(id));
        const newPlaces = shownPlaces.filter(place => !markersByPlaceId.has(place.id));
        const newMarkers = newPlaces.map(createMarker);
        newPlaces.forEach((place, index) => markersByPlaceId.set(place.id, newMarkers[index]));
        if (window.markerClusterer) {
            clusterer = clusterer || new markerClusterer.MarkerClusterer({ map });
            clusterer.addMarkers(newMarkers);
        } else {
            newMarkers.forEach(marker => marker.setMap(map));
        }
        document.getElementById("places-count").textContent = `${shownPlaces.length} ${text("placesShown")}`;
    }

    async function loadVisiblePlaces() {
        const bounds = map.getBounds();
        if (!bounds) return;
        if (pendingRequest) pendingRequest.abort();
        const request = new AbortController();
        pendingRequest = request;
        const { north, south, east, west } = bounds.toJSON();
        const parameters = new URLSearchParams({ north, south, east, west });
        const disability = document.getElementById("filter").selectedOptions[0].dataset.disability;
        if (disability) parameters.set("disability", disability);
        try {
            const response = await fetch(`/api/accessible_locations?${parameters}`, { signal: request.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const { locations } = await response.json();
            places = locations.filter(location => location.category in PLACE_CATEGORIES);
            showMarkers();
        } catch (error) {
            if (error.name !== "AbortError") announce(text("loadFailed"));
        }
    }

    function buildCategoryControls() {
        const list = document.getElementById("category-list");
        Object.entries(PLACE_CATEGORIES).forEach(([category, entry]) => {
            const row = document.createElement("label");
            const checkbox = document.createElement("input");
            const swatch = document.createElement("span");
            const name = document.createElement("span");
            checkbox.type = "checkbox";
            checkbox.checked = true;
            checkbox.dataset.category = category;
            checkbox.addEventListener("change", showMarkers);
            swatch.className = "category-color";
            swatch.style.backgroundColor = entry.color;
            swatch.setAttribute("aria-hidden", "true");
            name.className = "category-name";
            row.append(checkbox, swatch, name);
            list.appendChild(row);
            categoryBoxes[category] = checkbox;
        });
    }

    function buildCitySelector() {
        const selector = document.getElementById("city");
        Object.keys(MAP_CITIES).forEach(city => selector.add(new Option(city, city)));
        selector.addEventListener("change", () => {
            if (!selector.value) return;
            map.setCenter(MAP_CITIES[selector.value].center);
            map.setZoom(13);
        });
    }

    function applyLanguage() {
        const language = getLanguage();
        document.documentElement.lang = language;
        document.body.dir = language === "ar" ? "rtl" : "ltr";
        document.title = text("title");
        document.querySelectorAll("[data-text]").forEach(element => {
            element.textContent = text(element.dataset.text);
        });
        document.getElementById("map").setAttribute("aria-label", text("mapLabel"));
        document.querySelectorAll(".lang-btn").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.lang === language));
        });
        Array.from(document.getElementById("city").options).filter(option => option.value).forEach(option => {
            option.textContent = language === "ar" ? MAP_CITIES[option.value].ar : option.value;
        });
        Object.entries(categoryBoxes).forEach(([category, checkbox]) => {
            checkbox.parentElement.querySelector(".category-name").textContent = label(PLACE_CATEGORIES[category]);
        });
        if (infoWindow) {
            infoWindow.close();
            removeAllMarkers();
            showMarkers();
        }
    }

    function start(startedMap) {
        map = startedMap;
        infoWindow = new google.maps.InfoWindow();
        map.addListener("idle", loadVisiblePlaces);
        document.getElementById("filter").addEventListener("change", loadVisiblePlaces);
    }

    buildCategoryControls();
    buildCitySelector();
    applyLanguage();
    return { start, announce, applyLanguage, text };
}
