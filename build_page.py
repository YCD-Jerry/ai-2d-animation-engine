"""Fill engine-plan.template.html with the plan, the panel and the tool map.

usage (from the project folder):
  python -I build_page.py --plan research/plan-draft.json --research research/research-results.json
                          --first animatic,keys,inbetween,clean,paint,bg,comp,edit --out engine-plan.html
Judges are read from research/judge-*.json (one file per lens); proposals from research/proposals.json.
"""
import argparse, glob, json, os, re

AREA = {'pro-tools': '专业软件', 'code-engines': '代码引擎', 'character-rig': '角色绑定', 'fx-look': '特效与质感',
        'motion-retrieval': '动效词典', 'ai-research': 'AI 研究', 'ai-products': '市场产品', 'references': '参考标杆'}
VORDER = ['use', 'learn-from', 'watch', 'skip']


def key(s):
    return re.sub(r'[\s（(].*$', '', s.strip()).lower()[:10]


def tools(res):
    out = []
    for label, r in res.items():
        if not label.startswith('research:'):
            continue
        area = label.split(':', 1)[1]
        if area not in AREA:
            continue
        corr = res.get('verify:' + area, {}).get('corrections', [])
        for i in r['items']:
            k = key(i['name'])
            fixes = [c['corrected'] for c in corr if k and (k in c['target'].lower() or key(c['target']) in i['name'].lower())]
            out.append({'a': AREA[area], 'n': i['name'], 'c': i['category'], 'v': i['verdict'], 'lic': i['license'],
                        'note': i['note'], 'u': i['url'], 'fix': ' / '.join(fixes)[:400]})
    areas = list(AREA.values())
    out.sort(key=lambda t: (areas.index(t['a']), VORDER.index(t['v']) if t['v'] in VORDER else 9))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--plan', required=True)
    ap.add_argument('--research', required=True)
    ap.add_argument('--proposals', default='research/proposals.json')
    ap.add_argument('--judges', default='research/judge-*.json')
    ap.add_argument('--first', default='')
    ap.add_argument('--template', default='engine-plan.template.html')
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    load = lambda p: json.load(open(p, encoding='utf-8'))
    plan = load(a.plan)
    props = [{'key': p['key'], 'title': p['title'], 'name': p['name'], 'thesis': p['thesis']} for p in load(a.proposals)]
    judges = [load(p) for p in sorted(glob.glob(a.judges))]
    t = tools(load(a.research))
    dump = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    html = open(a.template, encoding='utf-8').read()
    for k, v in (('__PLAN__', plan), ('__PANEL__', {'proposals': props, 'verdicts': judges}),
                 ('__TOOLS__', t), ('__FIRST__', [s for s in a.first.split(',') if s])):
        if k not in html:
            raise SystemExit(f'placeholder {k} missing from template')
        html = html.replace(k, dump(v))
    open(a.out, 'w', encoding='utf-8').write(html)
    print(f"plan={os.path.basename(a.plan)} proposals={len(props)} judges={[j.get('lens') for j in judges]} tools={len(t)} bytes={len(html.encode('utf-8'))}")


main()
