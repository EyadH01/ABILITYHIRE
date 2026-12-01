const ACCESSIBLE_PLACE_CATEGORIES = {
    restaurants: { en: "Restaurants", ar: "مطاعم", color: "#e11d48" },
    hotels: { en: "Hotels", ar: "فنادق", color: "#7c3aed" },
    shops: { en: "Shops", ar: "محلات", color: "#ea580c" },
    clinics: { en: "Clinics", ar: "عيادات", color: "#0284c7" },
    rehabilitation_centers: { en: "Rehabilitation centers", ar: "مراكز تأهيل", color: "#16a34a" },
    street_features: { en: "Ramps, elevators, toilets", ar: "منحدرات ومصاعد ودورات مياه", color: "#475569" },
};

const ACCESSIBLE_FEATURE_LABELS = {
    wheelchair_entrance: { en: "Wheelchair entrance", ar: "مدخل للكراسي المتحركة" },
    wheelchair_restroom: { en: "Accessible restroom", ar: "دورة مياه مهيأة" },
    wheelchair_seating: { en: "Wheelchair seating", ar: "جلوس للكراسي المتحركة" },
    wheelchair_parking: { en: "Accessible parking", ar: "موقف مهيأ" },
    wheelchair_limited: { en: "Partly wheelchair accessible", ar: "مهيأ جزئياً للكراسي المتحركة" },
    rehabilitation_services: { en: "Rehabilitation services", ar: "خدمات تأهيل" },
    elevator: { en: "Elevator", ar: "مصعد" },
    ramp: { en: "Wheelchair ramp", ar: "منحدر للكراسي" },
    accessible_toilet: { en: "Accessible toilet", ar: "دورة مياه مهيأة" },
    lowered_kerb: { en: "Lowered kerb", ar: "رصيف منخفض" },
    accessible_parking: { en: "Accessible parking space", ar: "موقف مخصص لذوي الهمم" },
};

function addAccessiblePlacesLayer(map, getLanguage) {
    const markersByCategory = {};
    const lastLoadedCenter = {};
    const labelTexts = [];
    const infoWindow = new google.maps.InfoWindow();
    const panel = document.createElement("div");
    panel.className = "accessible-places-panel";
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Accessible places");
    panel.style.cssText = "background:#fff;padding:8px 12px;margin:10px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.3);font-size:14px";

    function label(entry) {
        return entry[getLanguage()] || entry.en;
    }

    function describe(place) {
        const features = place.features.map(f => label(ACCESSIBLE_FEATURE_LABELS[f] || { en: f })).join(" · ");
        const container = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = place.name || label(ACCESSIBLE_FEATURE_LABELS[place.features[0]] || { en: "" });
        container.append(title, document.createElement("br"), features);
        if (place.address) container.append(document.createElement("br"), place.address);
        if (place.phone_number) container.append(document.createElement("br"), place.phone_number);
        return container;
    }

    function clear(category) {
        (markersByCategory[category] || []).forEach(marker => marker.setMap(null));
        markersByCategory[category] = [];
    }

    function movedFarEnough(category, center) {
        const last = lastLoadedCenter[category];
        if (!last) return true;
        const metersPerDegree = 111000;
        const dLat = (center.lat() - last.lat) * metersPerDegree;
        const dLng = (center.lng() - last.lng) * metersPerDegree * Math.cos(center.lat() * Math.PI / 180);
        return Math.hypot(dLat, dLng) > 1000;
    }

    async function load(category, force = false) {
        const center = map.getCenter();
        if (!force && !movedFarEnough(category, center)) return;
        lastLoadedCenter[category] = { lat: center.lat(), lng: center.lng() };
        const params = new URLSearchParams({ category, lat: center.lat(), lng: center.lng(), radius: 2000, lang: getLanguage() });
        const response = await fetch(`/api/accessible_places?${params}`);
        if (!response.ok) return;
        const { places } = await response.json();
        clear(category);
        markersByCategory[category] = places
            .filter(place => place.features.length > 0)
            .map(place => {
                const marker = new google.maps.Marker({
                    map,
                    position: { lat: place.latitude, lng: place.longitude },
                    title: place.name || "",
                    icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: ACCESSIBLE_PLACE_CATEGORIES[category].color, fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2 },
                });
                marker.addListener("click", () => {
                    infoWindow.setContent(describe(place));
                    infoWindow.open({ map, anchor: marker });
                });
                return marker;
            });
    }

    Object.entries(ACCESSIBLE_PLACE_CATEGORIES).forEach(([category, entry]) => {
        const row = document.createElement("label");
        row.style.cssText = `display:block;cursor:pointer;color:${entry.color}`;
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.dataset.category = category;
        checkbox.addEventListener("change", () => (checkbox.checked ? load(category, true) : clear(category)));
        const labelText = document.createElement("span");
        labelTexts.push({ labelText, entry });
        row.append(checkbox, " ", labelText);
        panel.appendChild(row);
    });

    function updateLabels() {
        labelTexts.forEach(({ labelText, entry }) => {
            labelText.textContent = label(entry);
        });
    }

    updateLabels();
    new MutationObserver(updateLabels).observe(document.body, { attributes: true, attributeFilter: ["dir"] });

    map.addListener("idle", () => {
        panel.querySelectorAll("input:checked").forEach(checkbox => load(checkbox.dataset.category));
    });
    map.controls[google.maps.ControlPosition.LEFT_BOTTOM].push(panel);
}
