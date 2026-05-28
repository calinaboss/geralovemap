const map = L.map("map", {
  preferCanvas: true,
  zoomAnimation: false,
  fadeAnimation: false,
  markerZoomAnimation: false
}).setView([45.44, 12.33], 5);

L.tileLayer(
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    maxZoom: 19
  }
).addTo(map);

const areaText = document.getElementById("area");
const freehandBtn = document.getElementById("freehandBtn");
const polygonBtn = document.getElementById("polygonBtn");
const clearBtn = document.getElementById("clearBtn");

let mode = "freehand";
let drawing = false;
let freehandPoints = [];
let freehandLayer = null;
let polygonPoints = [];
let polygonLayer = null;

function setActiveButton() {
  freehandBtn.classList.remove("active");
  polygonBtn.classList.remove("active");

  if (mode === "freehand") {
    freehandBtn.classList.add("active");
  }
  if (mode === "polygon") {
    polygonBtn.classList.add("active");
  }
}

function calculateArea(points) {
  if (points.length < 3) return;

  const coordinates = points.map(p => [p.lng, p.lat]);
  // Chiude l'anello del poligono richiesto da Turf
  coordinates.push(coordinates[0]);

  try {
    const polygon = turf.polygon([coordinates]);
    const area = turf.area(polygon) / 1000000; // Converte in km²

    areaText.innerText = area.toLocaleString("it-IT", {
      maximumFractionDigits: 2
    }) + " km²";
  } catch (error) {
    console.error("Errore nel calcolo dell'area (auto-intersezione?):", error);
  }
}

freehandBtn.onclick = () => {
  mode = "freehand";
  setActiveButton();
};

polygonBtn.onclick = () => {
  mode = "polygon";
  setActiveButton();
};

clearBtn.onclick = () => {
  if (freehandLayer) {
    map.removeLayer(freehandLayer);
    freehandLayer = null;
  }
  if (polygonLayer) {
    map.removeLayer(polygonLayer);
    polygonLayer = null;
  }

  freehandPoints = [];
  polygonPoints = [];
  areaText.innerText = "0 km²";
};

// Inizializza lo stato grafico dei pulsanti
setActiveButton();

// --- LOGICA MANO LIBERA ---
map.on("mousedown", e => {
  if (mode !== "freehand") return;

  drawing = true;
  freehandPoints = [e.latlng];
  map.dragging.disable(); // Disattiva il trascinamento mappa per disegnare fluidamente
});

map.on("mousemove", e => {
  if (!drawing || mode !== "freehand") return;

  freehandPoints.push(e.latlng);

  if (freehandLayer) {
    map.removeLayer(freehandLayer);
  }

  freehandLayer = L.polygon(
    freehandPoints,
    {
      color: "white",
      fillColor: "white",
      fillOpacity: 0.2,
      weight: 2
    }
  ).addTo(map);
});

map.on("mouseup", () => {
  if (mode !== "freehand" || !drawing) return;

  drawing = false;
  map.dragging.enable(); // Riattiva il movimento mappa
  calculateArea(freehandPoints);
});

// --- LOGICA POLIGONO (PUNTO PER PUNTO) ---
map.on("click", e => {
  if (mode !== "polygon") return;

  polygonPoints.push(e.latlng);

  if (polygonLayer) {
    map.removeLayer(polygonLayer);
  }

  polygonLayer = L.polygon(
    polygonPoints,
    {
      color: "white",
      fillColor: "white",
      fillOpacity: 0.2,
      weight: 2
    }
  ).addTo(map);

  calculateArea(polygonPoints);
});