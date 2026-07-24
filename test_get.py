import zipfile
import xml.etree.ElementTree as ET
import re

z = zipfile.ZipFile('lenovo_gtm_demo_data_layer_v5.xlsx')
shared_strings = []
if 'xl/sharedStrings.xml' in z.namelist():
    xml_content = z.read('xl/sharedStrings.xml')
    root = ET.fromstring(xml_content)
    ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    for si in root.findall('.//ns:si', ns):
        t_elems = si.findall('.//ns:t', ns)
        text = "".join([t.text for t in t_elems if t.text is not None])
        shared_strings.append(text)

xml_content = z.read('xl/workbook.xml')
root = ET.fromstring(xml_content)
ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
sheet_elems = root.findall('.//ns:sheet', ns)

rId_to_target = {}
if 'xl/_rels/workbook.xml.rels' in z.namelist():
    rel_content = z.read('xl/_rels/workbook.xml.rels')
    rel_root = ET.fromstring(rel_content)
    rel_ns = {'ns': 'http://schemas.openxmlformats.org/package/2006/relationships'}
    for rel in rel_root.findall('.//ns:Relationship', rel_ns):
        rId_to_target[rel.get('Id')] = rel.get('Target')
        
sheet_xmls = {}
for i, s in enumerate(sheet_elems):
    name = s.get('name')
    rId = s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
    target = rId_to_target.get(rId, f"worksheets/sheet{i+1}.xml")
    if target.startswith('/xl/'):
        target = target[1:]
    elif not target.startswith('xl/'):
        target = 'xl/' + target
    sheet_xmls[name] = target

def get_cell_value(c_elem):
    v_elem = c_elem.find('ns:v', ns)
    if v_elem is None or v_elem.text is None:
        return None
    val = v_elem.text
    t = c_elem.get('t')
    if t == 's':
        return shared_strings[int(val)]
    elif t == 'str':
        return val
    elif t == 'b':
        return val == '1'
    else:
        try:
            if '.' in val:
                return float(val)
            return int(val)
        except ValueError:
            return val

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

def parse_sheet(sheet_name):
    xml_path = sheet_xmls.get(sheet_name)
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
            
    sheet_data = []
    for r in range(max_r + 1):
        row_data = []
        for col in range(max_c + 1):
            row_data.append(grid.get((r, col), None))
        sheet_data.append(row_data)
    return sheet_data

data = parse_sheet('1_Accounts')
print("Row 0:", data[0])
print("Row 1:", data[1])
print("Row 2:", data[2])
