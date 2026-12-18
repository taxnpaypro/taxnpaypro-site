"""Independent re-implementation of the withholding rules (written separately from js/paytax.js).
Brackets are stored as (lower bound, rate) only; base taxes are DERIVED here, so a typo in a
published 'base tax' column in paytax.js would show up as a mismatch."""
import json, sys

def table(rows):  # rows: list of (lower, rate) -> list of (lower, base, rate)
    out, base = [], 0.0
    for i, (lo, r) in enumerate(rows):
        if i: base += (lo - rows[i-1][0]) * rows[i-1][1]
        out.append((lo, base, r))
    return out

FED = {
 2026: dict(ss=184500, std=dict(
   mfj=[(0,0),(19300,.10),(44100,.12),(120100,.22),(230700,.24),(422850,.32),(531750,.35),(788000,.37)],
   single=[(0,0),(7500,.10),(19900,.12),(57900,.22),(113200,.24),(209275,.32),(263725,.35),(648100,.37)],
   hoh=[(0,0),(15550,.10),(33250,.12),(83000,.22),(121250,.24),(217300,.32),(271750,.35),(656150,.37)]),
  step2=dict(
   mfj=[(0,0),(16100,.10),(28500,.12),(66500,.22),(121800,.24),(217875,.32),(272325,.35),(400450,.37)],
   single=[(0,0),(8050,.10),(14250,.12),(33250,.22),(60900,.24),(108938,.32),(136163,.35),(328350,.37)],
   hoh=[(0,0),(12075,.10),(20925,.12),(45800,.22),(64925,.24),(112950,.32),(140175,.35),(332375,.37)])),
 2027: dict(ss=192300, std=dict(
   mfj=[(0,0),(20300,.10),(45900,.12),(124350,.22),(238550,.24),(436950,.32),(549400,.35),(813950,.37)],
   single=[(0,0),(8000,.10),(20800,.12),(60025,.22),(117125,.24),(216325,.32),(272550,.35),(669375,.37)],
   hoh=[(0,0),(16325,.10),(34575,.12),(85975,.22),(125425,.24),(224625,.32),(280875,.35),(677675,.37)]),
  step2=dict(
   mfj=[(0,0),(16600,.10),(29400,.12),(68625,.22),(125725,.24),(224925,.32),(281150,.35),(413425,.37)],
   single=[(0,0),(8300,.10),(14700,.12),(34313,.22),(62863,.24),(112463,.32),(140575,.35),(338988,.37)],
   hoh=[(0,0),(12463,.10),(21588,.12),(47288,.22),(67013,.24),(116613,.32),(144738,.35),(343138,.37)])),
}
CA = {
 2026: dict(lie=(18896,37791), std=(5706,11412), credit=168.30, sdi=.013,
   single=[(0,.011),(11079,.022),(26264,.044),(41452,.066),(57542,.088),(72724,.1023),(371479,.1133),(445771,.1243),(742953,.1353),(1000000,.1463)],
   married=[(0,.011),(22158,.022),(52528,.044),(82904,.066),(115084,.088),(145448,.1023),(742958,.1133),(891542,.1243),(1000000,.1353),(1485906,.1463)],
   hoh=[(0,.011),(22173,.022),(52530,.044),(67716,.066),(83805,.088),(98990,.1023),(505208,.1133),(606251,.1243),(1000000,.1353),(1010417,.1463)]),
 2027: dict(lie=(19528,39056), std=(5900,11800), credit=173.80, sdi=.014,
   single=[(0,.011),(11456,.022),(27157,.044),(42861,.066),(59498,.088),(75197,.1023),(384109,.1133),(460927,.1243),(768213,.1353),(1000000,.1463)],
   married=[(0,.011),(22912,.022),(54314,.044),(85722,.066),(118996,.088),(150394,.1023),(768218,.1133),(921854,.1243),(1000000,.1353),(1536426,.1463)],
   hoh=[(0,.011),(22927,.022),(54316,.044),(70018,.066),(86654,.088),(102356,.1023),(522385,.1133),(626864,.1243),(1000000,.1353),(1034000,.1463)]),
}

def tax(rows, x, strict):
    t = table(rows); sel = t[0]
    for row in t:
        if (x > row[0]) if strict else (x >= row[0]): sel = row
    return sel[1] + (x - sel[0]) * sel[2]

def calc(c):
    y, n, g = c['year'], c['n'], c['gross']
    k = min(g, g * c.get('k401', 0) / 100); h = min(g - k, c.get('h125', 0))
    fw, sw = g - k - h, g - h
    F = FED[y]; st = c['fst']
    adj = max(0, fw * n + c.get('s4a', 0) - c.get('s4b', 0) - (0 if c.get('step2') else (12900 if st == 'mfj' else 8600)))
    fit = max(0, tax(F['step2' if c.get('step2') else 'std'][st], adj, False) / n - c.get('s3', 0) / n) + c.get('s4c', 0)
    A = sw * n
    ss = min(A, F['ss']) * .062 / n
    med = (A * .0145 + max(0, A - 200000) * .009) / n
    sit = sdi = pfml = cares = 0
    if c['st'] == 'CA':
        C = CA[y]; cs = c['cast']; al = c['caal']; es = c['caes']
        hi = cs == 'hoh' or (cs == 'married' and al >= 2)
        if fw * n > C['lie'][1 if hi else 0]:
            ti = max(0, fw * n - es * 1000 - C['std'][1 if hi else 0])
            sit = max(0, tax(C[cs], ti, True) - al * C['credit']) / n
        sdi = sw * C['sdi']
    elif c['st'] == 'GA':
        std = 30000 if c['gast'] == 'mfj1' else 15000
        sit = max(0, fw * n - std - c['gadp'] * 5000) * .0499 / n
    elif c['st'] == 'WA':
        rate, share = (.0113, .7143) if y == 2026 else (.012, .707)
        pfml = min(g * n, F['ss']) * rate * share / n
        cares = g * .0058
    r = lambda v: round(v + 1e-9, 2)
    taxes = r(fit) + r(ss) + r(med) + r(sit) + r(sdi) + r(pfml) + r(cares)
    return dict(fit=r(fit), ss=r(ss), med=r(med), sit=r(sit), sdi=r(sdi), pfml=r(pfml), cares=r(cares), net=r(g - k - h - taxes))

if __name__ == '__main__':
    cases = json.load(open(sys.argv[1]))
    print(json.dumps([calc(c) for c in cases]))
