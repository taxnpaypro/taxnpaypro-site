# Payroll calculator tests

Run from the repository root before merging changes to `js/paytax.js`, `paycheck.html`, `payroll-cost.html` or `payroll/`:

    node tests/engine_test.mjs      # official examples, bonus, net→gross, tips, edge cases, 60 random cases vs tests/ref_calc.py
    python3 -m http.server 8765 &   # then, with puppeteer-core installed:
    node tests/browser_test.mjs     # every state, year, pay type, frequency; links; mobile width
    node tests/site_test.mjs        # redirects, build, sitemap, analytics token

2026-12-17: 310 tests, 0 failed (engine 142 + 2, browser 140, site 26).
