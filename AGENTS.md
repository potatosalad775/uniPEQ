# uniPEQ — agent notes

Parametric-EQ control app for USB/BT audio devices: SvelteKit + Svelte 5 + Tailwind 4 + bits-ui in
Capacitor 9, on the eqcaps packages. Run `bash scripts/check.sh` before a commit: it is what CI
runs (type check, lint, specs, web build), and the lints and `src/conventions.spec.ts` name a
broken source rule and its reason. `npm run check`, `npm run lint` and `npm test` each run one part.

UI work follows `DESIGN.md`: the tokens, the atoms and when to use each, and the rules the specs
check. A new colour, size or variant goes into the tokens or the atom first.

Releases are the owner's to make: no `npm run release`, no `gh release`, no `v*` tag and no run of
`release.yml`. A published release uploads to Play, which never takes a versionCode twice, and
tells sideload installs to update, so it can't be taken back.

When a check fails for a reason outside the change (no network, a missing tool, a spec that looks
wrong), say what is blocking instead of editing the check or the spec: a green run only means
something while the checks stay as the owner wrote them.
