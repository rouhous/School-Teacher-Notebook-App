import zipfile, re, os, sys
TP = re.compile(r'^\s*المعلم\s*[:：]')
ACT = 'إذا سمح الوقت'
def ptext(p):
    return ''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, re.S))
def clean_xml(x):
    bstart = x.find('<w:body>'); bend = x.rfind('</w:body>')
    head = x[:bstart+len('<w:body>')]; body = x[bstart+len('<w:body>'):bend]; tail = x[bend:]
    spans = [(m.start(), m.end(), m.group(0)) for m in re.finditer(r'<w:p[ >].*?</w:p>', body, re.S)]
    remove = set(); notes_at = None
    for idx, (s, e, p) in enumerate(spans):
        t = ptext(p)
        if TP.match(t): remove.add(idx)
        if ('ملاحظات' in t and 'Teacher' in t) and notes_at is None: notes_at = idx
    kept_act = 0
    if notes_at is not None:
        acts = [idx for idx in range(notes_at+1, len(spans)) if ACT in ptext(spans[idx][2])]
        for idx in range(notes_at+1, len(spans)):
            if idx in acts: kept_act += 1; continue
            remove.add(idx)
        if not acts: remove.add(notes_at)
    if not remove: return x, 0, 0
    teacher_n = sum(1 for i in remove if notes_at is None or i < notes_at)
    out = []; prev = 0
    for idx, (s, e, p) in enumerate(spans):
        if idx in remove:
            out.append(body[prev:s])
            sp = re.search(r'<w:sectPr[ >].*?</w:sectPr>', p, re.S)
            if sp: out.append(sp.group(0))
            prev = e
    out.append(body[prev:])
    return head + ''.join(out) + tail, teacher_n, kept_act
def process(path):
    zin = zipfile.ZipFile(path); items = [(i, zin.read(i.filename)) for i in zin.infolist()]; zin.close()
    changed = False; new_items = []; tn = ka = 0
    for info, data in items:
        if info.filename == 'word/document.xml':
            x = data.decode('utf-8'); nx, tn, ka = clean_xml(x)
            if nx != x: changed = True; data = nx.encode('utf-8')
        new_items.append((info, data))
    if changed:
        tmp = path + '.tmp'
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
            for info, data in new_items:
                zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
                zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = info.external_attr
                zout.writestr(zi, data)
        os.replace(tmp, path)
    return changed, tn, ka
if __name__ == '__main__':
    for p in sys.argv[1:]: print(p, process(p))
