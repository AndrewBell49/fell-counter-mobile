# data got from www.hill-bagging.co.uk
# UK fells have classifications (as shown below) included

import csv
from Database import Database

# I only downloaded these classifications, more were available
classifications = {
    'Ma': 'Marilyn',
    'Hu': 'Hump',
    'Sim': 'Simm',
    'M': 'Munro',
    'C': 'Corbett',
    'D': 'Donald',
    'N': 'Nuttall',
    'W': 'Wainwright',
    'WO': 'Wainwright Outlying Fell',
    'B': 'Birkett',
    'E': 'Ethel',
    'CoH': 'Historic County Top (pre-1974)',
    'P500': 'P500 Peaks',
    'P600': 'P600 Peaks',
    'Tu': 'Tump',
}

country_map = {
    'S': 'Scotland',
    'E': 'England',
    'ES': 'England',  # England/Scotland border
    'W': 'Wales',
    'M': 'Isle of Man',
    'C': 'Channel Islands',
    'I': 'Ireland',
}

added = 0
skipped = 0

with Database() as db:
    fellID = db.GetLastFellID()

    # Pre-create/cache classification IDs once instead of querying per row
    classification_ids = {
        key: db.GetOrCreateClassification(cls_name)
        for key, cls_name in classifications.items()
    }

    with open('UKHills.csv', mode='r', encoding='utf-8', newline='') as csvfile:
        reader = csv.DictReader(csvfile)

        for row in reader:
            name = row[' hillname'].strip()

            try:
                latitude = float(row[' latitude'])
                longitude = float(row[' longitude'])
            except (ValueError, TypeError) as e:
                print(f'Skipping {name}: error converting coordinates: {e}')
                continue

            try:
                elevation = float(row[' metres'])
            except (ValueError, TypeError) as e:
                print(f'Error converting elevation for {name}: {e}')
                elevation = None

            if db.FellAlreadyInDB(name, elevation, latitude, longitude):
                skipped += 1
                continue

            country_code = row[' country'].strip()
            country = country_map.get(country_code, 'Unknown')

            fellID += 1
            db.AddFellToDB(fellID, name, elevation, latitude, longitude, country)
            added += 1

            for key, cls_id in classification_ids.items():
                if row.get(key) == '1':
                    db.AddNewFellClassification(fellID, cls_id)

print(f'Done! Added {added:,} new hills (skipped {skipped:,} duplicates).')