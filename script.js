
const NTPU_CENTER = [24.9438, 121.3679];

const state = {
  restaurants: [],
  filtered: [],
  selectedId: null,
  search: "",
  category: "全部",
  minRating: 0,
  price: "all",
  maxDistance: 99,
  recTab: "today"
};

let map;
let markersLayer;
const markerMap = new Map();

const CATEGORY_COLORS = {
  "中式料理": "#E67E22",
  "日式料理": "#E74C3C",
  "異國料理": "#F1C40F",
  "飲料甜點": "#3498DB",
  "火鍋": "#D35400"
};

function createMarkerIcon(category, isActive = false) {
  const color = CATEGORY_COLORS[category] || "#F29527";
  const size = isActive ? 38 : 30;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size + 8}" viewBox="0 0 36 44">
      <path d="M18 2C9.2 2 2 9.2 2 18c0 11 16 24 16 24s16-13 16-24C34 9.2 26.8 2 18 2z"
            fill="${color}" stroke="#5A3E2B" stroke-width="${isActive ? 3 : 2.2}"/>
      <circle cx="18" cy="18" r="9" fill="#FFFDF8" stroke="#5A3E2B" stroke-width="1.8"/>
      <text x="18" y="22" text-anchor="middle" font-size="11" font-weight="bold" fill="#5A3E2B">
        ${category.slice(0, 1)}
      </text>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "custom-pin",
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6]
  });
}

