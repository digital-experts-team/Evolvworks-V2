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
        ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        for si in root.findall('.//ns:si', ns):
            t_elems = si.findall('.//ns:t', ns)
            text = "".join([t.text for t in t_elems if t.text is not None])
            shared_strings.append(text)
            
    # Load workbook sheet mapping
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
        if not xml_path or xml_path not in z.namelist():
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
                
        sheet_data = []
        for r in range(max_r + 1):
            row_data = []
            for col in range(max_c + 1):
                row_data.append(grid.get((r, col), None))
            sheet_data.append(row_data)
        return sheet_data

    # Parse sheet to list of dicts using Row 1 as headers
    def get_sheet_records(sheet_name):
        data = parse_sheet(sheet_name)
        if not data or len(data) < 4:
            return []
        # Row 3 is the header row (index 3)
        headers = [str(x).strip() if x is not None else f"Col{i}" for i, x in enumerate(data[3])]
        records = []
        # Data starts at Row 4 (index 4)
        for r in data[4:]:
            if all(x is None or x == '' for x in r):
                continue
            rec = {}
            for col_idx, h in enumerate(headers):
                val = r[col_idx] if col_idx < len(r) else None
                rec[h] = val
            records.append(rec)
        return records

    print("Parsing sheets from Excel...")
    accounts_rec = get_sheet_records('1_Accounts')
    briefs_rec = get_sheet_records('2_Intelligence_Brief')
    signals_rec = get_sheet_records('3_Intent_Signals')
    mappings_rec = get_sheet_records('4_Use_Case_Mapping')
    contacts_rec = get_sheet_records('5_Contacts')
    sequences_rec = get_sheet_records('6_Nurture_Sequence')
    alerts_rec = get_sheet_records('7_Sales_Alerts')
    reviews_rec = get_sheet_records('10_Human_Review_Log')
    tone_rec = get_sheet_records('11_Tone_Comparison')

    print(f"Parsed {len(accounts_rec)} accounts, {len(briefs_rec)} briefs, {len(signals_rec)} signals, {len(mappings_rec)} mappings, {len(contacts_rec)} contacts, {len(sequences_rec)} sequences, {len(alerts_rec)} alerts, {len(reviews_rec)} human reviews, {len(tone_rec)} tone comparisons.")

    # Group by account_id
    briefs_by_acc = {r['account_id']: r for r in briefs_rec if r.get('account_id')}
    signals_by_acc = {}
    for r in signals_rec:
        acc_id = r.get('account_id')
        if not acc_id:
            continue
        signals_by_acc.setdefault(acc_id, []).append(r)

    mappings_by_acc = {}
    for r in mappings_rec:
        acc_id = r.get('account_id')
        if not acc_id:
            continue
        mappings_by_acc.setdefault(acc_id, []).append(r)

    contacts_by_acc = {}
    for r in contacts_rec:
        acc_id = r.get('account_id')
        if not acc_id:
            continue
        contacts_by_acc.setdefault(acc_id, []).append(r)

    sequences_by_acc = {}
    for r in sequences_rec:
        acc_id = r.get('account_id')
        if not acc_id:
            continue
        sequences_by_acc.setdefault(acc_id, []).append(r)

    alerts_by_acc = {r['account_id']: r for r in alerts_rec if r.get('account_id')}
    reviews_by_acc = {r['account_id']: r for r in reviews_rec if r.get('account_id')}

    acquisition_accounts = []
    retention_accounts = []

    for acc in accounts_rec:
        acc_id = acc.get('account_id')
        if not acc_id:
            continue
        
        # Build Profile
        profile = {
            "industry": acc.get('industry'),
            "founded": int(acc.get('founded')) if acc.get('founded') is not None else None,
            "hq": acc.get('hq'),
            "employees": acc.get('employees_estimate'),
            "marketData": acc.get('market_data'),
            "locations": acc.get('plant_locations_or_offices'),
            "leadershipNotes": acc.get('leadership_notes')
        }

        # Brief & Supporting Facts
        brief_data = briefs_by_acc.get(acc_id, {})
        brief_text = brief_data.get('brief_text', '')
        supporting_facts = brief_data.get('supporting_facts', '')

        # Signals
        acc_signals = signals_by_acc.get(acc_id, [])
        included_signals = []
        context_only_signals = []
        excluded_signals = []

        for sig in acc_signals:
            sig_obj = {
                "signal_id": sig.get('signal_id'),
                "signal_type": sig.get('signal_type'),
                "signal_detail": sig.get('signal_detail'),
                "date_or_period": sig.get('date_or_period'),
                "why_it_matters": sig.get('why_it_matters'),
                "signal_strength_score": int(sig.get('signal_strength_score')) if sig.get('signal_strength_score') is not None and sig.get('signal_strength_score') != '' else None,
                "scored_by": sig.get('scored_by'),
                "source_link": sig.get('source_link')
            }
            
            sel = sig.get('included_in_final_selection')
            if sel == 'Yes':
                included_signals.append(sig_obj)
            elif sel == 'Context Only':
                context_only_signals.append(sig_obj)
            elif sel == 'No':
                # Also has exclusion_reason
                sig_obj["exclusion_reason"] = sig.get('exclusion_reason', '')
                excluded_signals.append(sig_obj)

        signals = {
            "included": included_signals,
            "contextOnly": context_only_signals,
            "excluded": excluded_signals
        }

        # Human Review
        rev_data = reviews_by_acc.get(acc_id, {})
        human_review = {
            "ai_candidate_signals_detected": int(rev_data.get('ai_candidate_signals_detected')) if rev_data.get('ai_candidate_signals_detected') is not None else 0,
            "human_selected_signals": int(rev_data.get('human_selected_signals')) if rev_data.get('human_selected_signals') is not None else 0,
            "excluded_count": int(rev_data.get('excluded_count')) if rev_data.get('excluded_count') is not None else 0,
            "reviewer_role": rev_data.get('reviewer_role', ''),
            "review_date": str(rev_data.get('review_date', '')),
            "narrowing_criteria": rev_data.get('narrowing_criteria', '')
        }

        # Use Case Mapping
        use_case_mappings = []
        for m in mappings_by_acc.get(acc_id, []):
            use_case_mappings.append({
                "priority": m.get('priority'),
                "lenovo_business_unit": m.get('lenovo_business_unit'),
                "service_offering": m.get('service_offering'),
                "signal_ids_referenced": m.get('signal_ids_referenced'),
                "rationale": m.get('rationale')
            })

        # Contacts
        contacts = []
        for c in contacts_by_acc.get(acc_id, []):
            contacts.append({
                "contact_id": c.get('contact_id'),
                "name": c.get('name'),
                "role_title": c.get('role_title'),
                "email_dummy_demo_only": c.get('email_dummy_demo_only'),
                "decision_authority": c.get('decision_authority'),
                "primary_action_contact": c.get('primary_action_contact'),
                "mapped_business_unit": c.get('mapped_business_unit'),
                "mapped_service_offering": c.get('mapped_service_offering'),
                "mapping_rationale": c.get('mapping_rationale'),
                "tenure_or_context": c.get('tenure_or_context'),
                "relevance_to_signal": c.get('relevance_to_signal'),
                "contact_status": c.get('contact_status')
            })

        # Sequence
        sequence = []
        for s in sequences_by_acc.get(acc_id, []):
            sequence.append({
                "touch_number": int(s.get('touch_number')) if s.get('touch_number') is not None else 0,
                "day": int(s.get('day')) if s.get('day') is not None else 0,
                "subject": s.get('subject'),
                "body": s.get('body'),
                "tone_note": s.get('tone_note'),
                "send_status": s.get('send_status'),
                "opened": s.get('opened'),
                "responded": s.get('responded')
            })

        # Alert
        al_data = alerts_by_acc.get(acc_id, {})
        alert = {
            "top_signal_score": int(al_data.get('top_signal_score')) if al_data.get('top_signal_score') is not None and al_data.get('top_signal_score') != '' else None,
            "threshold": int(al_data.get('threshold')) if al_data.get('threshold') is not None and al_data.get('threshold') != '' else 70,
            "triggered": al_data.get('triggered', 'NO'),
            "channel": al_data.get('channel', ''),
            "alert_message": al_data.get('alert_message', '')
        }

        account_obj = {
            "id": acc_id,
            "name": acc.get('account_name'),
            "track": acc.get('track'),
            "engagementModel": acc.get('engagement_model'),
            "profile": profile,
            "brief": brief_text,
            "supportingFacts": supporting_facts,
            "signals": signals,
            "humanReview": human_review,
            "useCaseMapping": use_case_mappings,
            "contacts": contacts,
            "sequence": sequence,
            "alert": alert
        }

        if acc.get('track') == 'Acquisition':
            acquisition_accounts.append(account_obj)
        elif acc.get('track') == 'Retention':
            retention_accounts.append(account_obj)

    # Tone Comparison
    tone_comparison = []
    for t in tone_rec:
        tone_comparison.append({
            "comparison_point": t.get('comparison_point'),
            "generic_approach_avoid": t.get('generic_approach_avoid'),
            "our_approach_kopran_example": t.get('our_approach_kopran_example')
        })

    final_data = {
        "acquisition": acquisition_accounts,
        "retention": retention_accounts,
        "toneComparison": tone_comparison
    }

    return final_data

if __name__ == '__main__':
    result = parse_xlsx('lenovo_gtm_demo_data_layer_v5.xlsx')
    with open('evolvwork_dashboard_data.json', 'w') as f:
        json.dump(result, f, indent=2)
    print("Successfully built evolvwork_dashboard_data.json!")
    
    # Print statistics
    print(f"Acquisition accounts count: {len(result['acquisition'])}")
    for a in result['acquisition']:
        print(f"  - {a['name']} ({a['id']}) - Alert Triggered: {a['alert']['triggered']}")
    print(f"Retention accounts count: {len(result['retention'])}")
    for r in result['retention']:
        print(f"  - {r['name']} ({r['id']}) - Alert Triggered: {r['alert']['triggered']}")
