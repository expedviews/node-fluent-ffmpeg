# Reproduction: numbers in scientific notation break -ss / -t arguments

## Bug

`seekInput` / `setStartTime`, `seekOutput` / `seek`, and `duration` /
`setDuration` pass numeric values straight to ffmpeg. JavaScript formats very
small (or very large) numbers in scientific notation, and ffmpeg rejects it:

```js
ffmpeg('in.wav').output('out.wav').duration(1e-7).run()
// ffmpeg exited with code 1: Invalid duration specification for t: 1e-7
```

Upstream lineage and credit: open upstream PR #1131 ("fix: Prevent numbers in
scientific notation from being passed to ffmpeg") reports and fixes this exact
issue; this branch carries the same fix shape (an Intl.NumberFormat-based
`utils.formatNumberForCall` applied at the three call sites) plus its test
updates.

## Fix (this branch)

- `lib/utils.js`: add `formatNumberForCall(num)` using
  `Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 10 })`
  (10 fraction digits: ample precision for high-sample-rate audio timing).
- `lib/options/inputs.js` (`seekInput`), `lib/options/output.js` (`seek`,
  `duration`): route numeric arguments through it.
- `test/args.test.js`: two pre-existing assertions updated from numeric to
  string arg values (`120` -> `'120'`, `10` -> `'10'`), and three new tests
  covering scientific-notation start time and duration.

## Results (run 2026-11-30, Node 18.20.4, ffmpeg 4.4.2)

- Before: `.duration(1e-7)` run fails with
  `Invalid duration specification for t: 1e-7`.
- After: same run converts successfully; `duration(1.5e-3)` + `seekInput(0.25)`
  also converts successfully.
- `test/args.test.js` (mocha --require should): 71 passing, 0 failing,
  including the three new scientific-notation tests. Before the two
  expectation updates, the fix produced 66 passing / 2 failing where the 2
  failures were exactly the numeric-vs-string assertions upstream PR #1131
  also updates; unpatched baseline was 68 passing.
