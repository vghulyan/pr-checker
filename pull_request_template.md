# Sample pull request template

Copy this to `.github/pull_request_template.md` in your project (or set
`pr.templatePath` in `.prrc.json` to point to wherever you keep it).

`pr` will detect this file and append it to the auto-generated summary.

---

## What does this PR do?

<!-- One or two sentences. -->

## Why is this change needed?

<!-- Context, links to tickets, screenshots if UI. -->

## How was this tested?

- [ ] Unit tests added / updated
- [ ] Manual test in dev environment
- [ ] No tests needed (explain why)

## Checklist

- [ ] Code follows the style of the rest of the project
- [ ] Self-reviewed the diff
- [ ] Added/updated documentation if behaviour changed
- [ ] No secrets, API keys, or debug statements in the diff
- [ ] Considered backwards compatibility / migrations
- [ ] Added a changelog entry if applicable

## Screenshots / screencasts

<!-- For UI changes. -->

## Rollback plan

<!-- How do we revert if this breaks something in production? -->
