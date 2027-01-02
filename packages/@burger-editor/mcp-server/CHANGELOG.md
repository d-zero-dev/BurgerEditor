# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0-alpha.83](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.82...v4.0.0-alpha.83) (2027-01-02)

### Bug Fixes

* **deps:** update [@d-zero](https://github.com/d-zero) runtime ([86d4f9e](https://github.com/d-zero-dev/BurgerEditor/commit/86d4f9ee086154cc705af320fd94898b48764dcc))


# [4.0.0-alpha.82](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.81...v4.0.0-alpha.82) (2026-12-25)

### Bug Fixes

* **deps:** update dependency @modelcontextprotocol/sdk to ^1.32.3 ([fdebfc2](https://github.com/d-zero-dev/BurgerEditor/commit/fdebfc23467d64014057c40d84679855b36c2d68))


# [4.0.0-alpha.81](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.80...v4.0.0-alpha.81) (2026-12-08)

**Note:** Version bump only for package @burger-editor/mcp-server





# [4.0.0-alpha.80](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.79...v4.0.0-alpha.80) (2026-11-28)

**Note:** Version bump only for package @burger-editor/mcp-server





# [4.0.0-alpha.79](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.78...v4.0.0-alpha.79) (2026-11-28)

**Note:** Version bump only for package @burger-editor/mcp-server





# [4.0.0-alpha.78](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.77...v4.0.0-alpha.78) (2026-11-17)

**Note:** Version bump only for package @burger-editor/mcp-server





# [4.0.0-alpha.77](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.76...v4.0.0-alpha.77) (2026-10-13)

### Bug Fixes

- **mcp-server:** declare blocks as a devDependency ([fa84b80](https://github.com/d-zero-dev/BurgerEditor/commit/fa84b804c463510ab6b9751cb51cdf2284ec086d)), closes [#1022](https://github.com/d-zero-dev/BurgerEditor/issues/1022)

### Features

- **mcp-server:** return a disposable handle from run() ([6b2df3a](https://github.com/d-zero-dev/BurgerEditor/commit/6b2df3a6251fae0b61cc34c4c5da5174b8f93537)), closes [#870](https://github.com/d-zero-dev/BurgerEditor/issues/870)

# [4.0.0-alpha.76](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.75...v4.0.0-alpha.76) (2026-10-06)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.75](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.74...v4.0.0-alpha.75) (2026-10-02)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.74](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.73...v4.0.0-alpha.74) (2026-10-01)

### Bug Fixes

- **mcp-server:** fail at startup when --config has no path ([0200164](https://github.com/d-zero-dev/BurgerEditor/commit/02001640dff2c2068bedce080435ad0cbccd8cce))

### Features

- **mcp-server:** add --config option ([27c9836](https://github.com/d-zero-dev/BurgerEditor/commit/27c9836a3ee413ea91b11975c4d00e81087d0841))

# [4.0.0-alpha.73](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.72...v4.0.0-alpha.73) (2026-09-18)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.72](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.71...v4.0.0-alpha.72) (2026-09-02)

### Bug Fixes

- **mcp-server:** clear the startup-capture timer on every exit path ([070e3da](https://github.com/d-zero-dev/BurgerEditor/commit/070e3da2eeeccae326860d2d8ecd947d4d9450d3))
- **mcp-server:** close the Client/Transport pair in v4.spec.ts's fixture ([3b74c4a](https://github.com/d-zero-dev/BurgerEditor/commit/3b74c4a9d701cef9c72fd6bc9bd6967dfa595a34))
- **mcp-server:** forward editor_wait_for_event without misreading its own timeout as local dying ([3cad0fc](https://github.com/d-zero-dev/BurgerEditor/commit/3cad0fc5fd5442c74a662fd615c85fe9bd9041aa))
- **mcp-server:** read local's agent token file and stop caching a failed context load ([b45550e](https://github.com/d-zero-dev/BurgerEditor/commit/b45550e3fc1890091e0b4a35f701e5601b187e42))
- **mcp-server:** stop replaying event history after a wait-for-event safety-net timeout ([529b52e](https://github.com/d-zero-dev/BurgerEditor/commit/529b52e1949bb6967da6bcc93af3efe75aff4b34))
- **mcp-server:** treat any HTTP response from local as authoritative, never as a crash ([e58e824](https://github.com/d-zero-dev/BurgerEditor/commit/e58e8249030cddc14d707cd85d2048d7272cc279))

- feat(mcp-server)!: route agent tools through disk/auto/local mode ([9be9064](https://github.com/d-zero-dev/BurgerEditor/commit/9be9064208f30e4fce5955922a5cb1fb534ebd1f))

### BREAKING CHANGES

- the 21 standalone v4 MCP tools + duplicate_block /
  update_page helpers are replaced by the 28-tool agentTools set from
  @burger-editor/cli (see the cli commit in this same change for the
  tool-level breaking changes). No compatibility guaranteed pre-1.0; v3
  compat tools are unaffected.

# [4.0.0-alpha.71](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.70...v4.0.0-alpha.71) (2026-08-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.70](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.69...v4.0.0-alpha.70) (2026-06-12)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.69](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.68...v4.0.0-alpha.69) (2026-06-12)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.68](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.67...v4.0.0-alpha.68) (2026-06-12)

### Features

- **mcp-server:** explicit startup logging on stderr so host clients can diagnose ([a8cb4d8](https://github.com/d-zero-dev/BurgerEditor/commit/a8cb4d8374598cbf0627ee592dc3ac0d01e96330)), closes [#7](https://github.com/d-zero-dev/BurgerEditor/issues/7)

# [4.0.0-alpha.67](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.66...v4.0.0-alpha.67) (2026-06-11)

### Bug Fixes

- **mcp-server:** cache CliContext across tool calls, plus v4 spec and README update ([5cac27b](https://github.com/d-zero-dev/BurgerEditor/commit/5cac27be381d25462351b8a90527a7ac4b442a1d))

### Features

- **mcp-server:** add v4 tool surface alongside existing v3 tools ([f4af9f5](https://github.com/d-zero-dev/BurgerEditor/commit/f4af9f50ac59f447b11d281f6ff42e8b81ebc874))

# [4.0.0-alpha.66](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.65...v4.0.0-alpha.66) (2026-05-12)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.65](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.64...v4.0.0-alpha.65) (2026-04-08)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.64](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.63...v4.0.0-alpha.64) (2026-03-30)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.63](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.62...v4.0.0-alpha.63) (2026-03-10)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.62](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.61...v4.0.0-alpha.62) (2026-03-10)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.61](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.60...v4.0.0-alpha.61) (2026-02-18)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.60](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.59...v4.0.0-alpha.60) (2026-02-16)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.59](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.58...v4.0.0-alpha.59) (2026-02-12)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.58](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.57...v4.0.0-alpha.58) (2026-02-05)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.57](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.56...v4.0.0-alpha.57) (2026-02-03)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.56](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.55...v4.0.0-alpha.56) (2026-01-23)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.55](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.54...v4.0.0-alpha.55) (2026-01-23)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.54](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.53...v4.0.0-alpha.54) (2026-01-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.53](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.52...v4.0.0-alpha.53) (2026-01-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.52](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.51...v4.0.0-alpha.52) (2026-01-21)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.51](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.50...v4.0.0-alpha.51) (2026-01-16)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.50](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.49...v4.0.0-alpha.50) (2026-01-15)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.49](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.48...v4.0.0-alpha.49) (2026-01-15)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.48](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.47...v4.0.0-alpha.48) (2026-01-08)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.47](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.46...v4.0.0-alpha.47) (2026-01-06)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.46](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.45...v4.0.0-alpha.46) (2026-01-06)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.45](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.44...v4.0.0-alpha.45) (2025-12-26)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.44](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.43...v4.0.0-alpha.44) (2025-12-25)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.43](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.42...v4.0.0-alpha.43) (2025-12-24)

### Bug Fixes

- **mcp-server:** fix vitest import path ([bfae4a5](https://github.com/d-zero-dev/BurgerEditor/commit/bfae4a5118c6409d42b065b3fe54a6ba171d93d0))

# [4.0.0-alpha.42](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.41...v4.0.0-alpha.42) (2025-12-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.34](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.33...v4.0.0-alpha.34) (2025-12-01)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.33](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.32...v4.0.0-alpha.33) (2025-12-01)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.32](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.31...v4.0.0-alpha.32) (2025-12-01)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.31](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.30...v4.0.0-alpha.31) (2025-11-26)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.30](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.29...v4.0.0-alpha.30) (2025-11-13)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.29](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.28...v4.0.0-alpha.29) (2025-10-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.28](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.27...v4.0.0-alpha.28) (2025-10-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.27](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.26...v4.0.0-alpha.27) (2025-10-08)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.26](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.25...v4.0.0-alpha.26) (2025-10-08)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.25](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.24...v4.0.0-alpha.25) (2025-09-19)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.24](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.23...v4.0.0-alpha.24) (2025-09-19)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.23](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.22...v4.0.0-alpha.23) (2025-09-19)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.22](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.21...v4.0.0-alpha.22) (2025-09-19)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.21](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.20...v4.0.0-alpha.21) (2025-09-19)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.20](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.19...v4.0.0-alpha.20) (2025-09-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.19](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.18...v4.0.0-alpha.19) (2025-09-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.18](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.17...v4.0.0-alpha.18) (2025-09-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.17](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.16...v4.0.0-alpha.17) (2025-08-25)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.16](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.15...v4.0.0-alpha.16) (2025-08-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.15](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.14...v4.0.0-alpha.15) (2025-08-22)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.14](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.13...v4.0.0-alpha.14) (2025-08-14)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.13](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.12...v4.0.0-alpha.13) (2025-08-13)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.12](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.11...v4.0.0-alpha.12) (2025-08-08)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.11](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.10...v4.0.0-alpha.11) (2025-08-01)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.10](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.9...v4.0.0-alpha.10) (2025-08-01)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.9](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.8...v4.0.0-alpha.9) (2025-07-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.8](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.7...v4.0.0-alpha.8) (2025-07-11)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.7](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.6...v4.0.0-alpha.7) (2025-07-03)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.6](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.5...v4.0.0-alpha.6) (2025-06-26)

**Note:** Version bump only for package @burger-editor/mcp-server

# [4.0.0-alpha.5](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.4...v4.0.0-alpha.5) (2025-06-26)

### Features

- **mcp-server:** implement Model Context Protocol server ([3d25043](https://github.com/d-zero-dev/BurgerEditor/commit/3d25043c1d5b98d10585fb57582bb89a6fec5aa8))
