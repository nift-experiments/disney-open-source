# Disney Open Source Program Office — faithful Nift migration

**Operation Imagineering · unofficial Nift Labs experiment · Nift v4.24.0**  
Not affiliated with, authorised by, sponsored by or endorsed by Disney Open Source Program Office or any related company or foundation.

## Pinned inputs and licences

- Upstream: https://github.com/disney/disney.github.io @ `193dd71eada02b0a80ef2cc59f21156789a5bcbf` (Next.js 15.5.x snapshot)
- Stack: Next.js / React / Octokit application
- Licences: No upstream redistribution licence; experiment tooling Apache-2.0 only
- See `ATTRIBUTION.md`, `upstream-provenance.json` and `LICENSE` (experiment tooling Apache-2.0).


## Architecture (faithful · human + agent maintenance)

The original React components (Home, Policies, Navigation, Footer, ThemeProvider) remain the interactive implementation. esbuild server-renders them to static HTML for Nift content routes and builds a 164 KB minified React client island; Tailwind compiles the upstream utility palette. Nift renders the three routes and serves the frozen GitHub catalogue data; search/filter/sort remain client-side as upstream.

Nift remains a build/publication and dependency layer; upstream compilers/parsers/generators listed above continue to own their domains. No Nift core modifications were made.

## Verified results

- Site verification: **0 issues**; route parity 3 expected / 3 produced; content mismatches n/a; link audit 16 links / 0 anchors / 0 issues.

Full structured reports: `verification/verify-site.json`, `verification/verify-api.json`, `verification/negative-site.json`; raw benchmark samples: `benchmarks/results.json`.

## Measured performance (single Linode g6-dedicated-4, 4 dedicated vCPU / 8 GiB, us-sea, Ubuntu 24.04)

- Upstream Next.js baseline (frozen catalogue, `next build`): cold **22.965 s (n=3; range 22.854–22.980)**, warm no-change **18.419 s (n=3; range 18.235–18.592)**, policy edit **19.186 s (n=3; range 19.072–19.590)**; output 3 HTML pages, 30 files, 1008.9 KB, JS 756.6 KB, CSS 16.8 KB, initial-route JS **495.1 KB**.
- This variant (faithful): complete cold **1.872 s (n=5; range 1.764–1.891)**, warm no-change **1.846 s (n=5; range 1.819–1.857)**, policy edit **1.853 s (n=2; range 1.829–1.876)**, template edit **1.802 s (n=3; range 1.786–1.805)**, metadata edit **1.792 s (n=2; range 1.778–1.806)**; targeted page **5.9 ms**, Nift-only no-change 0.007 s (n=5; range 0.006–0.008).
- Output 3 HTML pages, 7 files, 358.7 KB, JS 160.2 KB, CSS 16.5 KB; initial-route JS **160.2 KB** (32.4% of upstream). All 3 routes, 98 repositories, policies text and responsive/nav interactions verified; all 4 upstream public route files match. 
- GitHub data acquisition is a separate frozen-input stage (98 repositories from six organisations returned by upstream's single-page per-org script); its JSON snapshot SHA-256 is recorded in evidence. Public repository excludes Disney content, policy text, hero image and catalogue data pending redistribution permission.

Medians with sample counts/range are in `benchmarks/results.json`; expensive upstream pipelines are qualified observations as noted. Benchmark scripts are in `verification/` (copied from campaign scripts) and `scripts/`.

## Reproduce

```sh
# 1. Obtain the pinned upstream source and lockfiles (see investigation/EXTERNAL-INPUTS.md)
# 2. Generate the required upstream stage (Sphinx / Doxygen XML / sbt mdoc / Eleventy source / Next build reference)
# 3. Prepare Nift contexts (paths depend on local checkout)
python3 scripts/prepare.py --help   # project-specific options; see investigation/BASELINE.md
# 4. Publish and verify
nift build --all
python3 verification/verify_sites.py --help
```

The published repository intentionally omits generated pages, dependency trees, lock caches and (for Disney) upstream copyrighted content. Upstream build outputs and source checkouts for OpenUSD/Newton are large and acquired from the pinned revisions; Doxygen extraction is performed by `scripts/doxygen_extract.py` where applicable. Full commands and tool versions are recorded in `investigation/BASELINE.md` and the campaign evidence.

## Known divergences and limitations

- The upstream Umami analytics scripts (internal host) are intentionally not reproduced; no analytics endpoint is accessible and no user telemetry is sent.
- The published nift-experiments repositories contain migration tooling, templates, verification/benchmark evidence and reproduction instructions only. Upstream page/policy text, hero image, copied React source and GitHub catalogue data are kept local and excluded pending permission (upstream README states all rights reserved).
- Frozen catalogue reflects the pinned upstream script behaviour (single 100-item request per configured organisation as of 2026-12-30; 98 records from disney, wdas, hulu, fxnetworks, espn, disneystreaming).
- The faithful React island replicates upstream initial-loading behaviour and fetches `/data/repositories.json`; scheduled link rewrites use root-relative hrefs.

## Maintenance and reproduction notes

- Main migration workbook: `MIGRATION.md`; operational handover: `HANDOVER.md`; agent instructions: `AGENTS.md`.
- Incremental behaviour uses Nift tracked-page/dependency state; generated contexts, outputs, subject caches and large acquired inputs are not committed.
- See `investigation/` for baseline, external inputs, parity contract, known divergences and status.

## Licence

Experiment tooling, templates and newly authored scripts: Apache-2.0. Upstream content remains under its upstream licence/notice; see `ATTRIBUTION.md`.
