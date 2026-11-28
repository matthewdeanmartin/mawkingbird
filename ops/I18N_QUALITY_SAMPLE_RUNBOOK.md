# Sample translation quality

Use this audit to find which locales or features need a closer review. The
script draws the samples and calculates the results. The reviewer decides
whether each translation is correct. The script does not change any catalogs.

## Start a run

From `ui/`, choose a fresh directory for each run. The script refuses to
overwrite an existing packet.

```powershell
$run = ".i18n-work/quality/$(Get-Date -Format yyyyMMdd-HHmmss)"
node scripts/i18n-quality-sample.mjs screen --out "$run/screen.json"
```

The default scope is the current English UI catalog and all its locale files.
Start with 12 English keys shared by every locale. If a locale lacks any of
those translations, the script draws additional translated keys at random so
each locale has up to 12 items to grade. Missing translations are counted
separately across the whole scope.

Use these options on `screen` to change the scope or cost:

- `--locale de --locale fr` limits the review to those locales.
- `--prefix settings.connections` audits a single feature. Use a fresh draw
  within that feature to check a suspected hotspot.
- `--handoff ../ops/copyedit/2026-11-28-retranslate-keys.json` limits the
  scope to the changed and added keys in that handoff.
- `--size 24` reviews up to 24 translations per locale.
- `--catalogs DIR --context FILE` uses an archived catalog directory containing
  `en.json` and the matching English context file. Use a stable copy if the
  workspace catalogs are being edited during the audit.

## Grade the screen

Use `review` to print the English, translation and any available context for a
single locale:

```powershell
node scripts/i18n-quality-sample.mjs review --in "$run/screen.json" --locale de
```

Record the grades in `screen.json`. Set each locale's `reviewer` to a name or
model and version. For each present translation set `verdict` to `ok` or
`error`. For an error, write a short `note` naming what is wrong. Leave
`missing` verdicts and the packet's other fields alone.

Count wrong meaning, lost instructions, misleading terminology, and grammar
that makes the string hard to use. Check the relevant UI or adjacent fragments
when a label depends on context. Leave correct wording alone even if you
prefer a different phrasing. A translation identical to English still needs a
verdict because product names and some short labels can legitimately match.

## Confirm the highest-ranked locales

```powershell
node scripts/i18n-quality-sample.mjs confirm --in "$run/screen.json" --out "$run/confirm.json"
node scripts/i18n-quality-sample.mjs review --in "$run/confirm.json" --locale de
```

By default the script selects the three highest-ranked locales with strings
left to review and draws up to 36 fresh translations per locale. These exclude
the keys that locale saw in the screen. Use the actual locales listed by
`confirm` in the `review` command and record grades in `confirm.json` using
the same rubric.

The screen ranks by the observed error rate. If more locales tie at the cutoff
than fit the budget, the script names the remaining ties. To check a wider
shortlist, use `--top 5` or pass a specific set with repeated `--locale` flags
and a fresh output path. Draw round two from the same snapshot. If the English,
translation, or English context in scope changed, start a new run or use the
original copies.

## Report and prioritize

```powershell
node scripts/i18n-quality-sample.mjs report --in "$run/confirm.json" --threshold 20
```

Compare the screen with the fresh sample. The overall estimate combines known
screen errors with the estimate for the keys that remained after the screen.
The 95% confidence interval applies to each locale's translated strings in
the chosen scope. A locale whose interval lies above your threshold is a
candidate for comprehensive review. If the interval crosses it, sample more
before making that decision. A small screen can miss a worse locale, and an
overlapping interval leaves the order uncertain. Read the error notes to
identify specific fixes even when an overall rate is low.

Save both graded packets before fixing translations. Report the scope,
reviewer, sample sizes, error counts, intervals and cutoff ties. For a
comparison, use the same scope, size and `--seed` value recorded in the first
packet. Regrading a saved packet compares reviewer judgments on the same
text. Drawing from updated catalogs with a new seed gives a fresh quality
check.

Run the script's focused tests from `ui/` with
`node --test scripts/i18n-quality-sample.test.mjs`.
