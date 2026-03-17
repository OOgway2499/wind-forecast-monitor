# WindWatch 🌬️🔋

WindWatch is a full-stack Next.js web application built to monitor and analyze wind power generation across the UK in real-time. It compares **actual live wind generation data** against **historical grid forecasts** to visualize how accurate the grid's predictions are.

The dashboard connects directly to the [Elexon BMRS API](https://bmrs.elexon.co.uk/), processing high-fidelity Settlement Period data inside a sleek, dark-mode analytics terminal.

---

## 🚀 Features

- **Real-time Grid Data:** Fetches live ACTUAL generation (`FUELHH`) and predicted generation (`WINDFOR`).
- **Dynamic Forecast Horizon:** Use the slider to view predictions made anywhere from 0 to 48 hours in advance.
- **Statistical Error Analysis:** Automatically calculates MAE, RMSE, Median Error, and P99 Error.
- **Responsive Dashboard:** Built with a clean, Vercel-inspired monochrome styling that looks great on both desktop and mobile.

## 🛠️ Technology Stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router, React 19)
- **Styling:** CSS Modules / Vanilla CSS properties
- **Data Visualization:** [Recharts](https://recharts.org/)
- **Data Processing:** Specialized algorithms for temporal sorting and quantile extraction.

---

## 💻 Getting Started Locally

Running the app locally is incredibly simple. You don't need any environment variables or API keys (the Elexon API is fully public).

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```

### 3. Open in Browser
Navigate to [http://localhost:3000](http://localhost:3000) to view the dashboard.

---

## 📈 Data Sources
All data is publicly sourced from the UK Electricity System Operator via Elexon's BMRS (Balancing Mechanism Reporting Service).
- Actual wind metrics are pulled from `FUELHH`
- Forecasts arrive from `WINDFOR`
