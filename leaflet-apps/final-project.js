const map = L.map("map").setView([39.5, -82.5], 7);

const topo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri'
});

map.addLayer(topo);

const siteLayer = L.featureGroup().addTo(map);

const addedSiteMarkers = new Map();

function makeSiteId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

document.addEventListener("submit", function (event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "addSiteForm") return;

  event.preventDefault();

  const formData = new FormData(form);
  const latText = String(formData.get("lat") || "").trim();
  const lngText = String(formData.get("lng") || "").trim();
  const countText = String(formData.get("species_count") || "").trim();

  const site = {
    site_name: String(formData.get("site_name") || "").trim(),
    lat: Number(latText),
    lng: Number(lngText),
    species_name: String(formData.get("species_name") || "").trim(),
    species_count: Number(countText),
    species_cpue: Number(formData.get("species_cpue")) || 0,
    QHEI: Number(formData.get("QHEI")) || 0,
    Lwd_cpue: Number(formData.get("Lwd_cpue")) || 0,
    Cwd_cpue: Number(formData.get("Cwd_cpue")) || 0,
    conductivity: Number(formData.get("conductivity")) || 0,
    temperature: Number(formData.get("temperature")) || 0,
    dissolved_o2: Number(formData.get("dissolved_o2")) || 0,
    pH: Number(formData.get("pH")) || 0
  };

  if (
    !site.site_name ||
    latText === "" || !Number.isFinite(site.lat) || site.lat < -90 || site.lat > 90 ||
    lngText === "" || !Number.isFinite(site.lng) || site.lng < -180 || site.lng > 180 ||
    countText === "" || !Number.isFinite(site.species_count) || site.species_count < 0
  ) {
    alert("Enter a site name, valid coordinates, and a valid species count.");
    return;
  }

site.id = makeSiteId();

const savedSites = JSON.parse(localStorage.getItem("addedSites") || "[]");
savedSites.push(site);
localStorage.setItem("addedSites", JSON.stringify(savedSites));

addSiteToMap(site, true);
map.setView([site.lat, site.lng], 7);
map.closePopup();

});


document.getElementById("openAddForm").addEventListener("click", function () {
  const formPanel = document.getElementById("ui-panel");
  formPanel.style.display = "block";

  L.popup({ maxWidth: 320 })
    .setLatLng(map.getCenter())
    .setContent(formPanel)
    .openOn(map);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function createPopup(site, removable = false) {
  const details = Object.entries(site)
    .filter(([key, value]) => key !== "id" && value !== null && value !== "")
    .map(([key, value]) =>
      `<strong>${escapeHtml(key.replaceAll("_", " "))}:</strong> ${escapeHtml(value)}`
    )
    .join("<br>");

  const removeButton = removable
    ? `<br><button type="button" class="remove-site-btn"
         data-site-id="${escapeHtml(site.id)}">Remove point</button>`
    : "";

  return details + removeButton;
}

function addSiteToMap(site, removable = false) {
  const lat = Number(site.lat);
  const lng = Number(site.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    console.error("Invalid coordinates:", site);
    return;
  }

  if (removable && !site.id) {
    site.id = makeSiteId();
  }

  const marker = L.circleMarker([lat, lng], {
    radius: 8,
    color: "#163a5f",
    fillColor: "#3388ff",
    fillOpacity: 0.8
  }).addTo(siteLayer);

  marker.bindPopup(createPopup(site, removable));

  if (removable) {
    addedSiteMarkers.set(site.id, marker);
  }

  return marker;
}

document.addEventListener("click", function (event) {
  const button = event.target.closest(".remove-site-btn");
  if (!button) return;

  const siteId = button.dataset.siteId;
  const marker = addedSiteMarkers.get(siteId);

  if (marker) {
    siteLayer.removeLayer(marker);
    addedSiteMarkers.delete(siteId);
  }

  const savedSites = JSON.parse(localStorage.getItem("addedSites") || "[]");
  localStorage.setItem(
    "addedSites",
    JSON.stringify(savedSites.filter(site => site.id !== siteId))
  );

  map.closePopup();
});

function loadSavedSites() {
  try {
    const savedSites = JSON.parse(localStorage.getItem("addedSites") || "[]");

    if (Array.isArray(savedSites)) {
      const sitesWithIds = savedSites.map(site => ({
        ...site,
        id: site.id || makeSiteId()
      }));

      localStorage.setItem("addedSites", JSON.stringify(sitesWithIds));
      sitesWithIds.forEach(site => addSiteToMap(site, true));
    }
  } catch (error) {
    console.error("Could not load saved sites:", error);
  }
}

loadSavedSites();
loadData();
