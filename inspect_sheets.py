import json

with open('extracted_sheets.json') as f:
    data = json.load(f)

for sheet_name, rows in data.items():
    print(f"\n--- {sheet_name} (Total rows: {len(rows)}) ---")
    if not rows:
        continue
    # Let's see the first few rows
    for i, r in enumerate(rows[:5]):
        print(f"Row {i}: {r}")
