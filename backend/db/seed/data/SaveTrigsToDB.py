# data got from https://trigpointing.uk/trigs

import csv
from Database import Database
import reverse_geocoder as rg
import time
import urllib.request
import urllib.error
import json
import os

def get_country(geo: dict) -> str:
    cc = geo["cc"]
    admin1 = geo["admin1"]

    if cc == "GB":
        if admin1 in ("England", "Scotland", "Wales"):
            return admin1
        if admin1 == "Northern Ireland":
            return "Ireland"
    elif cc == "IE":
        return "Ireland"
    elif cc == "IM":
        return "Isle of Man"
    elif cc in ("JE", "GG"):
        return "Channel Islands"
    elif cc == "FR":
        return "France"

    raise ValueError(f"Unknown country from geo: {geo}")

def save_progress(trigs: list[dict], checkpoint_path: str = "trigs_progress.json") -> None:
    with open(checkpoint_path, "w", encoding="utf-8") as f:
        json.dump(trigs, f, indent=2)
    print(f"Saved progress ({len(trigs)} trigs) to {checkpoint_path}")


def fill_missing_elevations(
    trigs: list[dict],
    batch_size: int = 100,
    checkpoint_path: str = "trigs_progress.json",
) -> None:
    missing = [t for t in trigs if t["elevation"] is None]
    if not missing:
        return

    print(f"Missing: {len(missing)}")

    try:
        for i in range(0, len(missing), batch_size):
            print(f"Starting attempt for {i}->{min(i + batch_size - 1, len(missing) - 1)}/{len(missing)}")
            batch = missing[i : i + batch_size]
            lats = ",".join(str(t["latitude"]) for t in batch)
            lons = ",".join(str(t["longitude"]) for t in batch)
            url = f"https://api.open-meteo.com/v1/elevation?latitude={lats}&longitude={lons}"

            for attempt in range(6):
                try:
                    req = urllib.request.Request(url, headers={"User-Agent": "fell-counter-seed/1.0"})
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        data = json.loads(resp.read().decode("utf-8"))
                    for trig, elev in zip(batch, data.get("elevation", [])):
                        if elev is not None:
                            trig["elevation"] = round(float(elev), 1)
                            trig["approximate_elevation"] = 1
                    break
                except urllib.error.HTTPError as e:
                    if e.code == 429:
                        wait = 10 * (attempt + 1)
                        print(f"Rate limited (429). Waiting {wait}s...")
                        time.sleep(wait)
                    else:
                        raise
            else:
                # Runs only if all 6 attempts hit 429 without breaking
                raise RuntimeError(f"Failed after 6 attempts on batch starting at index {i}")

            time.sleep(1.5)  # Stay well below per-minute request limits

    except Exception as e:
        print(f"Error encountered ({type(e).__name__}: {e}). Saving progress...")
        save_progress(trigs, checkpoint_path)
        raise

    save_progress(trigs, checkpoint_path)

def main():
    checkpoint_path = "trigs_progress.json"

    if os.path.exists(checkpoint_path):
        print(f"Resuming from {checkpoint_path}...")
        with open(checkpoint_path, "r", encoding="utf-8") as f:
            trigs = json.load(f)
    else:
        with open('trigpoints_20261206_162402.csv', newline='\n') as csvfile:
            reader = csv.DictReader(csvfile)
            trigs = []
            for row in reader:
                latitude = float(row["wgs_lat"])
                longitude = float(row["wgs_long"])

                if latitude != 0.0 and longitude != 0.0:
                    try:
                        elevation = round(float(row["osgb_height"]), 1)
                    except Exception:
                        try:
                            elevation = round(float(row["wgs_height"]), 1)
                        except Exception:
                            elevation = None

                    trigs.append({
                        "trigpointing_id": row["id"],
                        "name": row["name"],
                        "waypoint": row["waypoint"],
                        "latitude": latitude,
                        "longitude": longitude,
                        "elevation": elevation,
                        "condition": row["condition"],
                        "category_code": row["category_code"],
                        "county": row["county"],
                        "town": row["town"],
                        "approximate_elevation": 0
                    })

        geos = rg.search([(trig["latitude"], trig["longitude"]) for trig in trigs])

        for geo, trig in zip(geos, trigs):
            trig["country"] = get_country(geo)

    fill_missing_elevations(trigs)

    with Database() as db:
        fellID = db.GetLastFellID()

        for trig in trigs:
            if db.FellAlreadyInDB(trig["name"], trig["elevation"], trig["latitude"], trig["longitude"]):
                continue

            # Fell close by a trig point - note this, and add a trig, but don't add the trig as a fell
            close_to, fell = db.IsAnotherFellCloseTo(trig["latitude"], trig["longitude"], 200)
            if close_to:
                db.UpdateTrigAttachedToFell(fell[0], 1)
                db.AddTrigToDB(fell[0], trig["trigpointing_id"], trig["waypoint"], trig["category_code"], trig["condition"], trig["county"], trig["town"], trig["approximate_elevation"])
                print(f"Updating trig attached for fell: {fell[0]}")
                continue

            fellID += 1
            db.AddFellToDB(fellID, trig["name"], trig["elevation"], trig["latitude"], trig["longitude"], trig["country"], 1, 1)
            db.AddTrigToDB(fellID, trig["trigpointing_id"], trig["waypoint"], trig["category_code"], trig["condition"], trig["county"], trig["town"], trig["approximate_elevation"])
            print(f'Added {trig["name"]} to database')

if __name__ == "__main__":
    main()