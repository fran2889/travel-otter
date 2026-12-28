# Contributing to travel-otter

Thank you for your interest in contributing to travel-otter! This is the primary
contributor guide.

## Issue and PR titles and bodies

Every issue and pull request template under [`.github/`](.github/) follows these
rules. Issue templates for [bugs](.github/ISSUE_TEMPLATE/bug-report.yml) and
[enhancements](.github/ISSUE_TEMPLATE/enhancement.md) live in
`.github/ISSUE_TEMPLATE/`; choose the template that matches the report and fill
in the requested details.

- Reference related issues and pull requests by number, for example `#123`.
  Write `Resolves #123` so the issue closes when the pull request merges. Do not
  point at "previous work" or "remaining changes", and give the context in the
  body instead of naming another document.
- Keep the body short. Stay under roughly 1500 characters for an issue and 1000
  for a pull request; write at length only when the problem is genuinely
  complex. Pasted diagnostics, headings, and the bug form's fixed fields do not
  count.
- In a Markdown template, omit a section that does not apply instead of leaving
  it empty.
- Issue titles start with a capital letter, are imperative and descriptive, and
  carry no Conventional Commits type prefix or trailing period. Example:
  `Add dependency review as a required check`.
- Pull request titles are Conventional Commits; see
  [Pull request process](#pull-request-process).
- Issue templates apply `bug` and `enhancement`; add other labels deliberately.
- Issues state acceptance criteria as plain `-` bullets: what must be true, not
  which file changes. Do not use "CI passes" as an acceptance criterion; the
  required checks are the gate. Do not add Markdown checkbox items (`- [ ]`) to
  an issue body; they belong to a pull request Test Plan, where each box records
  a check that was run.

## Pull request process

1.  **Create a feature branch:** Name branches `type/kebab-case-slug`, 2 to 4
    words, where `type` is a Conventional Commits type (for example `feat`,
    `fix`, `docs`, or `test`). Match the branch prefix to the type in your PR
    title.

    ```bash
    git checkout -b fix/map-cluster-selection
    ```

2.  **Conventional Commits:** We follow the
    [Conventional Commits](https://www.conventionalcommits.org/) specification.
    Husky hooks enforce commit messages, and the `Semantic Pull Request`
    workflow validates PR titles. Pull requests are squash-merged, so write the
    PR title as a Conventional Commit. Example commit message:
    `fix: keep map clusters in sync with the filtered list`.

3.  **Write tests and update docs:** Add or update tests for behavior changes.
    Update [`README.md`](README.md) when the change is user-facing.

4.  **Run the checks:** Run the local equivalents of the
    [CI checks](.github/workflows/ci.yml) before you push:

    ```bash
    npm run check:full
    ```

    `npm run check` runs format, lint, type-check, and unit tests.
    `npm run check:full` adds the workflow, audit, build, coverage, and
    end-to-end checks; it needs `actionlint`, `zizmor`, and `lychee` on `PATH`.

5.  **Submit your PR:** Push your branch and open a Pull Request against the
    `main` branch. Follow the [body template](.github/PULL_REQUEST_TEMPLATE.md)
    and its inline guidance.

## License

By contributing to travel-otter, you agree that your contributions will be
licensed under GPL-3.0-only.
