# 北大吃什麼？NTPU FOODIE MAP

專為**國立臺北大學三峽校區**學生設計的互動式美食探索地圖。零付費、免後端、免 API Key，可直接部署至 **GitHub Pages**。

## 專案特色
- **視覺風格**：奶油白背景、暖橘色與柔和棕色、圓角卡片與手繪風品牌識別。
- **互動地圖**：採用 Leaflet.js + OpenStreetMap，以北大三峽校區（`24.9438, 121.3679`）為中心。
- **多條件篩選**：名稱／地址搜尋、料理分類、最低評分、價格區間、直線距離範圍。
- **誠實資料原則**：不捏造餐廳、不捏造 Google 評分、不捏造評論數與消費者評論、不將直線距離偽裝為騎車時間。
- **離線核對流程**：搭配 `restaurant_rating_check.csv` 與 Google Colab Notebook，人工核對真實評分後即可重新打包網站。

## 檔案清單
- `index.html`：主網站結構
- `style.css`：RWD 視覺樣式表
- `script.js`：地圖、篩選、排行榜、推薦與統計邏輯
- `restaurants.json`：餐廳資料庫（與程式碼分離維護）
- `restaurant_rating_check.csv`：Google 評分與評論核對表（Excel 可直接開啟）
- `NTPU_Foodie_Map_Complete.ipynb`：從零可執行的 12 步驟 Google Colab Notebook
- `ntpu_foodie_map_site.zip`：可直接解壓上傳 GitHub Pages 的網站壓縮包

## GitHub Pages 部署步驟
1. 登入 GitHub，建立一個新的公開 Repository（例如 `ntpu-foodie-map`）。
2. 將 `index.html`、`style.css`、`script.js`、`restaurants.json`、`README.md` 上傳至 Repository 根目錄。
3. 前往 **Settings** → **Pages**。
4. 在 **Build and deployment / Source** 選擇 `Deploy from a branch`，Branch 選 `main`、資料夾選 `/ (root)`，點擊 **Save**。
5. 等待約 1–2 分鐘，即可透過 `https://<你的帳號>.github.io/ntpu-foodie-map/` 瀏覽網站。

## 使用 Google Colab 更新資料
1. 開啟 Google Colab，上傳 `NTPU_Foodie_Map_Complete.ipynb`。
2. 依序執行 Step 1–6，透過 Overpass API 取得北大周邊 OpenStreetMap 最新餐廳資料，並下載 `restaurant_rating_check.csv`。
3. 人工於 Google Maps 查核評分、評論數與真實評論摘要後，上傳至 Step 7。
4. 繼續執行 Step 8–12，即可自動產出更新後的網站並下載 `ntpu_foodie_map_site.zip`。