function initMap() {
  map = L.map("map", { zoomControl: true }).setView(NTPU_CENTER, 15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  // NTPU Campus Center Marker
  L.circleMarker(NTPU_CENTER, {
    radius: 8,
    color: "#245B7A",
    fillColor: "#5AA9E6",
    fillOpacity: 0.9,
    weight: 2.5
  }).addTo(map).bindPopup("<strong>國立臺北大學 三峽校區</strong><br>距離計算中心點");

  markersLayer = L.layerGroup().addTo(map);
}

async function loadData() {
  try {
    const res = await fetch("restaurants.json");
    if (!res.ok) throw new Error("無法載入 restaurants.json");
    state.restaurants = await res.json();
    applyFilters();
    renderStats();
    renderRanking();
    renderRecommendations();
    if (state.filtered.length > 0) {
      selectRestaurant(state.filtered[0].id, false);
    }
  } catch (err) {
    document.getElementById("mapBubble").textContent = "資料載入失敗，請確認 restaurants.json 是否位於同資料夾。";
    console.error(err);
  }
}

function applyFilters() {
  const q = state.search.trim().toLowerCase();
  state.filtered = state.restaurants.filter(r => {
    const matchText = !q || r.name.toLowerCase().includes(q) || r.address.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
    const matchCat = state.category === "全部" || r.category === state.category;
    const matchPrice = state.price === "all" || r.price_range === state.price;
    const matchDist = Number(r.distance_km) <= state.maxDistance;
    const matchRating = state.minRating === 0 || (r.google_rating !== null && Number(r.google_rating) >= state.minRating);
    return matchText && matchCat && matchPrice && matchDist && matchRating;
  });

  renderMarkers();
  updateMapBubble();
}

function updateMapBubble() {
  const bubble = document.getElementById("mapBubble");
  if (state.filtered.length === 0) {
    bubble.textContent = "目前條件沒有符合的餐廳，試試清除篩選條件。";
    return;
  }
  const nearest = [...state.filtered].sort((a, b) => a.distance_km - b.distance_km)[0];
  bubble.textContent = `發現 ${state.filtered.length} 家餐廳｜最近直線距離：${nearest.name} (${nearest.distance_km} km)`;
}

function renderMarkers() {
  markersLayer.clearLayers();
  markerMap.clear();
  state.filtered.forEach(r => {
    const marker = L.marker([r.lat, r.lon], {
      icon: createMarkerIcon(r.category, r.id === state.selectedId)
    });
    marker.on("click", () => selectRestaurant(r.id, true));
    marker.bindTooltip(`${r.name} (${r.distance_km} km)`, { direction: "top" });
    marker.addTo(markersLayer);
    markerMap.set(r.id, marker);
  });
}

function selectRestaurant(id, fly = true) {
  const r = state.restaurants.find(item => item.id === id);
  if (!r) return;
  state.selectedId = id;
  renderMarkers();
  if (fly && map) {
    map.setView([r.lat, r.lon], Math.max(map.getZoom(), 16), { animate: true });
  }

  const ratingText = r.google_rating !== null
    ? `${r.google_rating.toFixed(1)} / 5.0（${r.review_count ?? 0} 則評論）`
    : "尚未核對";
  const verifiedText = r.verified_date ? r.verified_date : "尚未核對";

  const panel = document.getElementById("detailPanel");
  panel.innerHTML = `
    <div class="detail-banner">
      <strong>${r.category}</strong>
      <span>目前未附實拍照片（遵循不捏造假照片原則）</span>
    </div>
    <h3 class="detail-title">${r.name}</h3>
    <div class="detail-rating-row">
      <span class="rating-badge">${r.google_rating !== null ? "★ " + r.google_rating.toFixed(1) : "尚未核對"}</span>
      <span>${ratingText}</span>
    </div>
    <div class="tag-row">
      <span class="info-tag">${r.category}</span>
      <span class="info-tag">${r.price_range}</span>
      <span class="info-tag">直線 ${r.distance_km} km</span>
    </div>
    <div class="detail-meta">
      <div><strong>地址：</strong>${r.address}</div>
      <div><strong>評分來源：</strong>${r.rating_source}</div>
      <div><strong>核對日期：</strong>${verifiedText}</div>
    </div>
    <div class="summary-box summary-pos">
      <h4>大家喜歡的地方</h4>
      <p>${r.positive_summary}</p>
    </div>
    <div class="summary-box summary-neg">
      <h4>需要注意的地方</h4>
      <p>${r.negative_summary}</p>
    </div>
    <div class="summary-box summary-ai">
      <h4>AI 推薦理由</h4>
      <p>${r.ai_recommendation}</p>
    </div>
    <div class="detail-actions">
      <a class="btn-nav-maps" href="${r.google_maps_url}" target="_blank" rel="noopener noreferrer">
        前往 Google Maps 導航
      </a>
    </div>
  `;
}

function renderStats() {
  const total = state.restaurants.length;
  const verifiedList = state.restaurants.filter(r => r.google_rating !== null && !isNaN(Number(r.google_rating)));
  const verifiedCount = verifiedList.length;
  const above35 = verifiedList.filter(r => Number(r.google_rating) >= 3.5).length;
  const avg = verifiedCount > 0
    ? (verifiedList.reduce((acc, r) => acc + Number(r.google_rating), 0) / verifiedCount).toFixed(2)
    : "尚未核對";

  document.getElementById("statTotal").textContent = total;
  document.getElementById("statVerified").textContent = verifiedCount;
  document.getElementById("statAbove35").textContent = above35;
  document.getElementById("statAvg").textContent = avg;
}

function renderRanking() {
  const tbody = document.getElementById("rankingBody");
  const sorted = [...state.restaurants].sort((a, b) => {
    const ar = a.google_rating !== null ? Number(a.google_rating) : -1;
    const br = b.google_rating !== null ? Number(b.google_rating) : -1;
    if (br !== ar) return br - ar;
    return a.distance_km - b.distance_km;
  });

  tbody.innerHTML = sorted.map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${r.name}</strong></td>
      <td>${r.category}</td>
      <td>${r.price_range}</td>
      <td>${r.distance_km} km</td>
      <td>${r.google_rating !== null ? r.google_rating.toFixed(1) : "尚未核對"}</td>
      <td>${r.rating_source}</td>
      <td><button class="btn-small" onclick="jumpToMap('${r.id}')">在地圖查看</button></td>
    </tr>
  `).join("");
}

window.jumpToMap = function(id) {
  switchView("map");
  selectRestaurant(id, true);
};

function renderRecommendations() {
  const grid = document.getElementById("recGrid");
  let list = [...state.restaurants];
  let chipLabel = "距離優先";

  if (state.recTab === "today") {
    list.sort((a, b) => a.distance_km - b.distance_km);
    chipLabel = "離校超近";
  } else if (state.recTab === "rating") {
    list.sort((a, b) => (b.google_rating ?? -1) - (a.google_rating ?? -1) || a.distance_km - b.distance_km);
    chipLabel = "評分排序";
  } else if (state.recTab === "budget") {
    list = list.filter(r => r.price_range === "$").sort((a, b) => a.distance_km - b.distance_km);
    chipLabel = "平價 $";
  } else if (state.recTab === "lunch") {
    list = list.filter(r => (r.meal_tags || []).includes("午餐")).sort((a, b) => a.distance_km - b.distance_km);
    chipLabel = "午餐推薦";
  } else if (state.recTab === "dinner") {
    list = list.filter(r => (r.meal_tags || []).includes("晚餐")).sort((a, b) => a.distance_km - b.distance_km);
    chipLabel = "晚餐推薦";
  }

  grid.innerHTML = list.slice(0, 4).map(r => `
    <div class="rec-item" onclick="jumpToMap('${r.id}')">
      <h4>${r.name}</h4>
      <p>${r.category} ｜ ${r.price_range} ｜ 直線 ${r.distance_km} km</p>
      <span class="rec-chip">${r.google_rating !== null ? "★ " + r.google_rating.toFixed(1) : chipLabel}</span>
    </div>
  `).join("");
}

function switchView(view) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  const mapEl = document.getElementById("view-map");
  const rankEl = document.getElementById("view-ranking");
  const aboutEl = document.getElementById("view-about");

  mapEl.classList.toggle("hidden", view !== "map" && view !== "recommend");
  rankEl.classList.toggle("hidden", view !== "ranking");
  aboutEl.classList.toggle("hidden", view !== "about");

  if (view === "recommend") {
    document.getElementById("recommendSection").scrollIntoView({ behavior: "smooth" });
  }
  if (view === "map" && map) {
    setTimeout(() => map.invalidateSize(), 150);
  }
}

function bindEvents() {
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.getElementById("searchInput").addEventListener("input", e => {
    state.search = e.target.value;
    applyFilters();
  });

  document.querySelectorAll("#categoryList .cat-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#categoryList .cat-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.category = btn.dataset.cat;
      applyFilters();
    });
  });

  document.querySelectorAll("#ratingFilter .pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#ratingFilter .pill-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.minRating = Number(btn.dataset.rating);
      applyFilters();
    });
  });

  document.querySelectorAll("#priceFilter .pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#priceFilter .pill-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.price = btn.dataset.price;
      applyFilters();
    });
  });

  document.getElementById("distanceSelect").addEventListener("change", e => {
    state.maxDistance = Number(e.target.value);
    applyFilters();
  });

  document.getElementById("clearFiltersBtn").addEventListener("click", () => {
    state.search = "";
    state.category = "全部";
    state.minRating = 0;
    state.price = "all";
    state.maxDistance = 99;
    document.getElementById("searchInput").value = "";
    document.getElementById("distanceSelect").value = "99";
    document.querySelectorAll("#categoryList .cat-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    document.querySelectorAll("#ratingFilter .pill-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    document.querySelectorAll("#priceFilter .pill-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    applyFilters();
  });

  document.querySelectorAll("#recTabs .rec-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#recTabs .rec-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.recTab = btn.dataset.tab;
      renderRecommendations();
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initMap();
  bindEvents();
  loadData();
});
