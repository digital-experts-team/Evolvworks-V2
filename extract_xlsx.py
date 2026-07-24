import zipfile
import xml.etree.ElementTree as ET
import json
import re

def parse_xlsx(filename):
    z = zipfile.ZipFile(filename)
    
    # Load shared strings
    shared_strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        xml_content = z.read('xl/sharedStrings.xml')
        root = ET.fromstring(xml_content)
        # Shared strings namespaces
        ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        for si in root.findall('.//ns:si', ns):
            # Text can be in <t> or in multiple <r><t>
            t_elems = si.findall('.//ns:t', ns)
            text = "".join([t.text for t in t_elems if t.text is not None])
            shared_strings.append(text)
            
    # Load workbook sheet mapping
    xml_content = z.read('xl/workbook.xml')
    root = ET.fromstring(xml_content)
    ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sheets_info = {}
    # sheetId and relationId
    # The relation ID is in the workbook.xml.rels
    # But usually sheet1.xml corresponds to sheet index in sheet list
    sheet_elems = root.findall('.//ns:sheet', ns)
    sheet_names = [s.get('name') for s in sheet_elems]
    
    # We can read xl/_rels/workbook.xml.rels to get mapping from rId to target sheet xml
    rId_to_target = {}
    if 'xl/_rels/workbook.xml.rels' in z.namelist():
        rel_content = z.read('xl/_rels/workbook.xml.rels')
        rel_root = ET.fromstring(rel_content)
        rel_ns = {'ns': 'http://schemas.openxmlformats.org/package/2006/relationships'}
        for rel in rel_root.findall('.//ns:Relationship', rel_ns):
            rId_to_target[rel.get('Id')] = rel.get('Target')
            
    # Map sheet name to xml file path
    sheet_xmls = {}
    for i, s in enumerate(sheet_elems):
        name = s.get('name')
        rId = s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
        target = rId_to_target.get(rId, f"worksheets/sheet{i+1}.xml")
        # Normalize target path
        if target.startswith('/xl/'):
            target = target[1:]
        elif not target.startswith('xl/'):
            target = 'xl/' + target
        sheet_xmls[name] = target
        
    print("Found sheets:", list(sheet_xmls.keys()))
    
    def get_cell_value(c_elem):
        v_elem = c_elem.find('ns:v', ns)
        if v_elem is None or v_elem.text is None:
            return None
        val = v_elem.text
        t = c_elem.get('t')
        if t == 's':
            return shared_strings[int(val)]
        elif t == 'str': # Formula string
            return val
        elif t == 'b':
            return val == '1'
        else:
            # Check if integer or float
            try:
                if '.' in val:
                    return float(val)
                return int(val)
            except ValueError:
                return val

    # Helper to convert col letter to index
    def col_to_idx(col_str):
        exp = 0
        idx = 0
        for char in reversed(col_str):
            idx += (ord(char) - 64) * (26 ** exp)
            exp += 1
        return idx - 1

    def parse_cell_ref(ref):
        m = re.match(r"([A-Z]+)([0-9]+)", ref)
        if m:
            return col_to_idx(m.group(1)), int(m.group(2)) - 1
        return 0, 0

    # Parse a sheet to list of lists (grid)
    def parse_sheet(sheet_name):
        xml_path = sheet_xmls.get(sheet_name)
        if not xml_path or xml_path not in z.namelist():
            print(f"Sheet {sheet_name} XML not found in zip.")
            return []
        
        xml_content = z.read(xml_path)
        root = ET.fromstring(xml_content)
        
        grid = {}
        max_r, max_c = 0, 0
        for row in root.findall('.//ns:row', ns):
            r_idx = int(row.get('r')) - 1
            max_r = max(max_r, r_idx)
            for c in row.findall('ns:c', ns):
                ref = c.get('r')
                c_idx, _ = parse_cell_ref(ref)
                max_c = max(max_c, c_idx)
                grid[(r_idx, c_idx)] = get_cell_value(c)
                
        # Build list of lists
        sheet_data = []
        for r in range(max_r + 1):
            row_data = []
            for col in range(max_c + 1):
                row_data.append(grid.get((r, col), None))
            sheet_data.append(row_data)
        return sheet_data

    # Let's parse all sheets into a dictionary of lists of dicts
    all_data = {}
    for name in sheet_xmls.keys():
        data = parse_sheet(name)
        if data:
            # Convert list of lists to list of dicts (assuming row 0 is header)
            header = [str(x).strip() if x is not None else f"Col{i}" for i, x in enumerate(data[0])]
            rows = []
            for r in data[1:]:
                # If row is completely empty, skip
                if all(x is None or x == '' for x in r):
                    continue
                row_dict = {}
                for col_idx, h in enumerate(header):
                    if col_idx < len(r):
                        row_dict[h] = r[col_idx]
                    else:
                        row_dict[h] = None
                rows.append(row_dict)
            all_data[name] = rows
            print(f"Parsed {name}: {len(rows)} rows")
            
    return all_data

if __name__ == '__main__':
    data = parse_xlsx('lenovo_gtm_demo_data_layer_v5.xlsx')
    # Print the first few rows of 1_Accounts
    if '1_Accounts' in data:
        print("\nAccounts Sample:")
        print(json.dumps(data['1_Accounts'][:2], indent=2))
        
    with open('extracted_sheets.json', 'w') as f:
        json.dump(data, f, indent=2)
