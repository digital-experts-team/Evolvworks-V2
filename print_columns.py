import json

with open('extracted_sheets.json') as f:
    data = json.load(f)

for name, rows in data.items():
    print(f"\nSheet: {name}")
    if len(rows) > 1:
        # The header is at index 1 because index 0 is a description
        header_row = rows[1]
        print("Header keys:", list(header_row.values()))
        if len(rows) > 2:
            print("First data row:", list(rows[2].values()))
    else:
        print("No headers")
