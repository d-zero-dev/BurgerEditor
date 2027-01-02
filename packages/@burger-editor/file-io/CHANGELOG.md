# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0-alpha.83](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.82...v4.0.0-alpha.83) (2027-01-02)

### Bug Fixes

* **deps:** update [@d-zero](https://github.com/d-zero) runtime ([86d4f9e](https://github.com/d-zero-dev/BurgerEditor/commit/86d4f9ee086154cc705af320fd94898b48764dcc))


# [4.0.0-alpha.82](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.81...v4.0.0-alpha.82) (2026-12-25)

### Bug Fixes

* **deps:** update dependency prettier to ^3.10.2 ([200b477](https://github.com/d-zero-dev/BurgerEditor/commit/200b4770c8aa5deecaa130a78d4c00b66d57d9e6))
* **deps:** update dependency prettier to ^3.10.3 ([aed2611](https://github.com/d-zero-dev/BurgerEditor/commit/aed2611f1238147fcc72e6dd14afc3a7d89d2e04))
* **file-io:** keep the front matter as written in the file on save ([b3f5ec6](https://github.com/d-zero-dev/BurgerEditor/commit/b3f5ec6761dc27e0ce4c4e59133bc642303f0f68))
* **file-io:** replace pages instead of overwriting them ([183df6d](https://github.com/d-zero-dev/BurgerEditor/commit/183df6db19024ee0d22297257c9e9ee709f55427))
* **file-io:** skip pages with JavaScript front matter in the resolver ([272f7a2](https://github.com/d-zero-dev/BurgerEditor/commit/272f7a298f6ab5c97945ee43dfa23cb94c0f1bf0))

### Features

* **file-io:** read a changed config again and name a config that fails ([bc6a7cb](https://github.com/d-zero-dev/BurgerEditor/commit/bc6a7cb0a7f7ba359c5fd7e271b88d2427f44cb0))
* **file-io:** validate the carousel patterns in resolveConfig ([22185ca](https://github.com/d-zero-dev/BurgerEditor/commit/22185cab1dae9970621063c10e690eff3afe1682))


# [4.0.0-alpha.81](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.80...v4.0.0-alpha.81) (2026-12-08)

**Note:** Version bump only for package @burger-editor/file-io





# [4.0.0-alpha.80](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.79...v4.0.0-alpha.80) (2026-11-28)

**Note:** Version bump only for package @burger-editor/file-io





# [4.0.0-alpha.79](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.78...v4.0.0-alpha.79) (2026-11-28)

**Note:** Version bump only for package @burger-editor/file-io





# [4.0.0-alpha.78](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.77...v4.0.0-alpha.78) (2026-11-17)

### Bug Fixes

* **file-io:** derive the experimental config type from core ([1aa57df](https://github.com/d-zero-dev/BurgerEditor/commit/1aa57dffdf6d01abdb04fdb55c9f061b70472b25))
* **file-io:** drop [@property](https://github.com/property) rules before parsing the stylesheet document ([4a55504](https://github.com/d-zero-dev/BurgerEditor/commit/4a55504225ea2c3dd32069025c3af60d35fb7d62))

### Features

* **file-io:** accept mediaQueries in the config file ([ba945fb](https://github.com/d-zero-dev/BurgerEditor/commit/ba945fb13b36e4fd13fdc854289496ecd2bc6544))


# [4.0.0-alpha.77](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.76...v4.0.0-alpha.77) (2026-10-13)

### Features

- **file-io:** add createStylesheetDocument for scanning CSS with core on Node ([24375d9](https://github.com/d-zero-dev/BurgerEditor/commit/24375d9ddbee86e39c22f6fb7e5bb483b85251ef)), closes [#1015](https://github.com/d-zero-dev/BurgerEditor/issues/1015)

# [4.0.0-alpha.76](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.75...v4.0.0-alpha.76) (2026-10-06)

**Note:** Version bump only for package @burger-editor/file-io

# [4.0.0-alpha.75](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.74...v4.0.0-alpha.75) (2026-10-02)

### Features

- **file-io:** let loadContent skip creating a missing file and saveContent create one ([7f61a66](https://github.com/d-zero-dev/BurgerEditor/commit/7f61a66a51011ca8d1f3c8636bf42a80860eea9a)), closes [#966](https://github.com/d-zero-dev/BurgerEditor/issues/966)

# [4.0.0-alpha.74](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.73...v4.0.0-alpha.74) (2026-10-01)

### Features

- **file-io:** allow naming the config file via configPath or BGE_CONFIG ([19843f9](https://github.com/d-zero-dev/BurgerEditor/commit/19843f95c30bdfab6d037d28a045b842ca4e2a3a))

# [4.0.0-alpha.73](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.72...v4.0.0-alpha.73) (2026-09-18)

**Note:** Version bump only for package @burger-editor/file-io

# [4.0.0-alpha.72](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.71...v4.0.0-alpha.72) (2026-09-02)

- fix(file-io)!: reject page paths that resolve outside documentRoot ([ea45605](https://github.com/d-zero-dev/BurgerEditor/commit/ea456054aa182fc33fe212fc4c010bd6c9ad32d9))

### Features

- **file-io:** add agent config to BurgerEditorConfig ([3cddb98](https://github.com/d-zero-dev/BurgerEditor/commit/3cddb98d4f8f90203bb2a78e089c75355ec512d4))

### BREAKING CHANGES

- resolvePathInput now throws PathOutsideDocumentRootError
  for inputs that would resolve outside documentRoot, where it previously
  returned the escaped path. A `..` that stays inside documentRoot after
  normalization (`foo/../bar.html`) is still accepted.

GHSA-4v47-5hm4-93xf

# [4.0.0-alpha.71](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.70...v4.0.0-alpha.71) (2026-08-11)

**Note:** Version bump only for package @burger-editor/file-io

# [4.0.0-alpha.70](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.69...v4.0.0-alpha.70) (2026-06-12)

**Note:** Version bump only for package @burger-editor/file-io

# [4.0.0-alpha.69](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.68...v4.0.0-alpha.69) (2026-06-12)

**Note:** Version bump only for package @burger-editor/file-io

# [4.0.0-alpha.68](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.67...v4.0.0-alpha.68) (2026-06-12)

- feat(file-io)!: lenient loadResolverState by default, propagate I/O errors ([1e32026](https://github.com/d-zero-dev/BurgerEditor/commit/1e320260bb7c736bebad65b71089219b716f94f9))

### BREAKING CHANGES

- loadResolverState now returns { state, invalid } instead of
  ResolverState directly. Pass { strict: true } to opt back into throw-fast
  behavior (recommended for boot-time validation in the local server).

Migration projects routinely contain legacy redirect stubs or pre-conversion
files without the expected pathKey Front Matter; the previous strict behavior
threw on the first such file and locked the CLI/MCP out of the rest of the
project. Lenient mode collects per-file Front Matter dirt into an invalid
array while preserving the rest.

Details:

- ResolverInvalidEntry reasons: missing-key / invalid-type / empty-path
- fs.readFile I/O errors (EACCES, EBUSY, EIO) propagate in BOTH modes — they
  are operational faults, not dirt, and must not be silently masked
- PathConflictError still throws in both modes (structural ambiguity)
- export new types: LoadResolverStateOptions, LoadResolverStateResult,
  ResolverInvalidEntry
- pin lenient/strict pair and an I/O error propagation regression test
- add NoEditableAreaError candidate-selectors regression test for saveContent
- README documents lenient/strict modes with reason table

# [4.0.0-alpha.67](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.66...v4.0.0-alpha.67) (2026-06-11)

### Bug Fixes

- **file-io:** walk up for config, fix path semantics, lazy DOM, ENOENT race, plus tests + README ([1563147](https://github.com/d-zero-dev/BurgerEditor/commit/156314723991143cd792cd601b13c8028e91d062))

### Features

- **file-io:** add Node-side package for config and page I/O ([da813ae](https://github.com/d-zero-dev/BurgerEditor/commit/da813ae700cb91d46f7ad5e17d2ae7b49747b167))
