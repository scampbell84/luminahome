# Lumina Home Versioning Policy

**Rule:** Every change made to Lumina Home — regardless of size — **must** increment the semantic version number and add a classified release note entry before building or shipping.

## Change Classifications

| Type | Pattern | Example Increment | When to Use |
| :--- | :--- | :--- | :--- |
| **Major** (`major`) | `X.0.0` | `4.0.0` → `5.0.0` | Appearance overhauls, architectural shifts, or multiple major new features shipped together. |
| **Feature** (`feature`) | `x.Y.0` | `4.0.0` → `4.1.0` | New features, widgets, screens, settings capabilities, or meaningful app improvements. |
| **Fix** (`fix`) | `x.y.Z` | `4.1.0` → `4.1.1` | Bug fixes, layout/spacing refinements, reliability patches, or minor polish changes. |

## How to Bump Versions

Always use the automated release bumper so `src/constants/version.ts`, `package.json`, and all generated `version.json` files stay strictly synchronized:

```bash
# Minor change or bug fix (x.x.1)
npm run release:fix -- --title "Short summary of fix" --highlight "User-facing fix detail" --detail "Technical or user-facing explanation"

# New feature or app improvement (x.1.x)
npm run release:feature -- --title "Short summary of feature" --highlight "Headline capability" --detail "How it works"

# Major appearance overhaul or multi-feature release (1.x.x)
npm run release:major -- --title "Short summary of major release" --highlight "Headline change" --detail "Detailed overview"
```

You can repeat `--highlight` and `--detail` multiple times, or add `--dry-run` to preview the bump without editing files.

## Automated Build Verification

- Running `npm run build` automatically executes `scripts/generate-version.cjs`, which verifies that `APP_VERSION`, `package.json`, and the top `RELEASE_NOTES` entry (`version` + `changeType`) are in strict sync and increments the build number.
- Run `npm run version:check` anytime to validate version consistency without modifying files.
