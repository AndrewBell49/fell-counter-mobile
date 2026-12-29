# data got from https://download.geofabrik.de
# download the .osm.pbf file

import json
import math
import re
import time
from collections import defaultdict
import osmium
from Database import Database

RADIUS_EARTH = 6378000
CELL_SIZE_DEG = 0.001  # ~111m latitude grid cell for fast proximity lookup


def clean_elevation(ele, cleaned_log: list):
    if ele is None:
        return None
    try:
        ele_first = ele.split(";")[0].strip()

        # Handle commas: thousands separator (e.g. "1,234") vs European decimal (e.g. "123,4")
        if "," in ele_first and "." not in ele_first:
            if re.search(r",\d{3}(?!\d)", ele_first):
                ele_norm = ele_first.replace(",", "")
            else:
                ele_norm = ele_first.replace(",", ".")
        else:
            ele_norm = ele_first.replace(",", "")

        cleaned = re.sub(r"[^\d.]", "", ele_norm)
        if cleaned:
            float_cleaned = float(cleaned)

            # convert from ft to meters for specific case
            if "ft" in ele_first.lower():
                float_cleaned *= 0.3048

            if cleaned != ele:
                cleaned_log.append({"original": ele, "cleaned": float_cleaned})
            if 0 < float_cleaned <= 8850:
                return float_cleaned

        cleaned_log.append({"original": ele, "cleaned": None})
        return None
    except ValueError as e:
        cleaned_log.append({"original": ele, "cleaned": f"Error: {e}"})
        return None


def grid_key(lat: float, lon: float):
    return (int(math.floor(lat / CELL_SIZE_DEG)), int(math.floor(lon / CELL_SIZE_DEG)))


def is_close_in_grid(grid: dict, lat: float, lon: float, distance: float = 20.0) -> bool:
    """Checks the 3x3 neighboring grid cells for any fell within `distance` meters."""
    d_lat = (distance / RADIUS_EARTH) * (180 / math.pi)
    cos_lat = max(math.cos(math.radians(lat)), 1e-6)
    d_lon = d_lat / cos_lat

    gx, gy = grid_key(lat, lon)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for existing_lat, existing_lon in grid.get((gx + dx, gy + dy), ()):
                if abs(existing_lat - lat) <= d_lat and abs(existing_lon - lon) <= d_lon:
                    return True
    return False


