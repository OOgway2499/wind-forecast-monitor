"""
Helper script to fetch and cache Elexon data for notebook use.
Run this once to download the data locally.
"""
import requests
import json
from datetime import date, timedelta
import time
import os

BASE = "https://data.elexon.co.uk/bmrs/api/v1"

def fetch_fuelhh(date_from: str, date_to: str):
    url = f"{BASE}/datasets/FUELHH/stream"
    params = {"settlementDateFrom": date_from, "settlementDateTo": date_to}
    r = requests.get(url, params=params, timeout=60)
    r.raise_for_status()
    return r.json()

def fetch_windfor(date_from: str, date_to: str):
    url = f"{BASE}/datasets/WINDFOR/stream"
    params = {"settlementDateFrom": date_from, "settlementDateTo": date_to}
    r = requests.get(url, params=params, timeout=60)
    r.raise_for_status()
    return r.json()

if __name__ == "__main__":
    os.makedirs("data", exist_ok=True)

    # Fetch in monthly chunks Jan–Mar 2025
    chunks = [
        ("2025-01-01", "2025-01-31"),
        ("2025-02-01", "2025-02-28"),
        ("2025-03-01", "2025-03-17"),
    ]

    all_actuals = []
    all_forecasts = []

    for start, end in chunks:
        print(f"Fetching actuals {start} → {end}")
        raw = fetch_fuelhh(start, end)
        wind = [r for r in raw if r.get("fuelType") == "WIND"]
        all_actuals.extend(wind)
        time.sleep(1)

        print(f"Fetching forecasts {start} → {end}")
        raw = fetch_windfor(start, end)
        all_forecasts.extend(raw)
        time.sleep(1)

    with open("data/actuals.json", "w") as f:
        json.dump(all_actuals, f)
    with open("data/forecasts.json", "w") as f:
        json.dump(all_forecasts, f)

    print(f"Done. {len(all_actuals)} actual records, {len(all_forecasts)} forecast records.")