class PeakHandler(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.peaks = []
        self.nodes_processed = 0
        self.cleaned_log = []

    def node(self, n):
        self.nodes_processed += 1

        if self.nodes_processed % 100_000 == 0:
            print(
                f"Processed {self.nodes_processed:,} nodes, found {len(self.peaks):,} peaks so far...",
                end="\r",
            )

        if n.tags.get("natural") == "peak" and n.location.valid():
            self.peaks.append({
                "name": n.tags.get("name"),
                "ele": clean_elevation(n.tags.get("ele"), self.cleaned_log),
                "lat": float(n.location.lat),
                "lon": float(n.location.lon),
            })


file_mappings = [
    # {"file": "osm_data/albania.osm.pbf", "country": "Albania"},
    # {"file": "osm_data/andorra.osm.pbf", "country": "Andorra"},
    # {"file": "osm_data/austria.osm.pbf", "country": "Austria"},
    # {"file": "osm_data/azores.osm.pbf", "country": "Azores"},
    # {"file": "osm_data/belarus.osm.pbf", "country": "Belarus"},
    # {"file": "osm_data/belgium.osm.pbf", "country": "Belgium"},
    # {"file": "osm_data/bosnia-herzegovina.osm.pbf", "country": "Bosnia and Herzegovina"},
    # {"file": "osm_data/bulgaria.osm.pbf", "country": "Bulgaria"},
    # {"file": "osm_data/canada.osm.pbf", "country": "Canada"},
    # {"file": "osm_data/croatia.osm.pbf", "country": "Croatia"},
    # {"file": "osm_data/cyprus.osm.pbf", "country": "Cyprus"},
    # {"file": "osm_data/czech-republic.osm.pbf", "country": "Czechia"},
    # {"file": "osm_data/denmark.osm.pbf", "country": "Denmark"},
    # {"file": "osm_data/england.osm.pbf", "country": "England"},
    # {"file": "osm_data/estonia.osm.pbf", "country": "Estonia"},
    # {"file": "osm_data/faroe-islands.osm.pbf", "country": "Faroe Islands"},
    # {"file": "osm_data/finland.osm.pbf", "country": "Finland"},
    # {"file": "osm_data/france.osm.pbf", "country": "France"},
    # {"file": "osm_data/germany.osm.pbf", "country": "Germany"},
    # {"file": "osm_data/greece.osm.pbf", "country": "Greece"},
    # {"file": "osm_data/guernsey-jersey.osm.pbf", "country": "Channel Islands"},
    # {"file": "osm_data/hungary.osm.pbf", "country": "Hungary"},
    # {"file": "osm_data/iceland.osm.pbf", "country": "Iceland"},
    # {"file": "osm_data/ireland-and-northern-ireland.osm.pbf", "country": "Ireland"},
    # {"file": "osm_data/isle-of-man.osm.pbf", "country": "Isle of Man"},
    # {"file": "osm_data/italy.osm.pbf", "country": "Italy"},
    # {"file": "osm_data/kosovo.osm.pbf", "country": "Kosovo"},
    # {"file": "osm_data/latvia.osm.pbf", "country": "Latvia"},
    # {"file": "osm_data/liechtenstein.osm.pbf", "country": "Liechtenstein"},
    # {"file": "osm_data/lithuania.osm.pbf", "country": "Lithuania"},
    # {"file": "osm_data/luxembourg.osm.pbf", "country": "Luxembourg"},
    # {"file": "osm_data/macedonia.osm.pbf", "country": "North Macedonia"},
    # {"file": "osm_data/malta.osm.pbf", "country": "Malta"},
    # {"file": "osm_data/moldova.osm.pbf", "country": "Moldova"},
    # {"file": "osm_data/monaco.osm.pbf", "country": "Monaco"},
    # {"file": "osm_data/montenegro.osm.pbf", "country": "Montenegro"},
    # {"file": "osm_data/netherlands.osm.pbf", "country": "Netherlands"},
    # {"file": "osm_data/norway.osm.pbf", "country": "Norway"},
    # {"file": "osm_data/poland.osm.pbf", "country": "Poland"},
    # {"file": "osm_data/portugal.osm.pbf", "country": "Portugal"},
    # {"file": "osm_data/romania.osm.pbf", "country": "Romania"},
    # {"file": "osm_data/scotland.osm.pbf", "country": "Scotland"},
    # {"file": "osm_data/serbia.osm.pbf", "country": "Serbia"},
    # {"file": "osm_data/slovakia.osm.pbf", "country": "Slovakia"},
    # {"file": "osm_data/slovenia.osm.pbf", "country": "Slovenia"},
    # {"file": "osm_data/spain.osm.pbf", "country": "Spain"},
    # {"file": "osm_data/sweden.osm.pbf", "country": "Sweden"},
    # {"file": "osm_data/switzerland.osm.pbf", "country": "Switzerland"},
    # {"file": "osm_data/ukraine.osm.pbf", "country": "Ukraine"},
    # {"file": "osm_data/wales.osm.pbf", "country": "Wales"},
    # {"file": "osm_data/lesotho.osm.pbf", "country": "Lesotho"},
    # {"file": "osm_data/swaziland.osm.pbf", "country": "Eswatini"},
]


def main():
    cleaned_log = []

    # Load existing coordinates into memory once for O(1) proximity checks
    with Database() as db:
        db.EnsureIndexes()
        fellID = db.GetLastFellID() + 1
        existing_coords = db.GetAllFellCoords()

    grid = defaultdict(list)
    for lat, lon in existing_coords:
        grid[grid_key(lat, lon)].append((lat, lon))

    print(f"Loaded {len(existing_coords):,} existing fells into spatial grid.")

    for mapping in file_mappings:
        start = time.time()
        print(f"\nParsing OSM file: {mapping['file']}...")
        handler = PeakHandler()
        handler.apply_file(mapping["file"])
        print(f"\nFound {len(handler.peaks):,} peaks")

        cleaned_log.extend(handler.cleaned_log)

        rows_to_insert = []
        for peak in handler.peaks:
            lat = peak["lat"]
            lon = peak["lon"]
            name = peak["name"]
            ele = peak["ele"]

            if not name or ele is None or ele <= 0:
                continue

            if not is_close_in_grid(grid, lat, lon, distance=50.0):
                rows_to_insert.append((fellID, name, ele, lat, lon, mapping["country"], 0, 0))
                grid[grid_key(lat, lon)].append((lat, lon))
                fellID += 1

        if rows_to_insert:
            with Database() as db:
                db.AddFellsBatch(rows_to_insert)

        elapsed = time.time() - start
        print(f"Added {len(rows_to_insert):,} new peaks in {elapsed:.1f}s")

    return cleaned_log


if __name__ == "__main__":
    all_cleaned = main()
    log_path = "cleaned_elevations.json"
    with open(log_path, "w", encoding="utf-8") as f:
        json.dump(all_cleaned, f, indent=2, ensure_ascii=False)
    print(f"\nDone! Logged {len(all_cleaned):,} cleaned elevations to {log_path}")