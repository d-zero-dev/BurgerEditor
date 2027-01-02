# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0-alpha.83](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.82...v4.0.0-alpha.83) (2027-01-02)

### Bug Fixes

* **deps:** update [@d-zero](https://github.com/d-zero) runtime ([86d4f9e](https://github.com/d-zero-dev/BurgerEditor/commit/86d4f9ee086154cc705af320fd94898b48764dcc))
* **deps:** update dependency @hono/node-server to ^2.2.0 ([901e28e](https://github.com/d-zero-dev/BurgerEditor/commit/901e28efb1406cc252d46846cdac7cb690b188d3))
* **deps:** update dependency @hono/zod-validator to ^0.9.3 ([d86ee35](https://github.com/d-zero-dev/BurgerEditor/commit/d86ee3591de6698a93966fa745caecd74dc6f547))
* **deps:** update dependency @tabler/icons to ^3.62.0 ([f7e6dfd](https://github.com/d-zero-dev/BurgerEditor/commit/f7e6dfd9ee6025bc2cc4572ab67442845230f4a5))
* **deps:** update dependency @tabler/icons to ^3.63.0 ([c2145ec](https://github.com/d-zero-dev/BurgerEditor/commit/c2145ec12aea38a6578a431b1c1bdd41d1f3bb3b))
* **deps:** update dependency @tabler/icons to ^3.64.0 ([2afba33](https://github.com/d-zero-dev/BurgerEditor/commit/2afba3311a4ae98df6329b10c778d8e7359823dd))
* **deps:** update dependency hono to ^5.0.6 ([1ba934e](https://github.com/d-zero-dev/BurgerEditor/commit/1ba934e1a609d6706fd1c152e5c41602f40affbb))
* **deps:** update dependency js-yaml to ^5.6.2 ([8215fba](https://github.com/d-zero-dev/BurgerEditor/commit/8215fba1bdb69baf65f860916286fe02f8ba18d1))
* **deps:** update dependency marked to ^18.4.5 ([4905ca1](https://github.com/d-zero-dev/BurgerEditor/commit/4905ca15ca268270d065026fd24d4de8b3100603))
* update dependency @tabler/icons-react to v3.62.0 ([f45fbc8](https://github.com/d-zero-dev/BurgerEditor/commit/f45fbc8269f59dbc473d4306e8323cc558c54530))
* update dependency @tabler/icons-react to v3.63.0 ([29019a5](https://github.com/d-zero-dev/BurgerEditor/commit/29019a5a4250ec2edc145d180d6cc90824e7671d))
* update dependency @tabler/icons-react to v3.64.0 ([3772cd8](https://github.com/d-zero-dev/BurgerEditor/commit/3772cd8b0906a2e6c8eda07d21a50d366b9b41ff))


# [4.0.0-alpha.82](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.81...v4.0.0-alpha.82) (2026-12-25)

### Bug Fixes

* **blocks:** accept a unitless zero as the radius of the carousel dots ([d28f2aa](https://github.com/d-zero-dev/BurgerEditor/commit/d28f2aa2465c4ed640d3de9f425834ebf4723edb))
* **blocks:** add list indent buttons to the details toolbar ([2d82631](https://github.com/d-zero-dev/BurgerEditor/commit/2d82631d07e28a6b250e50c2a45ec75d3b1f8c46))
* **blocks:** keep the image width and load results with their own image ([2412dc6](https://github.com/d-zero-dev/BurgerEditor/commit/2412dc658855c7f67a4a6c53e5a80c06606affcd))
* **blocks:** keep the img width/height aspect ratio when no ratio is chosen ([a5dc27f](https://github.com/d-zero-dev/BurgerEditor/commit/a5dc27fa584992155ffb33494f6b59e6e6073140))
* **blocks:** read the grid wrap width from the style option ([e7925e6](https://github.com/d-zero-dev/BurgerEditor/commit/e7925e68b445149a36be94d6f681f6870bc17c6a))
* **client:** animate the insertion marker to height auto without measuring it ([8f8b12e](https://github.com/d-zero-dev/BurgerEditor/commit/8f8b12edad441dd5d488830165cd8d4be035b5a8))
* **client:** keep saved and chosen values in the block options dialog ([05fe69e](https://github.com/d-zero-dev/BurgerEditor/commit/05fe69e06ab3dd082ba19af1ea11390f014de974))
* **client:** keep the date strings the editor gets and drop the json original ([7d61c59](https://github.com/d-zero-dev/BurgerEditor/commit/7d61c5934240a4d4133b4d6a060b2398cf02356a))
* **client:** use the local date and the written date in date fields ([9803af4](https://github.com/d-zero-dev/BurgerEditor/commit/9803af4b4226a34aa83de7e627fabe4a81373c4b))
* **cli:** issue readToken for the content that was written ([feb161f](https://github.com/d-zero-dev/BurgerEditor/commit/feb161f870466e9519ba0f6945c47fcfac3ffa9e))
* **cli:** list the wrap width as a style axis ([8a0fcd0](https://github.com/d-zero-dev/BurgerEditor/commit/8a0fcd0fa6bba092c9e5b75d4e530964ef26ea6d))
* **cli:** pass itemOptions to the saves of the agent tools ([e9896ef](https://github.com/d-zero-dev/BurgerEditor/commit/e9896ef8ed56d5b0f24672d27a71bf4f5eccb8b8))
* **core:** merge the template values before render normalizes an item ([c16915f](https://github.com/d-zero-dev/BurgerEditor/commit/c16915f27196918f0ab163f0067c43a17561549c))
* **core:** read and write front matter yaml as written ([63d972f](https://github.com/d-zero-dev/BurgerEditor/commit/63d972f85a541b5e71f1649edbb1238e1b303c49))
* **core:** refuse JavaScript front matter instead of running it ([29a6a2f](https://github.com/d-zero-dev/BurgerEditor/commit/29a6a2f4adc281654e35fd153bee026832cb5717))
* **core:** save the grid wrap width as a style option ([f6b1dce](https://github.com/d-zero-dev/BurgerEditor/commit/f6b1dce372e0a8905514ba1fea30e4848bee06af))
* **custom-element:** keep Tab and Shift+Tab from rewriting lists in the WYSIWYG ([b2d9d42](https://github.com/d-zero-dev/BurgerEditor/commit/b2d9d42271698c62d0b1b9e4b9a72626ee403b06))
* **deps:** update dependency @hono/node-server to ^2.1.13 ([03f8544](https://github.com/d-zero-dev/BurgerEditor/commit/03f854408a1f0ade426830837861cc55fe4eac32))
* **deps:** update dependency @modelcontextprotocol/sdk to ^1.32.3 ([fdebfc2](https://github.com/d-zero-dev/BurgerEditor/commit/fdebfc23467d64014057c40d84679855b36c2d68))
* **deps:** update dependency @tabler/icons to ^3.55.0 ([289a7ad](https://github.com/d-zero-dev/BurgerEditor/commit/289a7ad2ce5c4e0cd13715d53c0c9385d34866b6))
* **deps:** update dependency @tabler/icons to ^3.56.0 ([395267d](https://github.com/d-zero-dev/BurgerEditor/commit/395267ddb9e7c0447f773c5f9c6d85e1bf291369))
* **deps:** update dependency @tabler/icons to ^3.57.0 ([61cfb53](https://github.com/d-zero-dev/BurgerEditor/commit/61cfb53c9c825cecd31afee7cfb8b7bcd971bbb0))
* **deps:** update dependency @tabler/icons to ^3.58.0 ([743cfb2](https://github.com/d-zero-dev/BurgerEditor/commit/743cfb23559dfe41ce728b6134cd1906d1a0e9d2))
* **deps:** update dependency @tabler/icons to ^3.59.0 ([648a7af](https://github.com/d-zero-dev/BurgerEditor/commit/648a7afdb9dc90fcd4951b7cb96324a50a43ab4b))
* **deps:** update dependency @tabler/icons to ^3.60.0 ([309060a](https://github.com/d-zero-dev/BurgerEditor/commit/309060a75b48905fbb946ca1984e4bb3d95e8049))
* **deps:** update dependency @tabler/icons to ^3.61.0 ([e26f35f](https://github.com/d-zero-dev/BurgerEditor/commit/e26f35ff04737f1a029dd9386c540f7ba5df51e9))
* **deps:** update dependency hono to ^5.0.2 ([b8911fa](https://github.com/d-zero-dev/BurgerEditor/commit/b8911fadeb0b3e9926f3b2e4de1fa58aef60f82c))
* **deps:** update dependency hono to ^5.0.5 ([5282ecd](https://github.com/d-zero-dev/BurgerEditor/commit/5282ecda19438cc537c5490f9308851b1cb274a7))
* **deps:** update dependency hono to v5 ([8cccdf7](https://github.com/d-zero-dev/BurgerEditor/commit/8cccdf767348aba1a753188ec42cab3785940e48))
* **deps:** update dependency js-yaml to ^5.6.0 ([141edf1](https://github.com/d-zero-dev/BurgerEditor/commit/141edf1df7f7ff0f63d71373c6ad088e613b839c))
* **deps:** update dependency js-yaml to ^5.6.1 ([7e18695](https://github.com/d-zero-dev/BurgerEditor/commit/7e1869517fe886897fc505c0ec677a39b2ac816d))
* **deps:** update dependency marked to ^18.4.2 ([c62ab53](https://github.com/d-zero-dev/BurgerEditor/commit/c62ab539fbf7d99519e011c12a40aa75b55f258b))
* **deps:** update dependency marked to ^18.4.4 ([91208d7](https://github.com/d-zero-dev/BurgerEditor/commit/91208d76e83d66fae66a3e73ef922100e8ca15e9))
* **deps:** update dependency prettier to ^3.10.2 ([200b477](https://github.com/d-zero-dev/BurgerEditor/commit/200b4770c8aa5deecaa130a78d4c00b66d57d9e6))
* **deps:** update dependency prettier to ^3.10.3 ([aed2611](https://github.com/d-zero-dev/BurgerEditor/commit/aed2611f1238147fcc72e6dd14afc3a7d89d2e04))
* **deps:** update dependency react-error-boundary to ^6.1.7 ([9776290](https://github.com/d-zero-dev/BurgerEditor/commit/97762906574aa0553588bc647f2c79b185436ac3))
* **deps:** update dependency ws to ^8.23.2 ([a94f8a1](https://github.com/d-zero-dev/BurgerEditor/commit/a94f8a1aa09e91c0ebfc5d506bdfbcbf5b6e0ce3))
* **deps:** update dependency ws to ^8.23.3 ([3589f41](https://github.com/d-zero-dev/BurgerEditor/commit/3589f4119b6656b2decb018e621ec72f6fde4ca8))
* **deps:** update dependency ws to ^8.23.4 ([4a5685e](https://github.com/d-zero-dev/BurgerEditor/commit/4a5685e610dfedbfa7e04f4371c198410509031c))
* **deps:** update hono-zod ([26d555f](https://github.com/d-zero-dev/BurgerEditor/commit/26d555f49f6355cffc56bbad270414ea5c3ed150))
* **deps:** update hono-zod ([2bc0238](https://github.com/d-zero-dev/BurgerEditor/commit/2bc02382a92675550eae8d27b7cc0adb467637a1))
* **deps:** update tiptap monorepo to ^3.35.2 ([b05adb4](https://github.com/d-zero-dev/BurgerEditor/commit/b05adb46c417a0cb29521dbac6aca812ff97e361))
* **deps:** update tiptap monorepo to ^3.35.3 ([41ae845](https://github.com/d-zero-dev/BurgerEditor/commit/41ae845b227fe914a28ec44b4782f392afca906f))
* **file-io:** keep the front matter as written in the file on save ([b3f5ec6](https://github.com/d-zero-dev/BurgerEditor/commit/b3f5ec6761dc27e0ce4c4e59133bc642303f0f68))
* **file-io:** replace pages instead of overwriting them ([183df6d](https://github.com/d-zero-dev/BurgerEditor/commit/183df6db19024ee0d22297257c9e9ee709f55427))
* **file-io:** skip pages with JavaScript front matter in the resolver ([272f7a2](https://github.com/d-zero-dev/BurgerEditor/commit/272f7a298f6ab5c97945ee43dfa23cb94c0f1bf0))
* **github:** fail ci-ok unless every job it needs succeeded ([d1f2603](https://github.com/d-zero-dev/BurgerEditor/commit/d1f2603732abc85da666d0f6cb89d7570f19d02a)), closes [d-zero-dev/kamado#633](https://github.com/d-zero-dev/kamado/issues/633)
* **github:** set up Node without a local action in the release workflows ([12bbe16](https://github.com/d-zero-dev/BurgerEditor/commit/12bbe1601268fb42dd0a83aabf4cf35f02cc171a))
* **inspector:** show the container word in matched lines ([8dfb0c9](https://github.com/d-zero-dev/BurgerEditor/commit/8dfb0c96398321c426d530b4c48bd20bcfd36174))
* **local:** answer 422 with the reason for JavaScript front matter ([ebc6433](https://github.com/d-zero-dev/BurgerEditor/commit/ebc6433a50d05374c4b46aa1a80c4fbcb57096a2))
* **local:** save the front matter as written in the file ([3703b9b](https://github.com/d-zero-dev/BurgerEditor/commit/3703b9bc04cf160086c11f2c4ad510730f4979c3))
* **local:** stop mistaking its own save for an external change ([62364ce](https://github.com/d-zero-dev/BurgerEditor/commit/62364cee7338179ae6eb752e840d93583f4a072b))
* **repo:** include the Playwright version in the local Docker image tag ([1755f0b](https://github.com/d-zero-dev/BurgerEditor/commit/1755f0b64d32923b7e9bcfa79087712061166989))
* **repo:** use the monorepo's age gate in the packed install check ([7467ad9](https://github.com/d-zero-dev/BurgerEditor/commit/7467ad9d26b8fabde644adf5b1d8b018beb9c49c))
* update dependency @tabler/icons-react to v3.55.0 ([be67cf2](https://github.com/d-zero-dev/BurgerEditor/commit/be67cf2d8b000cb8b78bd89dfdea72fd4c9329a4))
* update dependency @tabler/icons-react to v3.56.0 ([b24cfe3](https://github.com/d-zero-dev/BurgerEditor/commit/b24cfe3380d0bd2271ef2ae62dddf397774a0421))
* update dependency @tabler/icons-react to v3.57.0 ([ae3c6ae](https://github.com/d-zero-dev/BurgerEditor/commit/ae3c6ae864614ab93e68e55714fbc279f3ead8be))
* update dependency @tabler/icons-react to v3.58.0 ([60c77a5](https://github.com/d-zero-dev/BurgerEditor/commit/60c77a5ba314ab0d1faff292778b685dcbccc9ec))
* update dependency @tabler/icons-react to v3.59.0 ([4eff78c](https://github.com/d-zero-dev/BurgerEditor/commit/4eff78cceeaf639ddbab061a974d9246f0ab40bb))
* update dependency @tabler/icons-react to v3.60.0 ([ef79c30](https://github.com/d-zero-dev/BurgerEditor/commit/ef79c30f0af582a41d1831ad297e473913f15e85))
* update dependency @tabler/icons-react to v3.61.0 ([2b310eb](https://github.com/d-zero-dev/BurgerEditor/commit/2b310ebc36a7dac7b14ec7ca90a6d197c31f1eb2))

### Features

* **blocks:** name the image tabs and let their panel take focus ([b35a2fe](https://github.com/d-zero-dev/BurgerEditor/commit/b35a2fe7be8bb7f2fb2162d52624fb8c006a4526))
* **blocks:** resolve the carousel pattern list ([a2d2c36](https://github.com/d-zero-dev/BurgerEditor/commit/a2d2c3666ff6d059de728318e6f1415d4caaa1cb))
* **blocks:** save the carousel settings as the CarouselProps of its pattern ([232ce77](https://github.com/d-zero-dev/BurgerEditor/commit/232ce77be92da4c3a647e1d279c9f9c8b063fb23))
* **build:** add Vite and esbuild plugins that build the public-page runtime ([d07d1c0](https://github.com/d-zero-dev/BurgerEditor/commit/d07d1c0293212ec28c3ef5a60ec81f70905fc7d7))
* **client:** delegate tab keyboard movement to focusgroup ([3ade0b3](https://github.com/d-zero-dev/BurgerEditor/commit/3ade0b3676f8ea1c918d833cbbc15f9011798528))
* **core:** add the carousel pattern config types ([5d8fc7c](https://github.com/d-zero-dev/BurgerEditor/commit/5d8fc7cc2dfc07cac268baa83b84cec3fcf15062))
* **custom-element:** make the WYSIWYG toolbar a single tab stop ([9d52110](https://github.com/d-zero-dev/BurgerEditor/commit/9d52110f00a97648020c91212a408f50e7e83300))
* **file-io:** read a changed config again and name a config that fails ([bc6a7cb](https://github.com/d-zero-dev/BurgerEditor/commit/bc6a7cb0a7f7ba359c5fd7e271b88d2427f44cb0))
* **file-io:** validate the carousel patterns in resolveConfig ([22185ca](https://github.com/d-zero-dev/BurgerEditor/commit/22185cab1dae9970621063c10e690eff3afe1682))
* **frozen-patty:** read a field as written with the string type ([db7bb2b](https://github.com/d-zero-dev/BurgerEditor/commit/db7bb2b067b1d4a41d2de74a5281e880d958f072))
* **local:** send the resolved carousel patterns in /config.json ([fb1e246](https://github.com/d-zero-dev/BurgerEditor/commit/fb1e2466a2f8f02d08200a7c6427854f963e3192))
* **runtime:** remove block structures later put into items ([83f4001](https://github.com/d-zero-dev/BurgerEditor/commit/83f4001dd6417121f843ce89bb0ffb9a887efc98))
* **runtime:** run each carousel with its saved pattern behind one runtime handle ([62b9af2](https://github.com/d-zero-dev/BurgerEditor/commit/62b9af2b1db6859e98d2a099cf87fca4a86b81a8))


# [4.0.0-alpha.81](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.80...v4.0.0-alpha.81) (2026-12-08)

### Bug Fixes

* **deps:** update dependency @tabler/icons to ^3.53.0 ([acf7ba8](https://github.com/d-zero-dev/BurgerEditor/commit/acf7ba88c3004a1535e0a1a59ffb6744c126c072))
* **deps:** update dependency hono to ^4.13.23 ([d71471e](https://github.com/d-zero-dev/BurgerEditor/commit/d71471ec070a02e7652a1a0922187810cdfd2ec5))
* **deps:** update dependency marked to ^18.4.0 ([d72ef26](https://github.com/d-zero-dev/BurgerEditor/commit/d72ef26f781c26272ce6e4554403ed4ed1056330))
* **deps:** update dependency marked to v18 ([6c2c0dc](https://github.com/d-zero-dev/BurgerEditor/commit/6c2c0dc06e55885aa4aff7095294ea3e1c9a525d))
* **deps:** update dependency ws to ^8.23.1 ([5982bd1](https://github.com/d-zero-dev/BurgerEditor/commit/5982bd1abd704cd524e3568326b8a4fa582f3097))
* **deps:** update tiptap monorepo to ^3.35.1 ([a3609e1](https://github.com/d-zero-dev/BurgerEditor/commit/a3609e1abce2e05f7cec441722aca373573f70ba))
* **github:** make full-ci-ok read the result of every job of the run ([1413c67](https://github.com/d-zero-dev/BurgerEditor/commit/1413c671f61b3314bd64bfdf185ba9aafdec73d6))
* **github:** run the lines step of the Nightly without the Yarn 1 option ([24218a1](https://github.com/d-zero-dev/BurgerEditor/commit/24218a1e75c69c317530b2a8ab05e1789e9846af))
* update dependency @tabler/icons-react to v3.53.0 ([4b87225](https://github.com/d-zero-dev/BurgerEditor/commit/4b87225e6f6307066ff863330ece284e23083897))


# [4.0.0-alpha.80](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.79...v4.0.0-alpha.80) (2026-11-28)

### Bug Fixes

* **deps:** drop the unused semver from core and migrator ([7bedfc8](https://github.com/d-zero-dev/BurgerEditor/commit/7bedfc8d6dc8c1e5b6e24631d338607a36c57aa6)), closes [#1240](https://github.com/d-zero-dev/BurgerEditor/issues/1240)


# [4.0.0-alpha.79](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.78...v4.0.0-alpha.79) (2026-11-28)

### Bug Fixes

* **github:** raise markuplint and its packages in one pull request ([e98d573](https://github.com/d-zero-dev/BurgerEditor/commit/e98d5730e1ff9502d0d009b85a6666acbe6bc5f0))
* **repo:** install Corepack from npm where the Node has none ([f30312b](https://github.com/d-zero-dev/BurgerEditor/commit/f30312bf93e4cc894f7b9156414f84259e89b4c9))


# [4.0.0-alpha.78](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.77...v4.0.0-alpha.78) (2026-11-17)

* feat(blocks)!: fill empty source media and store carousel images as image lists ([2f68aef](https://github.com/d-zero-dev/BurgerEditor/commit/2f68aef1a8e61c45ba96e05a8a3ba32f7743fc71)), closes [#1056](https://github.com/d-zero-dev/BurgerEditor/issues/1056)
* feat(core)!: let items normalize their data before every write ([2e51b9b](https://github.com/d-zero-dev/BurgerEditor/commit/2e51b9b3a071564cb382a759d875dbd10507019b))
* feat(frozen-patty)!: read nested lists back as arrays of arrays ([dcb6817](https://github.com/d-zero-dev/BurgerEditor/commit/dcb6817179d87ddee4f66eab73ea840fa32101d2))

### Bug Fixes

* **blocks:** apply align-items: baseline to the inline container's baseline option ([90a58f2](https://github.com/d-zero-dev/BurgerEditor/commit/90a58f2e073bc64512914419d1ce0c72ab78d512))
* **blocks:** make the carousel reachable and its controls legible ([503539a](https://github.com/d-zero-dev/BurgerEditor/commit/503539afb4aa2dea248e36a0f6dec24d73e3289c)), closes [#1055](https://github.com/d-zero-dev/BurgerEditor/issues/1055)
* **blocks:** name native carousel dots without the runtime ([56b7085](https://github.com/d-zero-dev/BurgerEditor/commit/56b70855f819227ec4eb986f273d4281e40b4b78)), closes [#1055](https://github.com/d-zero-dev/BurgerEditor/issues/1055)
* **blocks:** refuse unnamed link images and carousel slides on every write path ([13b0a02](https://github.com/d-zero-dev/BurgerEditor/commit/13b0a0281f4195b393580989c2f2aa86a5c7a897))
* **blocks:** require alt for linked images and a name for every carousel slide ([dbf4fe8](https://github.com/d-zero-dev/BurgerEditor/commit/dbf4fe8d86b874c8c45e40ce0b0c21fd5d86cdec))
* **blocks:** stack grid groups that have nine or more items ([8ae3df8](https://github.com/d-zero-dev/BurgerEditor/commit/8ae3df813f2fb541b48ea8a9f3d830a307d73db3))
* **blocks:** store the carousel per-view only as --per-view ([04aab59](https://github.com/d-zero-dev/BurgerEditor/commit/04aab5938ddd30bd671ceceae2c9d25e244da66a)), closes [#1055](https://github.com/d-zero-dev/BurgerEditor/issues/1055)
* **client:** align item overlay anchors with resolved items ([cc7381d](https://github.com/d-zero-dev/BurgerEditor/commit/cc7381dae0729186082fe9ef763df8e605892546))
* **client:** dismiss block menu tooltips with Esc via hint popovers ([309e359](https://github.com/d-zero-dev/BurgerEditor/commit/309e35987714db3a9f3756956dc924985ee20910)), closes [#1107](https://github.com/d-zero-dev/BurgerEditor/issues/1107)
* **client:** follow hovered blocks with CSS anchor positioning ([80b2398](https://github.com/d-zero-dev/BurgerEditor/commit/80b23988ace635982eef7063b85057b7aec7a8f7)), closes [#1105](https://github.com/d-zero-dev/BurgerEditor/issues/1105)
* **client:** give column count range an accessible name ([968142a](https://github.com/d-zero-dev/BurgerEditor/commit/968142ad02d2b5688db954540120bebfbc64783b)), closes [#1109](https://github.com/d-zero-dev/BurgerEditor/issues/1109)
* **client:** hide catalog SVG from accessible name ([9313acd](https://github.com/d-zero-dev/BurgerEditor/commit/9313acda133a30f95e4aa2675accb3f1b8d5e7f7)), closes [#1103](https://github.com/d-zero-dev/BurgerEditor/issues/1103)
* **client:** satisfy Item.getInstance mock return type in test ([f7344b0](https://github.com/d-zero-dev/BurgerEditor/commit/f7344b0b09b5c2a58c2a86aae7644759186db67c))
* **client:** style WYSIWYG toolbar button tooltips ([b028d0e](https://github.com/d-zero-dev/BurgerEditor/commit/b028d0e19bddfde3582f529fed022cc385de2f33))
* **client:** use View Transitions for block move swap ([0337fdc](https://github.com/d-zero-dev/BurgerEditor/commit/0337fdc3dadfd8b117776a8b93f61ffbba15970c))
* **cli:** refuse agent writes that leave a link image or a carousel slide unnamed ([3c3edb3](https://github.com/d-zero-dev/BurgerEditor/commit/3c3edb34d8f20b51316a250a684e062a7bc49f5b))
* **core:** parse values in an inert document before sanitizing them ([51f698a](https://github.com/d-zero-dev/BurgerEditor/commit/51f698aea01cc47f4d0e61884aa8209a3e1df55a))
* **css:** resolve the package from CSS imports and ship the docs ([1a5713f](https://github.com/d-zero-dev/BurgerEditor/commit/1a5713f325a6497977ed10666b1cbc374265af0f))
* **custom-element:** name WYSIWYG toolbar controls for assistive tech ([868adab](https://github.com/d-zero-dev/BurgerEditor/commit/868adab96940ed44348ddd82a99b4cede160b975)), closes [#1101](https://github.com/d-zero-dev/BurgerEditor/issues/1101)
* **file-io:** derive the experimental config type from core ([1aa57df](https://github.com/d-zero-dev/BurgerEditor/commit/1aa57dffdf6d01abdb04fdb55c9f061b70472b25))
* **file-io:** drop [@property](https://github.com/property) rules before parsing the stylesheet document ([4a55504](https://github.com/d-zero-dev/BurgerEditor/commit/4a55504225ea2c3dd32069025c3af60d35fb7d62))
* **frozen-patty:** read unset <source> attributes as null ([19400d2](https://github.com/d-zero-dev/BurgerEditor/commit/19400d2b3ee5c6f64c9dae6f2e80ab04b718e114))
* **frozen-patty:** sanitize HTML in an inert document until it settles ([e0c7d2d](https://github.com/d-zero-dev/BurgerEditor/commit/e0c7d2d1c7c2ea6bd9cc68469d894cf327747cfc)), closes [#x09](https://github.com/d-zero-dev/BurgerEditor/issues/x09)
* **frozen-patty:** write the command attribute of a button in the Node.js DOM ([cee277b](https://github.com/d-zero-dev/BurgerEditor/commit/cee277b4598ffe972dc9d94d00f9dbe92006b4f5))
* **github:** check the form of the version in the publish workflow of the current line ([eccb39a](https://github.com/d-zero-dev/BurgerEditor/commit/eccb39abba7f940322dbfb0d23d71c902e38b3da))
* **local:** check update-item ops before relaying them to a tab ([39603fa](https://github.com/d-zero-dev/BurgerEditor/commit/39603faf5af51ea740efb33c9c97ae13a32f68a1))
* **repo:** apply the entries of files in order and read braces, classes and directories ([4c5bfab](https://github.com/d-zero-dev/BurgerEditor/commit/4c5bfab5ffc9076b9a7191a0e92cdfecfc302485))
* **repo:** count the files that a glob or a negated entry of files ships ([f79b7ae](https://github.com/d-zero-dev/BurgerEditor/commit/f79b7ae47477b0247b60a659ef421d9fa15c79e1))
* **repo:** name the possible causes in the warning and in the hook message ([63c79e7](https://github.com/d-zero-dev/BurgerEditor/commit/63c79e7476fa4cbfa29f162b05069873341b3e41))
* **repo:** say why the pre-commit hook refuses when node cannot run ([f032209](https://github.com/d-zero-dev/BurgerEditor/commit/f032209e2bbf58f4513b10e4e2b1af59360e1d33))
* **repo:** warn when a change that reaches users cannot be placed in the history ([42c0188](https://github.com/d-zero-dev/BurgerEditor/commit/42c01888b83e793531084ac3662eccec30c5ad28))
* **runtime:** harden the carousel runtime after review ([600e18c](https://github.com/d-zero-dev/BurgerEditor/commit/600e18c53cba2edf1dc3395e0495696ae249c443))
* **runtime:** keep carousel dots named and pause autoplay behind popups ([0121ed7](https://github.com/d-zero-dev/BurgerEditor/commit/0121ed7e0ca46dbcd742b271be3451c87216d0c0))
* **runtime:** make only the fade carousel a live region ([58e76bc](https://github.com/d-zero-dev/BurgerEditor/commit/58e76bc9156071bc20d4434bd6e44e9a04552195))
* **runtime:** name carousel parts from authored content ([fa95742](https://github.com/d-zero-dev/BurgerEditor/commit/fa95742fa24927b6b55bd1324106eb66346cbd5f))
* **storybook:** load the mock engine without vitest ([8952196](https://github.com/d-zero-dev/BurgerEditor/commit/895219691fce2042bb2984a99ffcc1499b01c0d0)), closes [#1058](https://github.com/d-zero-dev/BurgerEditor/issues/1058)

### Features

* **blocks:** add shared style variables for the carousel arrows and dots ([a3ef645](https://github.com/d-zero-dev/BurgerEditor/commit/a3ef645b28ee03ee7e8a7fb67f7e39b59bc94677))
* **blocks:** add the carousel item ([16cb692](https://github.com/d-zero-dev/BurgerEditor/commit/16cb6925c5677874f468ff9289e426aa6ecaa406))
* **blocks:** lay out the carousel with CSS scroll snap ([9d4091e](https://github.com/d-zero-dev/BurgerEditor/commit/9d4091e08c4dc4b91eccb503b2db41adaef6a045)), closes [#1055](https://github.com/d-zero-dev/BurgerEditor/issues/1055)
* **client:** add a vitest-free mock engine export ([000f1b1](https://github.com/d-zero-dev/BurgerEditor/commit/000f1b103ed59c2599b2922c0b950d8aa8c31a4a)), closes [#1058](https://github.com/d-zero-dev/BurgerEditor/issues/1058)
* **client:** add onBlur to TextField and describedBy to SelectField ([313da26](https://github.com/d-zero-dev/BurgerEditor/commit/313da2692255806bc3b7d41b32858e27ed8f902c))
* **client:** add ThumbnailButton and slide list styles ([c54e755](https://github.com/d-zero-dev/BurgerEditor/commit/c54e755cd8ebdd1c3693292878516f262d8e25b9))
* **client:** fold front matter with details and summary ([54639c4](https://github.com/d-zero-dev/BurgerEditor/commit/54639c4c7a126d9aff7967e9150a2618b0681247))
* **client:** let TextField mark a field as required for assistive technology ([38f4a7f](https://github.com/d-zero-dev/BurgerEditor/commit/38f4a7fa5328a3b3f7bb5803d4d2d33afc87d0b8))
* **cli:** normalize item data on agent writes to disk ([3ae48a1](https://github.com/d-zero-dev/BurgerEditor/commit/3ae48a19cae6fe339f73b7d0b6a34920c9eec7ba)), closes [#1056](https://github.com/d-zero-dev/BurgerEditor/issues/1056)
* **core:** add validateItemData to refuse saves an item must not accept ([421534d](https://github.com/d-zero-dev/BurgerEditor/commit/421534ddaa00df17f45aff353d81e29f7d988f47))
* **file-io:** accept mediaQueries in the config file ([ba945fb](https://github.com/d-zero-dev/BurgerEditor/commit/ba945fb13b36e4fd13fdc854289496ecd2bc6544))
* **frozen-patty:** convert custom property values read with style() ([3bc1aea](https://github.com/d-zero-dev/BurgerEditor/commit/3bc1aea3f1176717132ed69c965d91208396b77e))
* **local:** draw the front matter marker with empty alt text ([3b6ead7](https://github.com/d-zero-dev/BurgerEditor/commit/3b6ead7c24e9cf27d161a95e360ecf340898d293))
* **local:** keep tabs, saves and agent relays on the content on disk ([4e1efb2](https://github.com/d-zero-dev/BurgerEditor/commit/4e1efb25faf339d5929b8a8c0c12991f292afd7f)), closes [#content-hash](https://github.com/d-zero-dev/BurgerEditor/issues/content-hash)
* **runtime:** add the carousel runtime ([7aebc79](https://github.com/d-zero-dev/BurgerEditor/commit/7aebc79a4e37c52cb3f4a48f5afd669658f134ad)), closes [#1054](https://github.com/d-zero-dev/BurgerEditor/issues/1054)
* **runtime:** follow the carousel CSS for the slides per view and the arrow glyphs ([46786f0](https://github.com/d-zero-dev/BurgerEditor/commit/46786f088ef846ef7bb4f1dfc2733ac9620b75f9))
* **storybook:** add the published carousel story ([715c88d](https://github.com/d-zero-dev/BurgerEditor/commit/715c88d06e9e52441b61213929f7897c281a2c16))
* **storybook:** add the ThumbnailButton story ([a81f322](https://github.com/d-zero-dev/BurgerEditor/commit/a81f32247717815b238c1f78a25e38d4d8714a87))
* **storybook:** derive the carousel story data through toItemData ([b3e2c86](https://github.com/d-zero-dev/BurgerEditor/commit/b3e2c86e1e53edd0408afc85f0917a946ca90053))
* **storybook:** pass per-slide image arrays to the carousel and add a TextField onBlur story ([7346bb7](https://github.com/d-zero-dev/BurgerEditor/commit/7346bb75aa14a0a782da5c7b869497954372f27e))
* **storybook:** pass the carousel slide labels in the story ([90adfaa](https://github.com/d-zero-dev/BurgerEditor/commit/90adfaa09b6ef6abb380ef6657af83fbca12c873))
* **storybook:** show why the carousel story is rejected and add a required TextField story ([170e51a](https://github.com/d-zero-dev/BurgerEditor/commit/170e51a0c62d5ab3f9c7c93f72e51d7f9eebd0db))
* **storybook:** switch the carousel slide wrapper, caption and alt ([7c3f609](https://github.com/d-zero-dev/BurgerEditor/commit/7c3f609afcec3e410454cd452e966236463bb222))

### BREAKING CHANGES

* the carousel template and data shape changed (image keys are
  arrays of arrays; the sp* keys are gone). Saved carousels in the old sp-* shape
  are not read back; the carousel was still in development and none exist.

  Behavior change: saved HTML of image and carousel puts the configured media
  query on every <source> instead of media="" (pages that already have one get it
  on their next save). Carousel specs were rewritten to the new data shape and
  three were renamed to match: "SP画像のないスライドは spPath が null のまま往復する"
  -> "SP画像の無いスライドは、名前が無ければ確定できない"; "名前のある SP画像のない
  スライドは spPath が null のまま往復する" -> "名前のある SP画像の無いスライドは、
  画像の配列が 1 枚のまま往復する"; "保存済みHTMLの読み戻しで空文字・0になるSPの値は
  null に揃える" -> "読み戻しで空の配列やスカラーになった画像の値は、画像ごとの配列に
  そろえる". The carousel editor spec that edits the media query now picks "Other"
  first.
* the values of ItemData are ItemDataValue, which allows arrays
  of arrays (nested lists read back by frozen-patty). Code that narrowed item
  values to flat arrays may need a type update.

  Behavior change: render() fills required config keys that options.config sets
  to undefined with their empty defaults (before: they stayed undefined).
* toJSON() returns arrays of arrays for fields inside nested lists
  (depth 0 and 1 are unchanged). PrimitiveData is now recursive and the values of
  FrozenPattyFlattenData are PrimitiveData.


# [4.0.0-alpha.77](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.76...v4.0.0-alpha.77) (2026-10-13)

### Bug Fixes

- **client:** track images in the editable-area iframe and dispose menu resources via a stack ([1ec699c](https://github.com/d-zero-dev/BurgerEditor/commit/1ec699c74b8c08ebfbb79ee31b819b360e947086)), closes [#873](https://github.com/d-zero-dev/BurgerEditor/issues/873)
- **core:** restore style options whose names contain digits ([9a08fea](https://github.com/d-zero-dev/BurgerEditor/commit/9a08fea70447185ab0391eae5d95c6266ac12e02)), closes [#1016](https://github.com/d-zero-dev/BurgerEditor/issues/1016)
- **custom-element:** make the h1 toolbar button apply a level 1 heading ([07c2c83](https://github.com/d-zero-dev/BurgerEditor/commit/07c2c831aa93dc0174cb37797ee0b462faa75ffb)), closes [#1012](https://github.com/d-zero-dev/BurgerEditor/issues/1012)
- **custom-element:** sync html mode button aria-pressed on structure change ([1d77f44](https://github.com/d-zero-dev/BurgerEditor/commit/1d77f44f6415104d0d39b4ecebef9968e7cd56a1)), closes [#828](https://github.com/d-zero-dev/BurgerEditor/issues/828)
- **inspector:** sort html-file-scanner results by file path ([213c6eb](https://github.com/d-zero-dev/BurgerEditor/commit/213c6eb8d837364405e3c3d39ff68056a5e4b563))
- **local:** clean up after a failed boot and report failed shutdowns ([d99f8d0](https://github.com/d-zero-dev/BurgerEditor/commit/d99f8d0639c67d17d50c55786d6a220584cda2af)), closes [#1000](https://github.com/d-zero-dev/BurgerEditor/issues/1000)
- **local:** keep route types nameable under zod 4.6 declaration emit ([d813b1d](https://github.com/d-zero-dev/BurgerEditor/commit/d813b1dd287d0fee72424dae61588daf2ab885ec))
- **mcp-server:** declare blocks as a devDependency ([fa84b80](https://github.com/d-zero-dev/BurgerEditor/commit/fa84b804c463510ab6b9751cb51cdf2284ec086d)), closes [#1022](https://github.com/d-zero-dev/BurgerEditor/issues/1022)
- **migrator:** drop the unused dependency on blocks ([5157278](https://github.com/d-zero-dev/BurgerEditor/commit/5157278dae92b57493bf9d65f46c09dfcff2a64a)), closes [#1013](https://github.com/d-zero-dev/BurgerEditor/issues/1013)

- fix(cli)!: detect style options with the editor's rules ([94a76db](https://github.com/d-zero-dev/BurgerEditor/commit/94a76db66e5aee52b60be40a6c11c493ad5c9e6e)), closes [#1015](https://github.com/d-zero-dev/BurgerEditor/issues/1015) [#1018](https://github.com/d-zero-dev/BurgerEditor/issues/1018)
- fix(core)!: split style option names in one place and share the editor stylesheet assembly ([e8693b9](https://github.com/d-zero-dev/BurgerEditor/commit/e8693b9fa16847117c295d9fe558fb299da5b28a)), closes [#1015](https://github.com/d-zero-dev/BurgerEditor/issues/1015) [#1018](https://github.com/d-zero-dev/BurgerEditor/issues/1018)
- fix(local)!: reject wildcard hosts with an explanation and bracket IPv6 URLs ([615856c](https://github.com/d-zero-dev/BurgerEditor/commit/615856c36ee12cc83d3f064a92a6dd2908e0f2c2)), closes [#1001](https://github.com/d-zero-dev/BurgerEditor/issues/1001)

### Features

- **file-io:** add createStylesheetDocument for scanning CSS with core on Node ([24375d9](https://github.com/d-zero-dev/BurgerEditor/commit/24375d9ddbee86e39c22f6fb7e5bb483b85251ef)), closes [#1015](https://github.com/d-zero-dev/BurgerEditor/issues/1015)
- **mcp-server:** return a disposable handle from run() ([6b2df3a](https://github.com/d-zero-dev/BurgerEditor/commit/6b2df3a6251fae0b61cc34c4c5da5174b8f93537)), closes [#870](https://github.com/d-zero-dev/BurgerEditor/issues/870)

### BREAKING CHANGES

- containerOptionsList() now takes the CLI context and returns a Promise.
  gridOptions.repeatMinInlineSizeVariants lists preset names such as 'small' (read from CSS)
  instead of the fixed '--small' / '--medium' / '--large'. styleOptionsList() now always includes
  the built-in general.css axes.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

- names with more than one `--` after `--bge-options-`, and
  `--bge-options-{category}--` with an empty key, are no longer offered as style options
  (the latter is no longer read as the default declaration either).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

- host: '0.0.0.0' / '::' is now a config error. To open the
  editor from other devices, set host to this machine's LAN IP instead.

# [4.0.0-alpha.76](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.75...v4.0.0-alpha.76) (2026-10-06)

### Bug Fixes

- **blocks:** clear the pending drag timer when GoogleMapsEditor unmounts ([644b721](https://github.com/d-zero-dev/BurgerEditor/commit/644b7217f56c5f6e2d7d5e154515cfb7d0bd5b37))
- **client:** revoke the preview object URL when a file upload settles ([c04f185](https://github.com/d-zero-dev/BurgerEditor/commit/c04f185635f947b96d3511dc102a9bf83b49ff54)), closes [#868](https://github.com/d-zero-dev/BurgerEditor/issues/868)
- **cli:** fail page-blocks with not-found on a page that does not exist ([f8768b5](https://github.com/d-zero-dev/BurgerEditor/commit/f8768b5b1e67cc0ae556e50164dc848fd5c80cc4)), closes [#903](https://github.com/d-zero-dev/BurgerEditor/issues/903)
- **custom-element:** show the structure change message as a neutral notice, not an error ([5ca3134](https://github.com/d-zero-dev/BurgerEditor/commit/5ca313499d57388a6f56d5a7ca5b8ed9cfa241ac))
- **deps:** align css and runtime blocks pins with the workspace version ([2157080](https://github.com/d-zero-dev/BurgerEditor/commit/21570809fbce972950028272c68720fa500cca54)), closes [#964](https://github.com/d-zero-dev/BurgerEditor/issues/964)
- **frozen-patty:** drop attributes invalid for the converted picture child ([5f44a53](https://github.com/d-zero-dev/BurgerEditor/commit/5f44a5394fe134f63f9d878e8962952e40385be3))
- **local:** apply hostGuard and the non-loopback auth gate to the whole app ([dcbb4f6](https://github.com/d-zero-dev/BurgerEditor/commit/dcbb4f6c4438c3012143ee00470673f32d793329)), closes [#968](https://github.com/d-zero-dev/BurgerEditor/issues/968)

# [4.0.0-alpha.75](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.74...v4.0.0-alpha.75) (2026-10-02)

### Bug Fixes

- **local:** import the editor-bound items from the blocks editor entry ([83ad7b0](https://github.com/d-zero-dev/BurgerEditor/commit/83ad7b09b27891fd8a66935134c94d6cbb7a22dc))
- **local:** stop creating and saving a page just by opening it ([c62be37](https://github.com/d-zero-dev/BurgerEditor/commit/c62be37994539a837637c048d40805618524a5ca)), closes [#966](https://github.com/d-zero-dev/BurgerEditor/issues/966)

### Features

- **blocks:** split the Node-safe root entry from a browser-only editor entry ([2fdf1df](https://github.com/d-zero-dev/BurgerEditor/commit/2fdf1df60f717510621d1a5f2c87902c43ff0e97)), closes [#963](https://github.com/d-zero-dev/BurgerEditor/issues/963)
- **file-io:** let loadContent skip creating a missing file and saveContent create one ([7f61a66](https://github.com/d-zero-dev/BurgerEditor/commit/7f61a66a51011ca8d1f3c8636bf42a80860eea9a)), closes [#966](https://github.com/d-zero-dev/BurgerEditor/issues/966)

# [4.0.0-alpha.74](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.73...v4.0.0-alpha.74) (2026-10-01)

### Bug Fixes

- **local:** reject a flag given right after --config ([b86e8c7](https://github.com/d-zero-dev/BurgerEditor/commit/b86e8c7f2ebad48e5bc83eacb123369b38c20257))
- **mcp-server:** fail at startup when --config has no path ([0200164](https://github.com/d-zero-dev/BurgerEditor/commit/02001640dff2c2068bedce080435ad0cbccd8cce))

### Features

- **cli:** add --config option to every subcommand ([a646e91](https://github.com/d-zero-dev/BurgerEditor/commit/a646e9192de3811ac4c64ca4918bfa788e88529c))
- **cli:** define --config with roar's globalFlags ([54324ea](https://github.com/d-zero-dev/BurgerEditor/commit/54324ea9c680bb5d1c2d257215b4c6f4c553be88)), closes [d-zero-dev/tools#966](https://github.com/d-zero-dev/tools/issues/966)
- **cli:** forward config file options through loadContext ([ecf0232](https://github.com/d-zero-dev/BurgerEditor/commit/ecf02326789839d546beff39097015a9c8352163))
- **file-io:** allow naming the config file via configPath or BGE_CONFIG ([19843f9](https://github.com/d-zero-dev/BurgerEditor/commit/19843f95c30bdfab6d037d28a045b842ca4e2a3a))
- **local:** add --config option to bge and bge search ([5520249](https://github.com/d-zero-dev/BurgerEditor/commit/5520249a53afa03556982b05b4ecc3b85bdf9bc4))
- **mcp-server:** add --config option ([27c9836](https://github.com/d-zero-dev/BurgerEditor/commit/27c9836a3ee413ea91b11975c4d00e81087d0841))

# [4.0.0-alpha.73](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.72...v4.0.0-alpha.73) (2026-09-18)

### Bug Fixes

- **blocks:** fix cross-item FileBrowserStore residual-selection race ([ad59269](https://github.com/d-zero-dev/BurgerEditor/commit/ad59269ccebff337d7f9d137ad65aa0cc97ee9b0))
- **blocks:** fix missing setState dep and adopt shared compiler/mount-effect helpers ([6a0e28d](https://github.com/d-zero-dev/BurgerEditor/commit/6a0e28d8c3ff656e21126e661632011b103f1098))
- **blocks:** stop losing the 2nd image's alt/media in the image item ([f2cb87f](https://github.com/d-zero-dev/BurgerEditor/commit/f2cb87fae7df8d6cb84b129b7f12af2ca9f4c96f))
- **client:** fix code-review findings for the single-root React refactor ([36e5d2c](https://github.com/d-zero-dev/BurgerEditor/commit/36e5d2cf965e1e4b91bacb1a6de4abe285a31119))
- **client:** restore querySelector generic dropped by pre-commit eslint --fix ([2192995](https://github.com/d-zero-dev/BurgerEditor/commit/21929954230f6f50ce500fcf121a55c5b0d07a08))
- **core:** dedupe currentBlock state and cache in-flight stylesheet fetch ([935470a](https://github.com/d-zero-dev/BurgerEditor/commit/935470a8ab95e9328e79c1b4e2a004dd6d1d9828))
- **frozen-patty:** use the trailing element as the picture list template ([819dce9](https://github.com/d-zero-dev/BurgerEditor/commit/819dce9c5d24932ba00d5e69cc1fcb407e3af6bc))
- **local:** avoid an embedded raw NUL byte in routes/static.ts ([c1daeac](https://github.com/d-zero-dev/BurgerEditor/commit/c1daeac47786d61dac54a2d2c1a10bdaa200abda))
- **local:** bind and connect bootLocalServer's boot test via 127.0.0.1 ([8dfbdc8](https://github.com/d-zero-dev/BurgerEditor/commit/8dfbdc8f3cd56dedb93dda3142edbfc604ce7fd8))
- **local:** debounce fs.watch callbacks per path to dedupe CI double-fires ([228d2ce](https://github.com/d-zero-dev/BurgerEditor/commit/228d2ce87d4f7007cdc61dcc3084614010459996)), closes [#948](https://github.com/d-zero-dev/BurgerEditor/issues/948)
- **repo:** checkout before invoking the setup-yarn composite action ([a47eec3](https://github.com/d-zero-dev/BurgerEditor/commit/a47eec3840e87ba52e2bfb9aa57ae38d91d51c6e)), closes [#945](https://github.com/d-zero-dev/BurgerEditor/issues/945)

- fix(client)!: fix useExternalFileSelection's stale-closure eslint suppression ([f90ecfb](https://github.com/d-zero-dev/BurgerEditor/commit/f90ecfb4bb883c3d84dd8df173125c59a8b11571))
- feat(blocks)!: adopt React Compiler via @rollup/plugin-babel ([7448dc5](https://github.com/d-zero-dev/BurgerEditor/commit/7448dc5c8c1e953b7432ed4441d84cfaa0b6acb4))
- feat(client)!: adopt React Compiler via @rolldown/plugin-babel ([570cb4a](https://github.com/d-zero-dev/BurgerEditor/commit/570cb4a1f32d34776a4205b9ffa7624f966f10f4))
- refactor(core,client,blocks)!: fix remaining render-purity issues ([39dd23e](https://github.com/d-zero-dev/BurgerEditor/commit/39dd23e7d16cfb52a6252d8659000f83d4972283))
- refactor(client)!: back FrontMatterEditor with a FrontMatterStore ([6875428](https://github.com/d-zero-dev/BurgerEditor/commit/68754285c7181c52a384b3145077381d8cc49f8e))
- refactor(client)!: move EditorDialog submission to a form action ([9d3f3c7](https://github.com/d-zero-dev/BurgerEditor/commit/9d3f3c7625a3cc24727c86abfbc8c9b39584cde7)), closes [facebook/react#34038](https://github.com/facebook/react/issues/34038)
- refactor(client)!: replace componentObserver with FileBrowserStore + use() ([adc7b3f](https://github.com/d-zero-dev/BurgerEditor/commit/adc7b3fe9578d0e6b400e87793cba37c60d40bad))
- refactor(core)!: drop componentObserver indirection for select-block ([b60f956](https://github.com/d-zero-dev/BurgerEditor/commit/b60f956e7c94a22579b7746b6b697e1fa9fbd288))
- refactor(client)!: rewrite useCommand as a ref callback, adopt useEffectEvent ([14975c6](https://github.com/d-zero-dev/BurgerEditor/commit/14975c6af4e0623d688aea8dc24ca7d6578c1782))
- refactor(client)!: collapse to one React root per engine, add EngineContext ([820e4e6](https://github.com/d-zero-dev/BurgerEditor/commit/820e4e63f4610f64e984011653aadf0403481b01))
- refactor(local)!: restructure Hono app assembly and drop @hono/node-ws ([294ad37](https://github.com/d-zero-dev/BurgerEditor/commit/294ad3760245708397bd0551cdc45bd3740f09a3)), closes [#869](https://github.com/d-zero-dev/BurgerEditor/issues/869)

### Features

- **blocks:** scope image editor field ids per instance ([9e949e7](https://github.com/d-zero-dev/BurgerEditor/commit/9e949e76f0fcbca18ff0615329180c290eeb4039))
- **client:** add describedBy to TextField for aria-describedby ([46c387a](https://github.com/d-zero-dev/BurgerEditor/commit/46c387a2546d189fd32a0cea7b736e6bbe1ef9c9))
- **client:** route command bus and dialog ids through the owning engine ([5261600](https://github.com/d-zero-dev/BurgerEditor/commit/5261600835f845fa8556827ec66bf7887bf1ce39))
- **core:** scope command bus and root element per engine instance ([1f0543c](https://github.com/d-zero-dev/BurgerEditor/commit/1f0543cb66dca9736b3666fdab382b3da291cb9e))

### BREAKING CHANGES

- none to the public API; continues the prior React
  Compiler commits' build-tooling-only breaking-change flag.
- none to the public API; this is build-tooling only,
  flagged for the same reason as the client commit (compiler is now
  mandatory in the production build, opt out via BGE_NO_COMPILER=1).
- none to the public API; this is build-tooling only.
  Flagged as a breaking-adjacent commit because the compiler is now a
  mandatory part of the production build pipeline (opt out entirely
  via BGE_NO_COMPILER=1).
- OpenDialogState's 'item-editor' variant gains a
  required containerType: string | undefined field; ItemEditorHost gains
  an optional containerType prop.

Three unrelated render-purity fixes:

google-maps item editor: dropped searchWordRef, a ref mirroring
state.search on every render (`searchWordRef.current = state.search ??
''` in the component body - a render-phase ref write, which
react.dev's own "You Might Not Need an Effect" flags as unnecessary).
The --search-address command handler is itself a fresh closure on every
render (an inline function passed to useCommand), so it already closes
over the current state.search directly - no ref needed. Left
mapRef/markerRef/geocoderRef alone; those hold effect-created imperative
Google Maps objects, a legitimate ref use, not a render-purity issue.

item-editor-host.tsx: containerType was read from the DOM during render
(`item.el.closest('[data-bge-container]')`), a genuine purity violation

- it can also silently go stale if the item gets rebound to a different
  container while its dialog is open. Moved the read into
  UIStateStore.openItemEditor(), which already has the item and runs
  outside React entirely, and threaded the snapshotted value down through
  BurgerEditorRoot -> ItemEditorHost -> ItemEditorBody as a plain prop.

table-editor.tsx: rows were keyed by array index. Reordering (--move-
row-down) or deleting a row in the middle causes React to reuse the
existing DOM node for a given screen position and hand it different
row content - if a textarea was focused mid-edit, the focus and caret
position stay at that screen position while the value underneath swaps
out from under it. Rows now carry a crypto.randomUUID() id (tracked in
local state, seeded once per mount and spliced/updated alongside every
row operation) used as the key instead, so React's reconciliation
follows the row's actual content instead of its position - verified
directly in the local CMS (moved a row down mid-edit and the same
textarea stayed focused with its own value, correctly relabeled to its
new position).

Reviewed but left unchanged: block-options.tsx's CSSOM scan
(engine.getCustomProperties/getRepeatMinInlineSizeVariants) is already
wrapped in useMemo, which is the correct place for an expensive-but-
pure computation - moving it into engine-side caching wouldn't change
its render-purity characteristics, just where the memoization lives.

Verified: full-repo yarn build and yarn lint clean; yarn test:unit
(host, Docker unavailable) 1526/1526 passing outside the VR project
(same pre-existing 24 pixel-size VR failures). Added a new
table-editor.spec.tsx (3 tests, including the exact regression this
fix addresses: moving a focused row down keeps the same DOM element and
its value attached to it) and two openItemEditor tests to
ui-state.spec.ts covering the containerType snapshot. Also verified in
the local CMS: opened the table item editor, focused row A's heading
cell, moved it down, and confirmed the same textarea (same underlying
element) kept focus and its "A" value while visibly moving to the
second position.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- FrontMatterEditorView's props change from
  `{initialData, onDataChange}` to `{store: FrontMatterStore}`.
  createFrontMatterEditor's own public options are unchanged.

createFrontMatterEditor previously held a plain `let latest` closure
variable, reassigned from inside the onDataChange callback passed to
<FrontMatterEditorView>, so the handle's synchronous getData() had a
value to read from outside React. That's the one spot in the client
package where React state was read through a side channel instead of a
proper subscription.

FrontMatterStore (subscribe/getSnapshot/setFields, the same shape as
the other stores from this pass) now owns the field list - the actual
data, as opposed to the view's own UI-only state (collapsed, add-
dialog-open, in-progress JSON drafts, which stay as plain useState).
createFrontMatterEditor constructs the store, subscribes to it once to
drive onUpdated, and the handle's getData()/getOriginalFrontMatter()
read straight from it - no closure variable, no React-side callback
needed to keep it current. FrontMatterEditorView reads the field list
via useSyncExternalStore instead of owning it as useState, and every
mutation (add/delete/edit a field) goes through store.setFields()
instead of a local setState + onDataChange(data) pair.

The existing front-matter-editor.spec.tsx (16 tests, covering
rendering, focus-preservation across a field list change, editing every
field type, add/delete, and the handle's getData/getOriginalFrontMatter)
needed no changes at all - it only ever exercised createFrontMatterEditor's
public contract, which is unchanged. That's the behavior-preservation
signal for this refactor. Added three more tests directly against
FrontMatterStore (getData reflects the constructor's initial data,
setFields notifies subscribers and updates getData/getSnapshot, and
unsubscribing stops only that one listener).

The storybook story rendered FrontMatterEditorView directly with the
old props, so it now constructs a FrontMatterStore from the story's
initialData arg (a local useState so each story instance gets its own).

Verified: full-repo yarn build and yarn lint clean; yarn test:unit
(host, Docker unavailable) 1522/1522 passing outside the VR project
(same pre-existing 24 pixel-size VR failures). Also verified in the
local CMS: edited the page title and added a new "author" field through
the real Front Matter panel, then confirmed via the Agent Hub
(front_matter_get) that both changes persisted to the page file, with
no new console errors.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- EditorDialog's `onComplete(formData)` prop is replaced
  by `action(formData)`. The form's `method="dialog"` attribute is gone -
  submission goes through `<form action={fn}>` (useActionState) instead
  of an onSubmit handler that called `e.preventDefault()` and forwarded
  a FormData built from the current target.

Why: `onComplete` never surfaced a failure - the only place item saves
could throw (item.import(), a custom toItemData()) was ItemEditorHost's
`void (async () => { await submitRef.current?.(); ... })()`, an
unhandled-rejection waiting to happen. Wrapping the action in
useActionState gives the dialog a place to catch that failure, show it
via role="alert", and keep the dialog open with the user's edits intact
(ItemEditorBody's fields are already fully controlled React state, so
they're unaffected by React's form-action auto-reset of uncontrolled
elements). The submit button is disabled and aria-busy while the action
is pending, sourced directly from useActionState's own pending flag
rather than a separate useFormStatus - the button lives in EditorDialog
itself, so there's no need to cross a component boundary for it.

Success is now the action's own responsibility: both call sites
(BlockOptions in burger-editor-root.tsx, ItemEditorHost) call
`engine.uiState.closeDialog()` + `engine.save()` directly at the end of
their action, rather than relying on the previous indirect path (call
closeDialog() -> open becomes false -> the effect calls dialog.close()
-> the native close event fires -> onClose does the save). The cancel/
Escape/backdrop path is untouched - it still goes through `onClose`,
which still does the same closeDialog()+save(). The native close event
handler now guards `e.target === e.currentTarget`, since React has a
known issue where non-bubbling native events like `close` can appear to

- removes core's ComponentObserver class and Actions
  type entirely, along with BurgerEditorEngine.componentObserver and
  client's useComponentEvent hook. File selection, upload progress and
  list refresh - the only remaining consumers - now go through a new
  per-engine FileBrowserStore (client/src/file-browser/store.ts),
  reached via useFileBrowser().

Why: componentObserver was a window CustomEvent bus for same-process,
synchronous communication between sibling components (FileList,
FileUploader, Preview, and the item's own Editor). It carried real
async data (a paginated, filterable file list) as loosely-typed
notify() payloads instead of being read as data, with no cache, no
loading/error state, and an implicit "isMounted: false" contract for
triggering the initial fetch.

FileBrowserStore (React-independent, one instance per engine via a
WeakMap):

- read({fileType, page, filter}) returns a cached, stable Promise per
  query - safe to pass straight to use() from render; FileList suspends
  into EditorDialog's Suspense boundary (added in the previous commit)
  while it loads, instead of owning loading state itself
- select/getSnapshot/subscribe track the file currently selected per
  FileType (path + byte size, replacing the old fileSize/isEmpty
  fields) and in-flight upload progress, both read via
  useSyncExternalStore
- upload()/deleteFile() replace the old notify()-driven upload and
  delete flows, invalidating cached pages so the next read() refetches

FileList: reads its page through use(), merges in synthetic
"uploading…" rows from the store's uploads (replacing the old
notify('file-listup')-driven splice), and wraps pagination/deletion in
startTransition so pending pages don't hide already-rendered content;
search filtering goes through useDeferredValue instead of a manual
300ms debounce.

FileUploader: delegates to store.upload(), wrapped in startTransition
(React 19's async-transition support keeps isPending true across the
awaited upload).

Preview: reads upload progress from the store instead of subscribing
to componentObserver; the previewed path is still a prop from the
item's own state, unchanged.

ImageEditor/download-file: call store.select() instead of
notify('file-select'), and react to externally-driven selection changes
(a file picked in FileList) via useSyncExternalStore + an effect guarded
against re-applying a selection the component itself just made (so the
mount-time seed and a real external change don't double-fire).

Also folds in two small, unrelated-but-adjacent cleanups already queued
for this pass: BlockMenu now calls engine.setCurrentBlock(block)
directly instead of round-tripping through componentObserver's
'select-block' action (which only ever had the engine's own constructor
listening on it), and the image editor's 'update-css-width' action -
which had no consumer beyond its own spec file - is gone in favor of
asserting state.cssWidth directly.

Simplifications made deliberately, not discovered as gaps: the initial
getFileList call no longer receives a `selected` hint for server-side
pagination positioning (doing so purely would require writing to the
external store synchronously during render, which is unsafe under
StrictMode/concurrent rendering); an item's initial file selection is
seeded via a mount effect instead, so the very first paint may highlight
nothing until that effect runs. Upload blob URLs are still never
revoked (matching the prior implementation - out of scope here).

Verified: full-repo yarn build and yarn lint clean; yarn test:unit
(host, Docker unavailable) 1496/1496 passing outside the VR project
across three consecutive runs (same pre-existing 24 pixel-size VR
failures; local's fs-watcher spec - real filesystem events, unrelated
to this change - flaked under load on two runs and passed clean on a
third).

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- removes the 'select-block' and 'update-css-width'
  entries from core's Actions type (and ComponentObserver can no longer
  be subscribed to either).

BlockMenu called engine.componentObserver.notify('select-block', ...)
purely so the engine's own constructor-registered listener could turn
around and call engine.setCurrentBlock(block) - an indirection through
a window CustomEvent bus for something that was always a same-process,
synchronous call. BlockMenu now calls engine.setCurrentBlock(block)
directly; the constructor no longer registers that listener.

'update-css-width' had no real consumer at all - it existed solely so
image/editor.spec.tsx could observe the notify call. The image editor
already threads the same value through React state
(state.cssWidth via setState), so the test now asserts against that
state directly instead of subscribing to the observer.

component-observer.spec.ts exercised these two payload shapes purely
as a generic stand-in for testing ComponentObserver's own on/notify/off
mechanics (multiple listeners, disposal, instance isolation) - switched
to 'file-select', an Action that still exists.

Verified: full-repo yarn build and yarn lint clean; yarn test:unit
(host, Docker unavailable) 1508/1508 passing outside the VR project
across three consecutive runs (same pre-existing 24 pixel-size VR
failures; a handful of unrelated timing-sensitive tests - cli bin.spec,
mcp-server startup-log, local fs-watcher/ws - flaked once each under
concurrent load and passed clean on rerun).

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- useCommand now returns a RefCallback<T> instead of a
  RefObject<T | null>. All call sites already did ref={rootRef} directly
  (no .current access elsewhere), so this is a drop-in replacement at
  every existing call site (Tabs, FileUploader, TableEditor, BlockMenu,
  FileList, FrontMatterEditorView, google-maps's Editor) -
  BlockMenuView's rootRef prop type moves from
  RefObject<HTMLDivElement | null> to Ref<HTMLDivElement> to match.

The previous implementation read ref.current once, inside a
useEffect(..., []) - if the receiving element only appears later from
a conditional render, the command listener would never attach. The
ref callback attaches whenever the element (re)mounts. Handlers are
read through useEffectEvent (stable in 19.2) instead of the old
handlersRef plus a deps-less useEffect that copied handlers into it
every render.

Also converts the remaining "latest ref" idioms that are eligible
(the ref is only ever read from a callback registered inside a
useEffect, i.e. genuinely reacting to an external system) to
useEffectEvent:

- useComponentEvent (use-engine.ts): the componentObserver.on
  subscription callback.
- EditableAreaView: the source-mode exit effect's read of the
  textarea's pending value (getPendingSourceText), replacing
  sourceTextRef and its own sync effect.
- WysiwygField: the custom element's transaction event listener.
- ItemEditorHost/ItemEditorBody: the submit closure's read of the
  latest editor state (resolveSubmitData), replacing stateRef.

Left blocks/items/image/editor.tsx's stateRef as-is: fileSelect/
selectTab are called both from a mount effect and from Tabs's
onChange prop (a plain callback, not an effect subscription), so
useEffectEvent - whose contract restricts calls to effects or other
effect events - doesn't apply there without a larger restructuring.

Verified: full-repo yarn build and yarn lint clean; yarn test:unit
(host, Docker unavailable) 1507/1507 passing outside the VR project
(same pre-existing 24 pixel-size VR failures, unrelated). Also
manually verified in a real browser: opened the image item editor and
switched tabs via the rewritten useCommand/Tabs, no console errors.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- `ItemEditorProps` no longer includes `engine` or
  `config` — item `Editor` components must use `useEngine()` /
  `useEngine().config` instead. Updated the 4 built-in items that used
  them (`image`, `download-file`, `google-maps` isDisable is unaffected,
  `button`). `toEditorState`/`toItemData` keep their `config` parameter
  (they run outside React). `DraftSwitcher` now takes no props (was
  `{engine}`); `attachDraftSwitcher` wraps it in an `EngineProvider`
  itself. `BlockCatalog`/`BlockOptions`/`ItemEditorHost` drop `engine`
  from their prop types.

Updated ARCHITECTURE.md §4/§6, core/README.md's createItem sample and
argument table, client/README.md, all affected spec files (added a
shared `renderWithEngine()` test helper), and storybook stories (each
introduces a thin story-only wrapper component so existing `args`
shapes and `play` functions keep working unchanged).

Verified: full-repo `yarn build` and `yarn lint` clean; `yarn test:unit`
(host, Docker unavailable in this environment) is 1503/1503 passing
outside the VR project — the 24 VR failures are pixel-size mismatches
from running Playwright screenshots on host macOS instead of the
`bge-vr` Docker image the project requires for CI-identical rendering,
not a regression (VR fixtures are hand-written HTML, decoupled from
this change).

- setRoute()/AgentRouteDeps (route.tsx) are removed;
  callers use createApp()/AppType from app.ts and createLocalServer() from
  create-local-server.ts. /ws/editor now rejects an unauthenticated or
  untrusted-Host upgrade with HTTP 401/403 at the handshake instead of
  accepting it and closing with code 1008. Neither symbol was published via
  package.json exports, and @burger-editor/local is 4.0.0-alpha, so this
  ships without a migration guide.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

# [4.0.0-alpha.72](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.71...v4.0.0-alpha.72) (2026-09-02)

### Bug Fixes

- **client:** fix item-editor-host.spec.ts CI build failure ([64904fc](https://github.com/d-zero-dev/BurgerEditor/commit/64904fc53353cdd0bafc765fa7b8f804d7fbb798))
- **client:** fix this-binding in reactMount()'s deprecated cleanUp() alias ([800b97d](https://github.com/d-zero-dev/BurgerEditor/commit/800b97db2a0b2808a1c6854e5d01600e5e872fd3))
- **client:** guard content-stylesheet injection against disposed wysiwyg ([fa2a835](https://github.com/d-zero-dev/BurgerEditor/commit/fa2a835a898ae46363d7261c79c49fa90316ba04))
- **client:** pin block-menu layer to iframe viewport top-left ([13d7742](https://github.com/d-zero-dev/BurgerEditor/commit/13d7742ae14a01fcdda003c25636cbfe038bb410))
- **client:** rebind blocks when leaving source mode ([7d2d84e](https://github.com/d-zero-dev/BurgerEditor/commit/7d2d84e4111df8bd018c5b95dae8771d784e3e2b)), closes [#901](https://github.com/d-zero-dev/BurgerEditor/issues/901)
- **client:** restore EditableAreaView export dropped during commit split ([42b145b](https://github.com/d-zero-dev/BurgerEditor/commit/42b145b2c1be18c68eaefd2141bbbacc949c0fe7))
- **client:** use mockImplementation for void promise mocks in tests ([0ab0d8e](https://github.com/d-zero-dev/BurgerEditor/commit/0ab0d8e5c169622c6d15f293e56d73e5653e0e5b))
- **cli:** reject a NaN or non-integer block index instead of resolving to nothing ([f4a0a36](https://github.com/d-zero-dev/BurgerEditor/commit/f4a0a3667d21e29b9cdef39376eeb6adb107a37e))
- **cli:** reject traversing page paths at the schema edge and map the resolver error ([55a30d9](https://github.com/d-zero-dev/BurgerEditor/commit/55a30d9b95275956fd15c6c14c5030bb54c7685f))
- **cli:** report the real final index of a block moved past the end ([a7faa79](https://github.com/d-zero-dev/BurgerEditor/commit/a7faa79ea7da8603f4741a51b7f36c0b1f309048))
- **cli:** teach agents to recover from user-editing instead of failing ([1cff53d](https://github.com/d-zero-dev/BurgerEditor/commit/1cff53d04782123abbb1dfdb007cd2f0149f86c7))
- **cli:** tell the agent to read the catalog/item schema before composing a block spec ([0074bbd](https://github.com/d-zero-dev/BurgerEditor/commit/0074bbdd3328509bd235fa2f89c9d0b371ca45b5))
- **core:** add replaceContents to rebind blocks after HTML replacement ([e42a178](https://github.com/d-zero-dev/BurgerEditor/commit/e42a178a09c232dbc689a7da0136ab744a071c5c))
- **core:** align live update-item's itemIndex with the disk-side item enumeration ([25a6895](https://github.com/d-zero-dev/BurgerEditor/commit/25a6895df72160fe3879eec5ce350ccd80d817df))
- **core:** dispose partial engine construction on failure, fix this-binding ([7e5dcb2](https://github.com/d-zero-dev/BurgerEditor/commit/7e5dcb2248978c5a022c7fd4ac899bfdb21b27f8))
- **core:** make live block ops work with an iframe-hosted editable area ([460b23b](https://github.com/d-zero-dev/BurgerEditor/commit/460b23b554d0636249b64751114004c5d68f3d6d))
- **core:** scope highlightElement's scrollend listener to the target's window ([da6596e](https://github.com/d-zero-dev/BurgerEditor/commit/da6596e2166129ba3aa0437bd8bdaf53b2fd6c77))
- **custom-element:** surface the parent/child dispose race instead of hiding it ([869c108](https://github.com/d-zero-dev/BurgerEditor/commit/869c108f20c2ace92fbd426a33e05066dddd3d73))
- **github:** retry CJK font install on transient apt mirror timeout ([51942ba](https://github.com/d-zero-dev/BurgerEditor/commit/51942ba4a143f30e51f327b3d2b3fd4486fbc3b7)), closes [#885](https://github.com/d-zero-dev/BurgerEditor/issues/885) [#883](https://github.com/d-zero-dev/BurgerEditor/issues/883)
- **inspector:** close jsdom windows after each HTML file scan ([579a987](https://github.com/d-zero-dev/BurgerEditor/commit/579a987429a99ffa7d7017c2badd90a884d49e19))
- **local:** close the Agent Hub gaps found in review ([fe2e02d](https://github.com/d-zero-dev/BurgerEditor/commit/fe2e02d992e8c2334971b235d982e9b0078dfc25))
- **local:** close the Agent Hub review findings in the relay, auth and browser link ([2af10f7](https://github.com/d-zero-dev/BurgerEditor/commit/2af10f7c16030967d8918e48ee5deb71f8edfb44))
- **local:** drive the editor through engine methods, not imported core functions ([dd368dc](https://github.com/d-zero-dev/BurgerEditor/commit/dd368dcee646aa18532c26d8a0bde0217988d5f1))
- **local:** fix this-binding in FrontMatterEditorHandle's unmount() alias ([a568e3c](https://github.com/d-zero-dev/BurgerEditor/commit/a568e3c1e7c32995c7e1e99db3ad0d9545f3b2f3))
- **local:** normalize the root-page path so a tab actually matches an agent's target ([a17b361](https://github.com/d-zero-dev/BurgerEditor/commit/a17b361cd4a2b6397131d5e405e09b31941acf75))
- **local:** pin ws.spec.ts's real server to 127.0.0.1, not the ambiguous 'localhost' ([2e099b4](https://github.com/d-zero-dev/BurgerEditor/commit/2e099b4d09978eb0907eb5d33f4ba4611f3b83f1))
- **local:** stop Agent Hub event log from misreporting page state ([a7e7410](https://github.com/d-zero-dev/BurgerEditor/commit/a7e74107b630a040757845a8124e8d41f5eb8c9d)), closes [#906](https://github.com/d-zero-dev/BurgerEditor/issues/906) [#907](https://github.com/d-zero-dev/BurgerEditor/issues/907) [#908](https://github.com/d-zero-dev/BurgerEditor/issues/908) [#909](https://github.com/d-zero-dev/BurgerEditor/issues/909)
- **local:** surface the browser's actual error detail on an ApplyNackError ([b4b136a](https://github.com/d-zero-dev/BurgerEditor/commit/b4b136ab803ae0d8e45520f7a3c783f4232afd3b))
- **mcp-server:** clear the startup-capture timer on every exit path ([070e3da](https://github.com/d-zero-dev/BurgerEditor/commit/070e3da2eeeccae326860d2d8ecd947d4d9450d3))
- **mcp-server:** close the Client/Transport pair in v4.spec.ts's fixture ([3b74c4a](https://github.com/d-zero-dev/BurgerEditor/commit/3b74c4a9d701cef9c72fd6bc9bd6967dfa595a34))
- **mcp-server:** forward editor_wait_for_event without misreading its own timeout as local dying ([3cad0fc](https://github.com/d-zero-dev/BurgerEditor/commit/3cad0fc5fd5442c74a662fd615c85fe9bd9041aa))
- **mcp-server:** read local's agent token file and stop caching a failed context load ([b45550e](https://github.com/d-zero-dev/BurgerEditor/commit/b45550e3fc1890091e0b4a35f701e5601b187e42))
- **mcp-server:** stop replaying event history after a wait-for-event safety-net timeout ([529b52e](https://github.com/d-zero-dev/BurgerEditor/commit/529b52e1949bb6967da6bcc93af3efe75aff4b34))
- **mcp-server:** treat any HTTP response from local as authoritative, never as a crash ([e58e824](https://github.com/d-zero-dev/BurgerEditor/commit/e58e8249030cddc14d707cd85d2048d7272cc279))
- **repo:** make grill-me template comply with textlint jtf-style ([446fa0a](https://github.com/d-zero-dev/BurgerEditor/commit/446fa0a041cfaf73ac90a9ea764def3e9f26c4e4))
- **repo:** render dialog/block-menu context around form-like components ([45fe99e](https://github.com/d-zero-dev/BurgerEditor/commit/45fe99e2c4f53f56b4d51bb36cc44143796c65aa))
- **repo:** replace dead example.com image URLs with a real placeholder ([302d235](https://github.com/d-zero-dev/BurgerEditor/commit/302d235f56a3be21a156addaa7220d241899921c))
- **repo:** run start script from local's package dir for cosmiconfig cwd search ([0812055](https://github.com/d-zero-dev/BurgerEditor/commit/0812055ba49123ed57a9241c6f8f5e1c81f128f0))

- fix(file-io)!: reject page paths that resolve outside documentRoot ([ea45605](https://github.com/d-zero-dev/BurgerEditor/commit/ea456054aa182fc33fe212fc4c010bd6c9ad32d9))
- feat(local)!: add WebSocket-based Agent Hub for browser-side AI agent application ([c7755ae](https://github.com/d-zero-dev/BurgerEditor/commit/c7755ae8d35e0f8b30da268db5744ad94eccc245))
- feat(mcp-server)!: route agent tools through disk/auto/local mode ([9be9064](https://github.com/d-zero-dev/BurgerEditor/commit/9be9064208f30e4fce5955922a5cb1fb534ebd1f))
- feat(cli)!: add agent-tools framework for AI-agent page/block mutations ([b75ee87](https://github.com/d-zero-dev/BurgerEditor/commit/b75ee87798248a9683fbaba6a19ef844701dd3cb))

### Features

- **client:** fix isProcessed leak in move/remove-block and dialogHost leak ([910b581](https://github.com/d-zero-dev/BurgerEditor/commit/910b581595c6105441c3ccc58c204542776f16a2))
- **client:** inject the [data-bge-highlight] blink animation into editable-area iframes ([673b179](https://github.com/d-zero-dev/BurgerEditor/commit/673b1795b6bd363baaf4b19ca775b53250ed9ed6))
- **core:** add live block-ops for browser-side agent application ([d7394fd](https://github.com/d-zero-dev/BurgerEditor/commit/d7394fda533efe6275d4f6f4c970ecce4fd14d06))
- **core:** add Symbol.dispose to HealthMonitor/CommandBus/ComponentObserver/engine ([ba45fe0](https://github.com/d-zero-dev/BurgerEditor/commit/ba45fe0ed7c15960e723e53420841a0ccce61eea))
- **core:** let applyLiveBlockOp callers hook in right before the DOM mutates ([e13debe](https://github.com/d-zero-dev/BurgerEditor/commit/e13debe299d42ee5551c128ef6730063a0cab0cf))
- **custom-element:** dispose the tiptap Editor on disconnect/destroy ([041bdb6](https://github.com/d-zero-dev/BurgerEditor/commit/041bdb63588f259237f5636e465a033be28544ea))
- **file-io:** add agent config to BurgerEditorConfig ([3cddb98](https://github.com/d-zero-dev/BurgerEditor/commit/3cddb98d4f8f90203bb2a78e089c75355ec512d4))
- **local:** log every Agent Hub WS message for debugging ([c792ed0](https://github.com/d-zero-dev/BurgerEditor/commit/c792ed0037d44fcbe3a5db73c89268660c423a89))
- **local:** observe agent hub state and detect external page changes ([15d464c](https://github.com/d-zero-dev/BurgerEditor/commit/15d464c75cb60956de60f75c04bd0a96f1febd71))
- **local:** send focus and switch-content over the Agent Hub socket ([020bded](https://github.com/d-zero-dev/BurgerEditor/commit/020bded22e4f1daaf340874089e3bf67ed584308))
- **local:** timestamp agent responses and browser-side Agent Hub logs ([fe47ea7](https://github.com/d-zero-dev/BurgerEditor/commit/fe47ea7f984208ae925b3cc8cb641c65134ff1cc))
- **repo:** add Storybook catalog for admin UI components ([571f5d1](https://github.com/d-zero-dev/BurgerEditor/commit/571f5d16024ea2f6eb87919dc08d9336cbdf74d8))
- **storybook:** add an EditableAreaView story to demo BurgerBlock.highlight() ([4f30bc2](https://github.com/d-zero-dev/BurgerEditor/commit/4f30bc23cedf93d0ad6aac680f20728cc591cf3c))

### BREAKING CHANGES

- resolvePathInput now throws PathOutsideDocumentRootError
  for inputs that would resolve outside documentRoot, where it previously
  returned the escaped path. A `..` that stays inside documentRoot after
  normalization (`foo/../bar.html`) is still accepted.

GHSA-4v47-5hm4-93xf

- local's "./get-user-config" export now returns
  { config, configDir } instead of the config object directly.
  `configDir` is where agent/auth.ts persists the per-launch token.
  Callers must destructure: const { config } = await getUserConfig().
- the 21 standalone v4 MCP tools + duplicate_block /
  update_page helpers are replaced by the 28-tool agentTools set from
  @burger-editor/cli (see the cli commit in this same change for the
  tool-level breaking changes). No compatibility guaranteed pre-1.0; v3
  compat tools are unaffected.
- v4 tool names, argument shapes, and response shapes
  changed (block_list removed, block_* targets are {index}|{id} instead
  of a bare index, mutations require readToken). No compatibility
  guaranteed pre-1.0; v3 compat tools are untouched.

# [4.0.0-alpha.71](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.70...v4.0.0-alpha.71) (2026-08-11)

### Bug Fixes

- **blocks:** move image editor state seeding out of the mount effect ([2985290](https://github.com/d-zero-dev/BurgerEditor/commit/29852901b55517a8f1f988903547863525acc1d4))
- **blocks:** own the image editor tab panel label in the panel JSX ([f4de051](https://github.com/d-zero-dev/BurgerEditor/commit/f4de051085d9862fc45ce566cfb3bf2570ed286e))
- **blocks:** restore the google-maps API-key guard and fix alt corruption on tab switch ([b52cb87](https://github.com/d-zero-dev/BurgerEditor/commit/b52cb87504d2b9ac6e36c55a42b3de6064b00ae5))
- **blocks:** surface image load failures in the editor ([6098a81](https://github.com/d-zero-dev/BurgerEditor/commit/6098a81f5f08beae637eb03b192bf6126d6ed389))
- **client:** avoid cascading renders in the preview dimension reset ([05e3e89](https://github.com/d-zero-dev/BurgerEditor/commit/05e3e899f31895eeeb7c8892120d6bf8fa09be69))
- **client:** close code-review findings in the view port implementation ([26aaa78](https://github.com/d-zero-dev/BurgerEditor/commit/26aaa78af44c9321b6fa70ff6730ed99c3e33cda))
- **client:** close review gaps in dialogs, commands and file list ([d4abeb0](https://github.com/d-zero-dev/BurgerEditor/commit/d4abeb0ffa07d1e2dc2e935a5e4d4be5706512f2))
- **client:** drive blockMenu visibility through React state only ([fe9ef12](https://github.com/d-zero-dev/BurgerEditor/commit/fe9ef124bd0a27fa2a9e77360aeadb880353640e))
- **client:** keep block-menu buttons clickable above the item-edit overlay ([6440e1d](https://github.com/d-zero-dev/BurgerEditor/commit/6440e1d5e78e59c3e35c3dd7066a1a647f094dc6))
- **client:** only render item overlays for elements that resolve to an Item ([229092c](https://github.com/d-zero-dev/BurgerEditor/commit/229092c7fbf352342c8b7794f7ecf6af1b13523b))
- **client:** remove direct DOM manipulation left over from the React overhaul ([5defbfa](https://github.com/d-zero-dev/BurgerEditor/commit/5defbfac211879c3c0b9d69751bbe09076d367d5))
- **client:** restore the global --border-radius token lost in the Svelte port ([b5d7b29](https://github.com/d-zero-dev/BurgerEditor/commit/b5d7b29b6fda2c3594d9b3b7577107fa88055416))
- **client:** snapshot the target block into the block-options dialog state ([a7059fb](https://github.com/d-zero-dev/BurgerEditor/commit/a7059fb18f6f935e8b409b5244f0b82645e7eca4))
- **client:** stop bundling React and fix the item-edit overlay on rebound blocks ([44a845d](https://github.com/d-zero-dev/BurgerEditor/commit/44a845d3e6b57bdd17707bc498e63675bf66bffc))
- **client:** surface file delete and upload failures ([67ed27e](https://github.com/d-zero-dev/BurgerEditor/commit/67ed27ea062d111ce138948215b0fb97965acf2b))
- **client:** use span-based figure markup in block catalog buttons ([8fc45e1](https://github.com/d-zero-dev/BurgerEditor/commit/8fc45e1676239d0b4c44ad538288cfb593332709))
- **cli:** make itemSchema tolerant of empty or invalid data-bge bindings ([5cfb7be](https://github.com/d-zero-dev/BurgerEditor/commit/5cfb7be62a084f3c539c710db94cd1cd756508fe))
- **core:** apply frame semantics from block options form data on submit ([844a467](https://github.com/d-zero-dev/BurgerEditor/commit/844a4670cbde655a309f28c5bcc8629ef682672c))
- **core:** give Item access to the engine config for isDisable hooks ([5a962f0](https://github.com/d-zero-dev/BurgerEditor/commit/5a962f085a591e74cf11f0eced8b6ba8aa523524))
- **core:** make block-insertion animation completion reliable ([e257399](https://github.com/d-zero-dev/BurgerEditor/commit/e257399dffc22bad69bc63ded4310cb2b80d843f))
- **core:** refuse draft⇄main copies that would erase or no-op ([b8cd6fa](https://github.com/d-zero-dev/BurgerEditor/commit/b8cd6fada93785b00d3d30041908e626a52d02b9))
- **core:** stop forcing blockMenu hidden via direct DOM writes ([83dcfa2](https://github.com/d-zero-dev/BurgerEditor/commit/83dcfa2ad27c7030b5b60d0a0af07df3cb3591b8))
- **core:** stop passing containerElement itself to BurgerBlock.rebind ([fd1747d](https://github.com/d-zero-dev/BurgerEditor/commit/fd1747d305f9543790a3d7c02288febe1d04b954))
- **custom-element:** build the wysiwyg editor DOM in connectedCallback ([2951f3b](https://github.com/d-zero-dev/BurgerEditor/commit/2951f3ba0372068df0fa84d1570e2b64d12cecad))
- **deps:** downgrade yarn.lock metadata version to 8 for CI compatibility ([1f897a9](https://github.com/d-zero-dev/BurgerEditor/commit/1f897a9eee78997c39542939522d15e0f223a2dd))
- **deps:** downgrade yarn.lock metadata version to 8 for CI compatibility ([b91c12d](https://github.com/d-zero-dev/BurgerEditor/commit/b91c12db75b2e4418e565b861c5ec0f783e04bb0))
- **github:** publish prerelease versions to the correct dist-tag ([b8660a6](https://github.com/d-zero-dev/BurgerEditor/commit/b8660a67476ada7985f01a89ad034ee82994a435))
- **inspector:** preserve length/item() on proxied style for indexed access ([74b11f6](https://github.com/d-zero-dev/BurgerEditor/commit/74b11f68f6c3b005ba54f2017a386cb882b80afc))
- **local:** adapt fileIO client to zod-validator 0.9 response typing ([9c35f46](https://github.com/d-zero-dev/BurgerEditor/commit/9c35f46df6e03178afb2d365e0d4023f9f238936))
- **local:** add charset and title to layout and drop the invokers polyfill ([8b385c9](https://github.com/d-zero-dev/BurgerEditor/commit/8b385c9b882638ac65edc59a97fa1cb09e455180))
- **local:** clear the json draft when a front matter field is deleted ([db3b078](https://github.com/d-zero-dev/BurgerEditor/commit/db3b07887595dadff0df14f252956b0c52338ed5))
- **local:** load real content for the site root and catch FileNotFoundError on save ([33e583b](https://github.com/d-zero-dev/BurgerEditor/commit/33e583bb1186a4b8512759e4c49a5be8e7823563))
- **local:** return 400 when editableArea selector is missing on save ([644721e](https://github.com/d-zero-dev/BurgerEditor/commit/644721e0ef328698359ef7ed8eb9a78211db78c6))
- **local:** use React-style attribute names in Hono JSX views ([dab216f](https://github.com/d-zero-dev/BurgerEditor/commit/dab216f61a7bb37d2ebff5cb2e0e9de5fc19579d))
- **repo:** allow model to invoke git/pr skills from /impl ([2719ef0](https://github.com/d-zero-dev/BurgerEditor/commit/2719ef0955e936f51845974ae15c398059f7a8eb))
- **repo:** forbid client info from leaking into PR body ([ae75364](https://github.com/d-zero-dev/BurgerEditor/commit/ae7536481cbd4d8f90fb5a04d9a4d54f59a94bb7))

- refactor(core)!: replace the three UI factory contracts with a single view port ([0e5b526](https://github.com/d-zero-dev/BurgerEditor/commit/0e5b526a3f694fe15051756b70a5e7c7a5feea77))
- refactor(client)!: flatten src/react into src and rename the subpath to ./ui ([5086a1a](https://github.com/d-zero-dev/BurgerEditor/commit/5086a1a5a369aef22cdd6f5c2d976f5bf2336bef))
- feat(cli)!: itemSchema returns data fields instead of editor HTML ([3408626](https://github.com/d-zero-dev/BurgerEditor/commit/34086265ecdf7a28f97ead4fbf63a3f1f28e2754))
- feat(client)!: replace Svelte with the React editor chrome ([cfd5c91](https://github.com/d-zero-dev/BurgerEditor/commit/cfd5c91c67f7543ba8299ed8f36dc48201e8daa2))
- feat(core)!: remove the class-based dialog UI and go headless ([e10f05b](https://github.com/d-zero-dev/BurgerEditor/commit/e10f05b387d0cb2a2fa1a308803a325d29cfb0ec))

### Features

- **blocks:** migrate 9 items to the Editor component contract ([ade6f8d](https://github.com/d-zero-dev/BurgerEditor/commit/ade6f8d3b53b2ef63414433652234c7af0e75371))
- **blocks:** migrate image/table/wysiwyg editors to React ([a3a1f76](https://github.com/d-zero-dev/BurgerEditor/commit/a3a1f76ff37aa78958ad6c7181200d42ec73df64))
- **client:** add React UI foundation ([aa1e2da](https://github.com/d-zero-dev/BurgerEditor/commit/aa1e2dafc2928090d10afe6e0e855768955026b7))
- **client:** add WysiwygField and export invoker command attributes type ([fb963ad](https://github.com/d-zero-dev/BurgerEditor/commit/fb963adc4f60e8f7611ac1939faac2f28711fd3d))
- **client:** export ItemEditorHost from the ui entry ([e143bfa](https://github.com/d-zero-dev/BurgerEditor/commit/e143bfa80806b6d386f6170f027ebeff3f67734c))
- **client:** reimplement the 12 UI components in React ([e5ee61e](https://github.com/d-zero-dev/BurgerEditor/commit/e5ee61ebc677203bd173aa208e2ddc41301b8aa0))
- **core:** add command bus and UI state store ([a4647e2](https://github.com/d-zero-dev/BurgerEditor/commit/a4647e2fa90491ec97ee5dc458d820e357187b5d))
- **core:** add component-based item editor contract types ([2c8a8b6](https://github.com/d-zero-dev/BurgerEditor/commit/2c8a8b6d72103d3a99dfe8fa8fed9cacd59698a5))
- **core:** define the engine command vocabulary ([ede3fae](https://github.com/d-zero-dev/BurgerEditor/commit/ede3fae665704465d5c87ce30a3f7e4a9d16ce39))
- **core:** make legacy editor template optional and pass config to toItemData ([c6e8e13](https://github.com/d-zero-dev/BurgerEditor/commit/c6e8e13410a83ff53fcf8eb0aee6badbee467af6))
- **core:** return per-listener unsubscribe from ComponentObserver.on ([189e433](https://github.com/d-zero-dev/BurgerEditor/commit/189e43300e115ca6c0690083e5e84c90d584beec))
- **core:** track processing and source-mode flags in the UI state store ([0754b71](https://github.com/d-zero-dev/BurgerEditor/commit/0754b7197c9bfc8e69938b57fe4bb03fa8fc3c53))
- **custom-element:** replace toolbar click listeners with invoker commands ([7832764](https://github.com/d-zero-dev/BurgerEditor/commit/7832764ac78c0286c64e36a1eaf3ccce68e60436))
- **frozen-patty:** expose parse-fields as a subpath export ([d86d904](https://github.com/d-zero-dev/BurgerEditor/commit/d86d90403af844715119bb2ff84c5313a52f3f42))
- **local:** rebuild the front matter editor as a React component ([011b6e5](https://github.com/d-zero-dev/BurgerEditor/commit/011b6e52953bcbc5be9de2ee7c3145ffb242e789))
- **local:** replace front matter editor click listeners with invoker commands ([03b1060](https://github.com/d-zero-dev/BurgerEditor/commit/03b1060f766438f6d73d2c80f525e2ba22454454))
- **utils:** add appendStylesheetTo dom helper ([5af1846](https://github.com/d-zero-dev/BurgerEditor/commit/5af1846ce9bf55aae47044bcfcc625756a17e0cd))
- **utils:** add narrowElement ([a00c591](https://github.com/d-zero-dev/BurgerEditor/commit/a00c59100328b80d529566b876944d9126d03969))

### BREAKING CHANGES

- BurgerEditorEngineOptions no longer accepts blockMenu /
  initialInsertionButton / editableAreaShell; it takes an optional `view`
  (BurgerEditorView) instead. EditableArea is split: content concerns stay
  in core as EditableContent, presentation moves to @burger-editor/client.

The engine now holds no reference to UI-owned DOM except each area's
containerElement, so the class of bug where the engine writes attributes
that React also renders (block menu stuck hidden) is unrepresentable:

- core: EditableContent keeps block restoration / serialization /
  sanitization; EditorUI (hidden-attribute base class) is deleted;
  InsertionPoint delegates its animation to the host and no longer
  drives area updates; the engine's #show only switches the current
  pointer and dispatches bge:switch-content
- client: EditableAreaView renders the iframe/textarea shell with
  React state (visibility, visual/source mode, ResizeObserver-driven
  height) and portals BlockMenu and the initial insertion button into
  the iframe body — no extra React roots, no leaked window listeners
- BlockMenu hides itself by subscribing to uiState.processing (the
  forwardRef escape hatch is gone); DraftSwitcher reads
  uiState.sourceMode instead of duplicating it locally
- the dead onInsert callback and the discarded factory cleanUp handles
  disappear together with the factory contracts; engine.cleanUp() now
  destroys the injected view

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

- the "@burger-editor/client/react" entry is now
  "@burger-editor/client/ui" (dist/ui.js). With Svelte gone the react
  qualifier carried no information; components/form/commands/hooks now
  live directly under src/. The lightweight entry itself stays so blocks
  consumers (cli/mcp-server) keep avoiding the full client bundle.

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

- the editor property is gone from the item-schema
  output (editor.html no longer exists). A fields array — the camelCased
  data keys parsed from the template's data-bge bindings — replaces it
  so agents can still infer the required keys.

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

- the Svelte 5 implementation is removed (12 components,
  svelte-mount, engine-state) together with the svelte toolchain
  (svelte, @tabler/icons-svelte, @sveltejs/vite-plugin-svelte,
  svelte-check). The entry mounts React roots instead:

* createBurgerEditorClient registers the central command dispatch
  table and mounts BurgerEditorRoot, which renders the catalog/
  options/item-editor dialogs declaratively from engine.uiState
* ItemEditorHost renders each item's Editor component with state from
  toEditorState and imports the result of toItemData on submit; it
  also injects the content stylesheet into embedded wysiwyg editors
* BlockMenu gains transparent per-item overlay buttons
  (--open-item-editor) replacing the direct click listener on content
  elements — the overlay lives outside the content container so saved
  HTML stays clean
* type checking is plain tsc (tsconfig.check.json); the temporary
  svelte-check split is gone
* specs for the removed class-based dialogs are deleted; React
  equivalents land with the test migration

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

- the imperative dialog layer is gone. EditorDialog,
  ItemEditorDialog, BlockCatalogDialog, BlockOptionsDialog, BlockMenu,
  InitialInsertionButton, ItemEditorService and getItemEditorTemplate
  are removed, along with the UIOptions/UICreator/EditorDialogShellCreator
  DI contracts and the [data-bge-editor-ui] marker scanning. The UI layer
  now subscribes to engine.uiState and renders dialogs declaratively.

* Item no longer holds an editor dialog or a click listener; opening
  the editor is a UI-layer concern (uiState.openItemEditor). Item
  exposes its seed; import() is synchronous and no longer runs
  beforeChange
* ItemEditorOptions keeps only isDisable; the editor string field,
  open/beforeOpen/beforeChange/onSubmit hooks and customData are gone
  (replaced by Editor/toEditorState/toItemData)
* applyBlockOptions(): the block options form application extracted
  from BlockOptionsDialog for reuse by the declarative dialog
* engine exposes catalog and getContentStylesheet(); EditableArea
  installs a command bus receiver in its iframe document and the
  fallback initial-insertion button declares an invoker command
  instead of a click listener
* Actions loses open-editor / select-tab-in-item-editor (editor-tree
  coordination is lifted into React state)

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

# [4.0.0-alpha.70](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.69...v4.0.0-alpha.70) (2026-06-12)

**Note:** Version bump only for package BurgerEditor_v4

# [4.0.0-alpha.69](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.68...v4.0.0-alpha.69) (2026-06-12)

### Bug Fixes

- **deps:** sync yarn.lock with mcp-server single-bin configuration ([3859486](https://github.com/d-zero-dev/BurgerEditor/commit/385948633637c9a1333d8b0addf9e1890709028b))

# [4.0.0-alpha.68](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.67...v4.0.0-alpha.68) (2026-06-12)

### Bug Fixes

- **local:** adopt file-io strict resolver mode at server boot ([47b51a9](https://github.com/d-zero-dev/BurgerEditor/commit/47b51a98a587ab568e3e9d10d61dba1589809121))

- feat(file-io)!: lenient loadResolverState by default, propagate I/O errors ([1e32026](https://github.com/d-zero-dev/BurgerEditor/commit/1e320260bb7c736bebad65b71089219b716f94f9))

### Features

- **core:** surface candidate selectors on NoEditableAreaError, export collector ([0088ad1](https://github.com/d-zero-dev/BurgerEditor/commit/0088ad1b4839d7585a15a190a9e3da86fa09f1cf))
- **mcp-server:** explicit startup logging on stderr so host clients can diagnose ([a8cb4d8](https://github.com/d-zero-dev/BurgerEditor/commit/a8cb4d8374598cbf0627ee592dc3ac0d01e96330)), closes [#7](https://github.com/d-zero-dev/BurgerEditor/issues/7)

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

- **cli:** atomic page-create, source existence check, scoped stdout redirect, plus tests + README ([a9e6769](https://github.com/d-zero-dev/BurgerEditor/commit/a9e6769c1b5d9d849d3fc6338435d5222007099e))
- **core:** strip block ids on duplicate, fail loudly when editableArea misses, fix SYSTEM doctype ([3fd5312](https://github.com/d-zero-dev/BurgerEditor/commit/3fd531202aa473d9cd05b41144de847717b9eba8))
- **file-io:** walk up for config, fix path semantics, lazy DOM, ENOENT race, plus tests + README ([1563147](https://github.com/d-zero-dev/BurgerEditor/commit/156314723991143cd792cd601b13c8028e91d062))
- **mcp-server:** cache CliContext across tool calls, plus v4 spec and README update ([5cac27b](https://github.com/d-zero-dev/BurgerEditor/commit/5cac27be381d25462351b8a90527a7ac4b442a1d))

### Features

- **cli:** add agent-facing CLI with noun-verb subcommands ([3d8a52b](https://github.com/d-zero-dev/BurgerEditor/commit/3d8a52bffcdc41822d84e2f9df61d8abb17b9069))
- **core:** add block-ops, front matter, and html detection ([4893d02](https://github.com/d-zero-dev/BurgerEditor/commit/4893d023433ce8c8d0723cf4f6e49061376087ee))
- **file-io:** add Node-side package for config and page I/O ([da813ae](https://github.com/d-zero-dev/BurgerEditor/commit/da813ae700cb91d46f7ad5e17d2ae7b49747b167))
- **mcp-server:** add v4 tool surface alongside existing v3 tools ([f4af9f5](https://github.com/d-zero-dev/BurgerEditor/commit/f4af9f50ac59f447b11d281f6ff42e8b81ebc874))

# [4.0.0-alpha.66](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.65...v4.0.0-alpha.66) (2026-05-12)

### Bug Fixes

- **github:** add dist-tag detection to publish workflow ([3007414](https://github.com/d-zero-dev/BurgerEditor/commit/30074148a39556af6f1387cade97a80d2303650c))
- **local:** reject logical paths containing "." or ".." segments ([5e33e20](https://github.com/d-zero-dev/BurgerEditor/commit/5e33e203bf1030a64ababfb9fa7d2e03d5309092))
- **local:** reject logical paths that normalize to empty string ([6c1c6ed](https://github.com/d-zero-dev/BurgerEditor/commit/6c1c6ed84b07ad8d2bf90a16dacae8ffe4289d04))
- **local:** resolve leading-slash logical paths and label leaves with disk id ([477eb13](https://github.com/d-zero-dev/BurgerEditor/commit/477eb1387b696e4f187ee7ae94d50807dca8897f))

### Features

- **local:** add Virtual File Tree mode for flat-id documentRoot layouts ([3784880](https://github.com/d-zero-dev/BurgerEditor/commit/3784880b1ed03ad22de64332ec957258e4445715)), closes [#753](https://github.com/d-zero-dev/BurgerEditor/issues/753) [#754](https://github.com/d-zero-dev/BurgerEditor/issues/754) [#755](https://github.com/d-zero-dev/BurgerEditor/issues/755)
- **local:** format virtualTree boot failure as readable stderr + exit 1 ([733bcdb](https://github.com/d-zero-dev/BurgerEditor/commit/733bcdb2e7ff142639ecad5c06ee9de65abb62ea))
- **repo:** add 7-day cooldown period for npm package releases ([67cf7ad](https://github.com/d-zero-dev/BurgerEditor/commit/67cf7ad4db6091cfb1b3739c218c920c8b345789))

# [4.0.0-alpha.65](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.64...v4.0.0-alpha.65) (2026-04-08)

**Note:** Version bump only for package BurgerEditor_v4

# [4.0.0-alpha.64](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.63...v4.0.0-alpha.64) (2026-03-30)

### Bug Fixes

- **client:** exclude VR test directory from build dts generation ([e006695](https://github.com/d-zero-dev/BurgerEditor/commit/e006695c6448091ceb0b9b6fa5e1d8992068d550))
- **client:** exclude VR test directory from svelte-check ([bc0b1b9](https://github.com/d-zero-dev/BurgerEditor/commit/bc0b1b9f6bbc265c21dfeace4352c8828ccd1c5b))
- **core:** fix ComponentObserver.off, EditorUI.visible, and onChange init ([0513e50](https://github.com/d-zero-dev/BurgerEditor/commit/0513e505603ed4a3f5837c8681e824105935ff00))

# [4.0.0-alpha.63](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.62...v4.0.0-alpha.63) (2026-03-10)

### Bug Fixes

- **core:** use cascade layer priority when merging nested default values in getCustomProperties ([3cb2133](https://github.com/d-zero-dev/BurgerEditor/commit/3cb2133579467d6a87f4829c29ad44a4e5253996))

# [4.0.0-alpha.62](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.61...v4.0.0-alpha.62) (2026-03-10)

### Bug Fixes

- **client:** resolve BlockMenu crash when engine.content is not yet initialized ([0a3957f](https://github.com/d-zero-dev/BurgerEditor/commit/0a3957f0bf91c73de46de2b90e262fa45ba41f20))
- **core:** exclude nested selectors from default value determination in getCustomProperties ([bbfa46a](https://github.com/d-zero-dev/BurgerEditor/commit/bbfa46acee859fcbca8e936ff55b92189ceff46d))
- **core:** fall back to nested defaults when no direct default exists ([8331a63](https://github.com/d-zero-dev/BurgerEditor/commit/8331a639f314c26bbd98df62421189d85dfece31))
- **repo:** resolve svelte parser warning for non-svelte imports in eslint ([98ee228](https://github.com/d-zero-dev/BurgerEditor/commit/98ee22809d24641cff71536ce45cc08876e39e7f))

### Features

- **client:** add EngineState bridge for ComponentObserver reactivity ([cfdf25f](https://github.com/d-zero-dev/BurgerEditor/commit/cfdf25fb8e606008ae0cbe13c08ed5e4670527a9))

# [4.0.0-alpha.61](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.60...v4.0.0-alpha.61) (2026-02-18)

### Bug Fixes

- **core:** migrate disable sentinel from null to empty value ([174edb1](https://github.com/d-zero-dev/BurgerEditor/commit/174edb1cce31d317f68d98d44102e0cce2b161c9))
- **core:** resolve CSS [@layer](https://github.com/layer) order globally across stylesheets ([b59b5a3](https://github.com/d-zero-dev/BurgerEditor/commit/b59b5a337265150a5c8a41ca7f4d226022fb84d1))

# [4.0.0-alpha.60](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.59...v4.0.0-alpha.60) (2026-02-16)

### Features

- **blocks:** add repeat-min-inline-size CSS presets for grid auto-fit/auto-fill ([4c5149d](https://github.com/d-zero-dev/BurgerEditor/commit/4c5149d2d98c2908e4425aae184601b2daf3799d))
- **client:** add repeat-min-inline-size preset selector to block options UI ([a60077a](https://github.com/d-zero-dev/BurgerEditor/commit/a60077a29d20bc8819559eca73b9686d114a1cf6))
- **core:** add repeat-min-inline-size preset support for grid auto-fit/auto-fill ([0cef027](https://github.com/d-zero-dev/BurgerEditor/commit/0cef027c42388f584a4ad30b3a14b2103c49a2d7))

# [4.0.0-alpha.59](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.58...v4.0.0-alpha.59) (2026-02-12)

### Features

- **core:** add CSSScopeRule traversal support in getStyleRules ([250426e](https://github.com/d-zero-dev/BurgerEditor/commit/250426e6bfeda6d45b116e378c2e0600fa8bd57a))
- **core:** support :scope selector inside [@scope](https://github.com/scope) with matching root ([05ba726](https://github.com/d-zero-dev/BurgerEditor/commit/05ba7260b1e68118ea80cb856a21e803587b9776))

# [4.0.0-alpha.58](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.57...v4.0.0-alpha.58) (2026-02-05)

### Bug Fixes

- **blocks:** replace unset with revert for image aspectRatio ([9a9c99e](https://github.com/d-zero-dev/BurgerEditor/commit/9a9c99eb230818797d79f2f495b22f146bf00b29))

# [4.0.0-alpha.57](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.56...v4.0.0-alpha.57) (2026-02-03)

### Bug Fixes

- **frozen-patty:** set value via attribute for custom elements so it is reflected ([33e6a83](https://github.com/d-zero-dev/BurgerEditor/commit/33e6a83b5feeb4375fd8f9ae5c1c5028a75bc12d))
- **local:** preserve order of imported blocks when inserting after container ([b1b5c3d](https://github.com/d-zero-dev/BurgerEditor/commit/b1b5c3d9c6118ff3c8e1d2b27c9a0e91a289ce11))

# [4.0.0-alpha.56](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.55...v4.0.0-alpha.56) (2026-01-23)

### Bug Fixes

- **custom-element:** insert text-only container before alert message ([14bf8c7](https://github.com/d-zero-dev/BurgerEditor/commit/14bf8c78b96f63014a367a1872384a10a0f62bc7))
- **custom-element:** sync UI state on dialog open and mode changes ([7f26621](https://github.com/d-zero-dev/BurgerEditor/commit/7f266217ca0fbf0de3ace7e3e73ee76d182a67e8))

### Features

- **client:** add container query support to fieldset elements ([acbe312](https://github.com/d-zero-dev/BurgerEditor/commit/acbe312865289e725e541698a452a9e7f73e9322))

# [4.0.0-alpha.55](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.54...v4.0.0-alpha.55) (2026-01-23)

### Bug Fixes

- **client:** adjust select element padding for experimental mode selector ([a86bf75](https://github.com/d-zero-dev/BurgerEditor/commit/a86bf75a7ca1d47ebc825b95e2c3cfa35d86bf04))
- **custom-element:** adapt structure change warning message based on experimental flag ([7740886](https://github.com/d-zero-dev/BurgerEditor/commit/7740886eb5fe3483debf050568a8043ffe05c1a8))

### Features

- **client:** pass experimental.itemOptions.wysiwyg.enableTextOnlyMode to custom element ([1101db6](https://github.com/d-zero-dev/BurgerEditor/commit/1101db656215c37e873b8af1e14140021d5a2451))
- **core:** add experimental.itemOptions.wysiwyg.enableTextOnlyMode config option ([6202eb1](https://github.com/d-zero-dev/BurgerEditor/commit/6202eb1e6cbdbc10e216a5e8c1739672ff377689))
- **custom-element:** add experimental.textOnlyMode option for conditional UI ([1f7fda8](https://github.com/d-zero-dev/BurgerEditor/commit/1f7fda80a5fd6adfac5122855e7e82f545486b54))
- **custom-element:** disable WYSIWYG buttons in HTML and text-only modes ([06714c9](https://github.com/d-zero-dev/BurgerEditor/commit/06714c9a88613d0f07f3340b86ed2de4e3f1f63e))

# [4.0.0-alpha.54](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.53...v4.0.0-alpha.54) (2026-01-22)

### Bug Fixes

- **core:** include generalCSS in WYSIWYG editor dialog stylesheet ([52f819e](https://github.com/d-zero-dev/BurgerEditor/commit/52f819e73bf194c66f46d44303d0ad2a737458d0))

### Features

- **blocks:** add paragraph alignment styles to general.css ([6f2a50e](https://github.com/d-zero-dev/BurgerEditor/commit/6f2a50ea8b4d6d728549bf28fdbdb89a738c0e87))
- **custom-element:** add subscript, superscript, and paragraph alignment ([4eb0ca6](https://github.com/d-zero-dev/BurgerEditor/commit/4eb0ca6d33fcbc18a3654afb8c4860764886d094))

# [4.0.0-alpha.53](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.52...v4.0.0-alpha.53) (2026-01-22)

### Features

- **client:** add paste functionality to block catalog dialog ([3512478](https://github.com/d-zero-dev/BurgerEditor/commit/35124780830703e462c203c6c401db492f46a1ae))

# [4.0.0-alpha.52](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.51...v4.0.0-alpha.52) (2026-01-21)

### Features

- **blocks:** add auto-fit to all grid layouts in default catalog ([f94204c](https://github.com/d-zero-dev/BurgerEditor/commit/f94204c86e560777a03401cd67914c7c65dba1a1))
- **local:** export getUserConfig and createHealthChecker for 3rd party use ([17a84e4](https://github.com/d-zero-dev/BurgerEditor/commit/17a84e4f93330ef175ef163fe10275a0d332dfcf))

# [4.0.0-alpha.51](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.50...v4.0.0-alpha.51) (2026-01-16)

### Features

- **client:** add linkarea checkbox to block options ([c6ee2ee](https://github.com/d-zero-dev/BurgerEditor/commit/c6ee2ee23bb7c81a6285c5ade863925038e437ee))
- **core:** add linkarea option to container props ([e283d89](https://github.com/d-zero-dev/BurgerEditor/commit/e283d892956057a3f17c60e0975875eff6fdc7d2))

# [4.0.0-alpha.50](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.49...v4.0.0-alpha.50) (2026-01-15)

### Features

- **local:** add programmatic file upload API ([ddaf8a0](https://github.com/d-zero-dev/BurgerEditor/commit/ddaf8a0013d83d7d736efe3d7a36d475b1d07f14))

# [4.0.0-alpha.49](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.48...v4.0.0-alpha.49) (2026-01-15)

### Features

- **core:** export exportStyleOptions function ([02ebc4c](https://github.com/d-zero-dev/BurgerEditor/commit/02ebc4c940382745be24c57e843778951da114cb))
- **inspector:** create new package for HTML inspection utilities ([fa418c8](https://github.com/d-zero-dev/BurgerEditor/commit/fa418c80f52148811fbb513875b4a3b3e3664058))
- **local:** add bge search command for CSS variable search ([9e4fd1a](https://github.com/d-zero-dev/BurgerEditor/commit/9e4fd1a748f24423943bdcefaf3a9a36d2896550))
- **runtime:** create new package for browser runtime functionality ([00446ea](https://github.com/d-zero-dev/BurgerEditor/commit/00446ea41fc8ee2c579e761526fc222de7a3d307))

# [4.0.0-alpha.48](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.47...v4.0.0-alpha.48) (2026-01-08)

### Bug Fixes

- **client:** fix style extension select showing wrong value when before default ([700eae2](https://github.com/d-zero-dev/BurgerEditor/commit/700eae280d1709c005368c3b67376dae96c83993))

# [4.0.0-alpha.47](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.46...v4.0.0-alpha.47) (2026-01-06)

### Features

- **local:** add Front Matter editor above BurgerEditor ([08a6f32](https://github.com/d-zero-dev/BurgerEditor/commit/08a6f328d26c88d9dff7aa529ec5e51ff8e7f161))

# [4.0.0-alpha.46](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.45...v4.0.0-alpha.46) (2026-01-06)

### Bug Fixes

- **local:** normalize path ending with / to /index.html in content save endpoint ([db99886](https://github.com/d-zero-dev/BurgerEditor/commit/db998860e1fc945ad4bf54a942f7ae40c4b3557d))

### Features

- **local:** make indexFileName configurable ([bd9cda5](https://github.com/d-zero-dev/BurgerEditor/commit/bd9cda59a1ae3d8080eed132de3b166bc0a29686))

# [4.0.0-alpha.45](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.44...v4.0.0-alpha.45) (2025-12-26)

### Features

- **core:** add comparePriority utility function ([35f5689](https://github.com/d-zero-dev/BurgerEditor/commit/35f5689b1605433d4bfd3ef788ff06f169eb4576))
- **core:** add id parameter to stylesheet management ([678b012](https://github.com/d-zero-dev/BurgerEditor/commit/678b0121414bbd717a5edef13aa7e0252573d303))
- **core:** support CSS layer priority in custom property resolution ([69eb47c](https://github.com/d-zero-dev/BurgerEditor/commit/69eb47cd815edeb7f6a8b0425888c43f24614abb))

# [4.0.0-alpha.44](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.43...v4.0.0-alpha.44) (2025-12-25)

### Bug Fixes

- **blocks:** correct initial button kind data ([cb23669](https://github.com/d-zero-dev/BurgerEditor/commit/cb236696a94f705992ce6b6633ad366d8b0bf829))
- **core:** apply item initial values from catalog options ([f54500d](https://github.com/d-zero-dev/BurgerEditor/commit/f54500dcb166dde8e230615a271001ae5c20121f))

# [4.0.0-alpha.43](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.42...v4.0.0-alpha.43) (2025-12-24)

### Bug Fixes

- **mcp-server:** fix vitest import path ([bfae4a5](https://github.com/d-zero-dev/BurgerEditor/commit/bfae4a5118c6409d42b065b3fe54a6ba171d93d0))

# [4.0.0-alpha.42](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.41...v4.0.0-alpha.42) (2025-12-11)

### Features

- **custom-element:** add mode switch lock on structure change ([641d2a8](https://github.com/d-zero-dev/BurgerEditor/commit/641d2a80d320691f9ea47f16af0981d567793a3a))
- **frozen-patty:** add normalizeIndent function ([81fcc86](https://github.com/d-zero-dev/BurgerEditor/commit/81fcc861699bddc96694f9df8a884c0b477718b2))
- **utils:** add normalizeHtmlStructure function ([ca1ad19](https://github.com/d-zero-dev/BurgerEditor/commit/ca1ad19c1a54ddcb5db4f63e852984f16030c7db))

# [4.0.0-alpha.34](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.33...v4.0.0-alpha.34) (2025-12-01)

### Bug Fixes

- **core:** avoid ItemEditorDialog instantiation in render ([980df40](https://github.com/d-zero-dev/BurgerEditor/commit/980df40bcb556edc01ffde0123fa0e09f36a939e))

# [4.0.0-alpha.33](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.32...v4.0.0-alpha.33) (2025-12-01)

### Bug Fixes

- **core:** reuse ComponentObserver instance for performance ([cd97e46](https://github.com/d-zero-dev/BurgerEditor/commit/cd97e469a71b686b7215097c4b0b88a6ca593d37))

# [4.0.0-alpha.32](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.31...v4.0.0-alpha.32) (2025-12-01)

### Bug Fixes

- **blocks:** add null safety checks in image item beforeOpen ([0c2a193](https://github.com/d-zero-dev/BurgerEditor/commit/0c2a193c3f395ac00f2345011af17cec3fc61e91))
- **blocks:** initialize width state maxNumber and CSS width ([36b28b5](https://github.com/d-zero-dev/BurgerEditor/commit/36b28b5c230119fe808592392cce439cf91f9dfb))
- **client:** set width for number input in label-output span ([0a6e626](https://github.com/d-zero-dev/BurgerEditor/commit/0a6e626534161287fe48b566070a94abf0d23c5c))
- **core:** add instance ID to ComponentObserver events ([17741ac](https://github.com/d-zero-dev/BurgerEditor/commit/17741acaebc528bd33148e0d15613dd068a45b57))
- **core:** change cleanup hook to array in EditorDialog ([1d03c2c](https://github.com/d-zero-dev/BurgerEditor/commit/1d03c2c03f2e1af5fc0fb3c1ac151817927739b4))
- **core:** clear template when opening item editor dialog ([5b95967](https://github.com/d-zero-dev/BurgerEditor/commit/5b95967f85c2053319066221db46f64ae69b8f60))
- **core:** correct cancel check in EditorDialog open method ([c81122b](https://github.com/d-zero-dev/BurgerEditor/commit/c81122bf156f35a08e3f950310756c4d6356582e))
- **core:** correct elMap type definition in Item class ([a8fd468](https://github.com/d-zero-dev/BurgerEditor/commit/a8fd468abe88c9a806ef65c227674514b314d31b))
- **core:** correct onOpen callback return value logic ([1885853](https://github.com/d-zero-dev/BurgerEditor/commit/1885853fec25b6a765418420cfab101dcee55905))
- **core:** handle checkbox value in item editor dialog ([05c3275](https://github.com/d-zero-dev/BurgerEditor/commit/05c3275536c6463b97d75b4b593b0af2c64f2cd2))
- **core:** improve class list processing in block options ([156b730](https://github.com/d-zero-dev/BurgerEditor/commit/156b7307b00fb31ea49fc40337c2ba533f5713f3))
- **core:** replace return with continue in item editor dialog loop ([61b1724](https://github.com/d-zero-dev/BurgerEditor/commit/61b1724ad998ce6fbade0d7ff0e7cc5bd7ce596c))
- **core:** trim id value and return null when empty in block options ([a682bfb](https://github.com/d-zero-dev/BurgerEditor/commit/a682bfb194195dd3fbeee645f55bee894f94e47a))
- **frozen-patty:** apply type conversion for custom attr name shorthand notation ([48de87c](https://github.com/d-zero-dev/BurgerEditor/commit/48de87cc5d2b0e8f1e5b41c7decc88fde493b41d))

### Features

- **blocks:** add css property to width state debug output ([be74a64](https://github.com/d-zero-dev/BurgerEditor/commit/be74a647572e5c19a8b5bf5c52bdf59a8f899305))
- **blocks:** add debug flag to control console error output ([d60b505](https://github.com/d-zero-dev/BurgerEditor/commit/d60b505f3f41a641ae25155148c7963274bd7343))
- **blocks:** disable size fieldset during image loading ([75b5730](https://github.com/d-zero-dev/BurgerEditor/commit/75b57305ad98f0797c2b4901a5a2c286f75c6a85))
- **blocks:** notify css-width update via componentObserver ([821dd13](https://github.com/d-zero-dev/BurgerEditor/commit/821dd13fb1129a717eba9e966ece1455b6dca660))

# [4.0.0-alpha.31](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.30...v4.0.0-alpha.31) (2025-11-26)

### Bug Fixes

- **blocks:** correct relative paths in README links ([71096da](https://github.com/d-zero-dev/BurgerEditor/commit/71096dae67cfe8e83bd40d7fde5ae33413b1bf30))
- **core:** add support for output elements in ItemEditorDialog ([24f4b7b](https://github.com/d-zero-dev/BurgerEditor/commit/24f4b7bff72de7ceb9768e3cfd077e33191f90ea))

### Features

- **core:** add max method and improve onChange handler in ItemEditorDialog ([5a614ee](https://github.com/d-zero-dev/BurgerEditor/commit/5a614ee237bd913c4b70cd04c059e71c3607a693))

# [4.0.0-alpha.30](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.29...v4.0.0-alpha.30) (2025-11-13)

### Bug Fixes

- **blocks:** set image margin-inline to auto ([180dfb2](https://github.com/d-zero-dev/BurgerEditor/commit/180dfb2f3043912fb2e7591c4ac3a0e65cad1018))
- **local:** ensure directory exists before saving file ([0b4c6e4](https://github.com/d-zero-dev/BurgerEditor/commit/0b4c6e4880d17ddeedfc0d87229ee9aca0ffbcc6))

# [4.0.0-alpha.29](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.28...v4.0.0-alpha.29) (2025-10-22)

### Features

- **core:** add XSS sanitization with opt-out support ([cfb41c3](https://github.com/d-zero-dev/BurgerEditor/commit/cfb41c35ee0b5682a5a13b4526f8ab2bd292162d))

# [4.0.0-alpha.28](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.27...v4.0.0-alpha.28) (2025-10-22)

### Features

- **blocks:** add import item for HTML file import ([c7684ed](https://github.com/d-zero-dev/BurgerEditor/commit/c7684eda4426253d4de645ebf10399d33160e5ba))
- **core:** add unknown-content fallback for missing item seeds ([5987139](https://github.com/d-zero-dev/BurgerEditor/commit/5987139d314383f59b60d1d477ef0fcf1d91b7da))
- **core:** handle missing editor template gracefully for unknown-content items ([2c9d3dd](https://github.com/d-zero-dev/BurgerEditor/commit/2c9d3ddc30f46f5e4d56eb39a10838a1c7b11037))
- **core:** move createItem helper to core package ([633e2f1](https://github.com/d-zero-dev/BurgerEditor/commit/633e2f1d8502ddae79c823c410586ec9bd00e51a))
- **local:** add block import functionality ([e4d8aac](https://github.com/d-zero-dev/BurgerEditor/commit/e4d8aac5e1bd47549de6fe2bd36d777edcabacb2))
- **local:** add enableImportBlock configuration option ([3007e5d](https://github.com/d-zero-dev/BurgerEditor/commit/3007e5d3b046b9797f8a34b5b9236f7133e559e5))

# [4.0.0-alpha.27](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.26...v4.0.0-alpha.27) (2025-10-08)

### Bug Fixes

- **core:** handle JSDOM CSSStyleDeclaration iteration ([2f1ccc6](https://github.com/d-zero-dev/BurgerEditor/commit/2f1ccc633ed03c2e6961aae9d6e5ebc8d60698a8))

# [4.0.0-alpha.26](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.25...v4.0.0-alpha.26) (2025-10-08)

### Bug Fixes

- **core:** apply frame semantics during block creation ([af29386](https://github.com/d-zero-dev/BurgerEditor/commit/af293868c49dc0a10986a0fa7c7cf2649e9e8a83))

### Features

- **core:** add render function for block rendering ([ae5b84b](https://github.com/d-zero-dev/BurgerEditor/commit/ae5b84b78e1f3b71ed067e7cc393df3cef76e7d2))

# [4.0.0-alpha.25](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.24...v4.0.0-alpha.25) (2025-09-19)

### Bug Fixes

- **blocks:** remove unnecessary border property from options container ([1bc5c3e](https://github.com/d-zero-dev/BurgerEditor/commit/1bc5c3e71dad05fd5911d078d9c3aeafa1c0f988))

# [4.0.0-alpha.24](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.23...v4.0.0-alpha.24) (2025-09-19)

### Bug Fixes

- **core:** remove unnecessary break statement in getStyleRules ([c3c4d92](https://github.com/d-zero-dev/BurgerEditor/commit/c3c4d92bb57e9ea1463739206ce0be15b822cd86))

# [4.0.0-alpha.23](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.22...v4.0.0-alpha.23) (2025-09-19)

### Bug Fixes

- **local:** move @burger-editor/blocks from devDependencies to dependencies ([2be62e3](https://github.com/d-zero-dev/BurgerEditor/commit/2be62e300381bb7a9b744527e52dff195d8802cf))

# [4.0.0-alpha.22](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.21...v4.0.0-alpha.22) (2025-09-19)

**Note:** Version bump only for package BurgerEditor_v4

# [4.0.0-alpha.21](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.20...v4.0.0-alpha.21) (2025-09-19)

### Bug Fixes

- **client:** pass engine parameter to updateGridItems ([f821e3c](https://github.com/d-zero-dev/BurgerEditor/commit/f821e3ccf4ff5abd960d5f8ff009cf90ebf5a941))
- **client:** preserve element styles during replace animation ([c489d73](https://github.com/d-zero-dev/BurgerEditor/commit/c489d731ec3f0f0105df004df2f0e3631b5a4569))

### Features

- **blocks:** enhance button item editor with icon support ([b55ad84](https://github.com/d-zero-dev/BurgerEditor/commit/b55ad844591006f87f6c4ac622953e4c9cda701d))
- **blocks:** implement new data-driven block catalog system ([6bd0b0e](https://github.com/d-zero-dev/BurgerEditor/commit/6bd0b0e8098f28c7f40eaebd6097ca86b5377b89))
- **core:** add HTML to block data parsing functionality ([d65be4e](https://github.com/d-zero-dev/BurgerEditor/commit/d65be4e204b31c19447fef586738a28d7ef431ad))
- **core:** add new block definition system ([cb3b56b](https://github.com/d-zero-dev/BurgerEditor/commit/cb3b56b3f6b4142cddb5c3018efd0a8c12f6013d))
- **core:** add plain structured block element creation ([113de51](https://github.com/d-zero-dev/BurgerEditor/commit/113de51e0ca9ed39ffcb68b1751174a5ce81cc44))
- **core:** add setOptions method to EditorDialog ([fd09e73](https://github.com/d-zero-dev/BurgerEditor/commit/fd09e73e0a81abe2a5aced4dee4c7e2e070fdfef))
- **core:** enhance Item class for new architecture ([d041d24](https://github.com/d-zero-dev/BurgerEditor/commit/d041d24cc9a5cbb1c465fc8440004ede9338e010))
- **core:** rewrite BurgerBlock for new architecture ([de5c416](https://github.com/d-zero-dev/BurgerEditor/commit/de5c4169c71573c49c8d3f1414a293d59d93d5a9))
- **core:** rewrite BurgerEditorEngine for new architecture ([392e5e8](https://github.com/d-zero-dev/BurgerEditor/commit/392e5e841e7db99b61388884a3ddf2292ee007d7))
- **local:** add custom catalog test configuration ([3af60fc](https://github.com/d-zero-dev/BurgerEditor/commit/3af60fc98347f6737e90daee5c5dfe19ad329aa3))

# [4.0.0-alpha.20](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.19...v4.0.0-alpha.20) (2025-09-11)

### Bug Fixes

- **blocks:** improve immutable container flex layout structure ([8f732b7](https://github.com/d-zero-dev/BurgerEditor/commit/8f732b7e10b685918ebd9c92f111769e2ef12f52))
- **repo:** add npmClient yarn to lerna.json to include yarn.lock in publish commits ([f2d8ce0](https://github.com/d-zero-dev/BurgerEditor/commit/f2d8ce098da93ce8f7fc4ea8bba60e7f98785455))

# [4.0.0-alpha.19](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.18...v4.0.0-alpha.19) (2025-09-11)

### Bug Fixes

- **blocks:** resolve inline 2 columns sizing issues ([737155e](https://github.com/d-zero-dev/BurgerEditor/commit/737155ee9ffa5b88635c83cd331276a994dca372))
- **blocks:** wrap content-navigation items with data-bge-group ([9389172](https://github.com/d-zero-dev/BurgerEditor/commit/9389172f24d1b21747ca0f2725b488ecf7f8c425))

# [4.0.0-alpha.18](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.17...v4.0.0-alpha.18) (2025-09-11)

### Bug Fixes

- **blocks:** improve item layout with flexbox alignment and stretching ([64185c9](https://github.com/d-zero-dev/BurgerEditor/commit/64185c9296983ec916ffc185aa8b3d34f9b43176))
- **client:** exclude float container type from semantic frame selection ([11f3eee](https://github.com/d-zero-dev/BurgerEditor/commit/11f3eee5ebeda27d02f376b377e8111428368c2b))
- **core:** improve custom property extraction from CSS rules ([17c3658](https://github.com/d-zero-dev/BurgerEditor/commit/17c36584ae954a0b463fff45fd92364a4890b753))
- **custom-element:** use exact versions for TipTap packages ([ee95203](https://github.com/d-zero-dev/BurgerEditor/commit/ee952030a10823ede36eb84ca4da01032283c788))
- **frozen-patty:** handle string boolean values in checkbox setContent ([2e8f532](https://github.com/d-zero-dev/BurgerEditor/commit/2e8f532c8e67923e55f333a9c65b4505df0ed149))

### Features

- **blocks:** add content-navigation block with grid:4 layout and 8 in-page buttons ([3435d76](https://github.com/d-zero-dev/BurgerEditor/commit/3435d76888ca2d99850e1c575a98ed8acb4c2d36))
- **blocks:** add CSS support for auto-fill grid layout ([daa51a2](https://github.com/d-zero-dev/BurgerEditor/commit/daa51a27ac2db945a8a61daeb94be99e20504d36))
- **blocks:** add default catalog for centralized block management ([e1c23d1](https://github.com/d-zero-dev/BurgerEditor/commit/e1c23d1efa0e2df7a5bb9ea549722c3bbfc08716))
- **blocks:** add horizontal scroll option to table item ([cd758b9](https://github.com/d-zero-dev/BurgerEditor/commit/cd758b91eb0c6f7ff915cdf37f00124bb53a5771))
- **blocks:** add in-page link kind option to button item ([da66803](https://github.com/d-zero-dev/BurgerEditor/commit/da66803c02d0394a3e4e6aff0abb1efea167e795))
- **blocks:** add subtext property to button item ([d517356](https://github.com/d-zero-dev/BurgerEditor/commit/d5173565116082624bf9e9f98bb1b2ca4f4c30d9))
- **blocks:** add text link type option to button item ([ea1f1fb](https://github.com/d-zero-dev/BurgerEditor/commit/ea1f1fbfc9cc487ee963ee8fc4ab2b2277a1d83a))
- **blocks:** add text-image-text block ([b2e3466](https://github.com/d-zero-dev/BurgerEditor/commit/b2e34660d82c27e93e5c3cbd8c34bfd0c2c3826a))
- **blocks:** improve gap control with separate row and column gaps ([26de58b](https://github.com/d-zero-dev/BurgerEditor/commit/26de58b64d5666ee12b8a9e293d9a9b67feae5dd))
- **blocks:** make button kind options configurable via bgeconfig ([cda6b71](https://github.com/d-zero-dev/BurgerEditor/commit/cda6b714ee04b977d71acd5df23e7983ae2f524f))
- **client,blocks:** add semantic container frame UI and styles ([f8a10d4](https://github.com/d-zero-dev/BurgerEditor/commit/f8a10d4902c5895cd07de5d2461039e20bb0f34f))
- **client,core:** add container type selection to block options ([2f766f6](https://github.com/d-zero-dev/BurgerEditor/commit/2f766f6038dfd431edc8aafc9fc6df95ed6bd302))
- **client:** hide inline layout options for immutable single-item blocks ([de71f00](https://github.com/d-zero-dev/BurgerEditor/commit/de71f00937da23834c039c8f8111d3ffda9c5307))
- **client:** update UI to select box for autoRepeat options ([768de75](https://github.com/d-zero-dev/BurgerEditor/commit/768de758dce03339c618da5fa2bad6c5b2944b26))
- **core:** add autoRepeat property to ContainerProps ([9d489df](https://github.com/d-zero-dev/BurgerEditor/commit/9d489dfef100779690f7c1f2533feb596e01bd8d))
- **core:** add changeFrameSemantics method to BurgerBlock ([3a8f4e4](https://github.com/d-zero-dev/BurgerEditor/commit/3a8f4e4d63c7b5416935b75328c2cbd16333eb02))
- **core:** add frameSemantics support to container properties ([50071d0](https://github.com/d-zero-dev/BurgerEditor/commit/50071d036f0de7bdeb4053312cb7cc71a3b42bfa))
- **core:** add SelectableValue type and experimental config support ([d017626](https://github.com/d-zero-dev/BurgerEditor/commit/d0176269050f23fb144d44cf9c740a862a85389b))
- **core:** implement autoRepeat parsing and serialization ([17c509d](https://github.com/d-zero-dev/BurgerEditor/commit/17c509d8d0e4d70bd0751c7607f54e4b7c50cd16))
- **core:** implement health monitoring system with offline detection ([feec3fc](https://github.com/d-zero-dev/BurgerEditor/commit/feec3fca1c7b6e4200ba8072ddbd1923e14abfcc))
- **core:** implement health monitoring system with offline detection ([157baa6](https://github.com/d-zero-dev/BurgerEditor/commit/157baa6ff0cf9fe4a6bce587a8f77505ca996efc))
- **core:** update BlockOptionsDialog for autoRepeat ([d807942](https://github.com/d-zero-dev/BurgerEditor/commit/d8079429ca7d9b6f1571563ec3cbbcceca248b9d))
- **custom-element:** add image support to WYSIWYG editor ([88e1f6b](https://github.com/d-zero-dev/BurgerEditor/commit/88e1f6b5331d7521e5811ff1cf9b40888f4b3908))
- **local:** add experimental button kind config support ([bd7e7fc](https://github.com/d-zero-dev/BurgerEditor/commit/bd7e7fccda3008f097952293bb22202b8bfecbda))
- **local:** add health check API and client integration ([cec6a40](https://github.com/d-zero-dev/BurgerEditor/commit/cec6a40857baf35556bf02363a12822faece7025))
- **local:** add health check API and client integration ([894e441](https://github.com/d-zero-dev/BurgerEditor/commit/894e441b89111f0fcbf256c67d6f66299c05b86a))
- **local:** add text-image-text block to card category ([e12d211](https://github.com/d-zero-dev/BurgerEditor/commit/e12d21177d0139081197bb01599040a6300f2b58))
- **local:** use default catalog from blocks package instead of inline definition ([ff14891](https://github.com/d-zero-dev/BurgerEditor/commit/ff148913c53eabb58a5607316a951a747d98804b))
- **utils:** add generic merge utility with Mergeable type ([5d432a6](https://github.com/d-zero-dev/BurgerEditor/commit/5d432a6dce0c7505e0a05bb7d92421e59b5d96ac))

# [4.0.0-alpha.17](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.16...v4.0.0-alpha.17) (2025-08-25)

### Bug Fixes

- **blocks:** correct image sizing in style.css ([7d18b40](https://github.com/d-zero-dev/BurgerEditor/commit/7d18b4022e3a57c9d95d8ebacbaa6d5b284d4c29))
- **core:** resolve issue with initial property definitions in get-custom-properties ([3e3c3b8](https://github.com/d-zero-dev/BurgerEditor/commit/3e3c3b8e0bd632115de07ece713477b982cbf204))

### Features

- **blocks:** add flexbox styles for wysiwyg elements ([252d69c](https://github.com/d-zero-dev/BurgerEditor/commit/252d69c6d249b1be0d77800a56359bbdb24ee03d))
- **blocks:** update scope selector and adjust container styles ([62d4f2b](https://github.com/d-zero-dev/BurgerEditor/commit/62d4f2baa876e61e46941545ce270f999e0fb61d))
- **core:** change scope selector for custom properties ([d53552c](https://github.com/d-zero-dev/BurgerEditor/commit/d53552c17420ea5d0e3d1fd395654a45afc9ba43))
- **core:** enhance custom property retrieval with nested scope support ([abcd22c](https://github.com/d-zero-dev/BurgerEditor/commit/abcd22cf1afeb0cf1d7fd6404d52ec5034613381))

# [4.0.0-alpha.16](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.15...v4.0.0-alpha.16) (2025-08-22)

### Features

- **blocks:** add initial properties to image elements ([812ffea](https://github.com/d-zero-dev/BurgerEditor/commit/812ffea991ed10988984855f9157c3c2df1e1fb9))

# [4.0.0-alpha.15](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.14...v4.0.0-alpha.15) (2025-08-22)

### Bug Fixes

- **blocks:** change value of --bge-auto-fit-base-width ([cffab33](https://github.com/d-zero-dev/BurgerEditor/commit/cffab33265d3a15c2ae036dd685b1c23b6d8cf7d))
- **blocks:** remove bge-options-border ([88fadfe](https://github.com/d-zero-dev/BurgerEditor/commit/88fadfe2325361e482e1332828063f140b46e475))

### Features

- **client:** update block options to match new specs ([097a505](https://github.com/d-zero-dev/BurgerEditor/commit/097a505bc6057f58582eca7628a3ec2850cc8a89))
- **core, local:** add sampleFilePath support ([aff164b](https://github.com/d-zero-dev/BurgerEditor/commit/aff164bc2e05ea13b2195c53564f8142235a7b2a))
- **core:** add debug mode data logging ([5b8d826](https://github.com/d-zero-dev/BurgerEditor/commit/5b8d8265969aab6a75fa33b509bd42fb8cae7ecc))
- **local:** add newFileContent option for file template ([156ce0d](https://github.com/d-zero-dev/BurgerEditor/commit/156ce0d1b1185db1cb1263173157efc2f3a0433c))

# [4.0.0-alpha.14](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.13...v4.0.0-alpha.14) (2025-08-14)

### Bug Fixes

- **mcp-server:** resolve zod v4 compatibility issue ([a65cf4a](https://github.com/d-zero-dev/BurgerEditor/commit/a65cf4a77f616e31b1d8a6466cd040c38997c428))

### Features

- **local:** implement Front Matter support for HTML files ([29aa6c6](https://github.com/d-zero-dev/BurgerEditor/commit/29aa6c670689ffc894916b248f774038d76fc611))

# [4.0.0-alpha.13](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.12...v4.0.0-alpha.13) (2025-08-13)

### Features

- **local:** add assetsRoot option for separate asset management ([9c09486](https://github.com/d-zero-dev/BurgerEditor/commit/9c094862be7067a39b07b536e2af79e04e633a86))

# [4.0.0-alpha.12](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.11...v4.0.0-alpha.12) (2025-08-08)

### Bug Fixes

- **blocks:** add inline-size 100% to container elements ([4917b5e](https://github.com/d-zero-dev/BurgerEditor/commit/4917b5e600e0eb315853a5d5ec899804d2e98480))
- **blocks:** improve button template structure ([2acd829](https://github.com/d-zero-dev/BurgerEditor/commit/2acd829bdac8d38bc841db63d7a5dbf4a115b0c7))
- **custom-element:** update button-like-link content structure from inline to paragraph ([49a750c](https://github.com/d-zero-dev/BurgerEditor/commit/49a750cbdcaaa12c4d873d296f53cd077b3b590c))
- **github:** resolve Yarn version conflict in CI workflow ([4714dea](https://github.com/d-zero-dev/BurgerEditor/commit/4714dea324282460601ef0d259445ae2b1299d9f))

### Features

- **blocks:** add customizable gap options system ([6257ee1](https://github.com/d-zero-dev/BurgerEditor/commit/6257ee17e0d624c61403f6484b0276c27a7eaafc))
- **blocks:** add default-gutter option for padding-inline ([ef3d893](https://github.com/d-zero-dev/BurgerEditor/commit/ef3d8937a8d5e022fd374c64101e6cf13694d738))
- **blocks:** add responsive width options for container elements ([601f2a4](https://github.com/d-zero-dev/BurgerEditor/commit/601f2a47ae12424316d5037f91d0b1450a6b665e))
- **blocks:** split padding into block and inline variants ([804e331](https://github.com/d-zero-dev/BurgerEditor/commit/804e3313569e15a8dcb8ad77f53729c325e78eb2))
- **blocks:** update CSS custom properties to use double dash separator ([0a37b40](https://github.com/d-zero-dev/BurgerEditor/commit/0a37b40623efbf27e044358c8775fb3310c1692e))
- **core:** change CSS custom property separator from single dash to double dash ([d023d3c](https://github.com/d-zero-dev/BurgerEditor/commit/d023d3cc16dc7f80d1e5ae8562f7f729d8814cc9))

### BREAKING CHANGES

- **core:** CSS custom property naming convention changed from

--bge-options-category-value to --bge-options-category--value

for better readability and parsing

# [4.0.0-alpha.11](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.10...v4.0.0-alpha.11) (2025-08-01)

### Features

- **custom-element:** add wrapper element support for wysiwyg editor ([33bc035](https://github.com/d-zero-dev/BurgerEditor/commit/33bc03545019a4a79b011933c3fb062481940d32))
- **custom-element:** support multiple extensions in bge-wysiwyg-editor-element ([db4891a](https://github.com/d-zero-dev/BurgerEditor/commit/db4891aa9c0a9fcb97c76248d56e8d93ff51f746))

# [4.0.0-alpha.10](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.9...v4.0.0-alpha.10) (2025-08-01)

### Bug Fixes

- **blocks:** prevent fetching image with undefined path ([dc2f50a](https://github.com/d-zero-dev/BurgerEditor/commit/dc2f50aae08dc06b8d43fc3760ceb76f293ac719))
- **client:** adjust font size in UI styles ([7976056](https://github.com/d-zero-dev/BurgerEditor/commit/7976056f40ac058ba9d264bb90ddf47c2e06761f))
- **client:** correct tab border radius properties ([7b4dab0](https://github.com/d-zero-dev/BurgerEditor/commit/7b4dab067c46317d1f1762f0c1f33c29a664995b))
- **client:** validate page number in paginate function ([bc050dc](https://github.com/d-zero-dev/BurgerEditor/commit/bc050dcb645292c2740fc00d102bc9ea54aa48de))
- **core:** resolve updateGridItems bug by correcting DOM element selection ([c6293ba](https://github.com/d-zero-dev/BurgerEditor/commit/c6293baac8512b93c356c8102391aa72b0e429b9))
- **custom-element:** add defining property to descriptionList schema ([ac80688](https://github.com/d-zero-dev/BurgerEditor/commit/ac80688e91bb774d16023c7734255f39d77f8036))
- **custom-element:** reorder BgeWysiwygEditorKit extension loading ([b109d7d](https://github.com/d-zero-dev/BurgerEditor/commit/b109d7df9c4fbc11b085229a9c123e3dd74360a7))
- **frozen-patty:** remove duplicate paths in picture elements ([4c0de54](https://github.com/d-zero-dev/BurgerEditor/commit/4c0de54920a9063edb4b46fb2129a42c9f9967a6))

### Features

- **blocks:** add disclosure block and details item for collapsible content ([6405279](https://github.com/d-zero-dev/BurgerEditor/commit/640527936ba92403e52a91913347717e3e1bf404))
- **blocks:** replace wysiwyg editor with custom element implementation ([c797c01](https://github.com/d-zero-dev/BurgerEditor/commit/c797c01f458357e3928a1551920179c8a761be8d))
- **client:** improve wysiwyg editor spacing and configure stylelint for custom elements ([ff47f4b](https://github.com/d-zero-dev/BurgerEditor/commit/ff47f4b08a0b36cc13559761bfbd7ecbe0e8a531))
- **core:** add async support to item editor open functionality ([62460a9](https://github.com/d-zero-dev/BurgerEditor/commit/62460a986685f132fd498de91847a199919b67e7))
- **core:** add auto-fit grid layout functionality ([09afd9f](https://github.com/d-zero-dev/BurgerEditor/commit/09afd9f8cdd548f00532b79776b104e2b6ddb1ce))
- **core:** add content stylesheet caching to ItemEditorDialog ([f2192bf](https://github.com/d-zero-dev/BurgerEditor/commit/f2192bf52efafba9068222654317cf24a4c9d777))
- **core:** add getCustomProperty function for single property retrieval ([3ac2a37](https://github.com/d-zero-dev/BurgerEditor/commit/3ac2a370e7bb98b6304a83ffa4d737681eb304d6))
- **core:** enhance editor dialog to support shadow DOM elements ([069d9c6](https://github.com/d-zero-dev/BurgerEditor/commit/069d9c65d39cbfa990e95c3a6f677f94a1d50801))
- **core:** integrate custom element initialization and dependency ([1e0fd02](https://github.com/d-zero-dev/BurgerEditor/commit/1e0fd026bc162e15a9d95ea857672e0200dc52ee))
- **custom-element:** add BgeWysiwygEditorElement custom element package ([7a2bd8a](https://github.com/d-zero-dev/BurgerEditor/commit/7a2bd8a3439d6e6efa944519ca210cd241ab481b))
- **custom-element:** add button-like link extension to WYSIWYG editor ([ac322ab](https://github.com/d-zero-dev/BurgerEditor/commit/ac322ab0615ff029e9a7cd7692b6ab6b2fb1e64f))
- **custom-element:** add class name configuration for links and update HTML attributes ([1d4d198](https://github.com/d-zero-dev/BurgerEditor/commit/1d4d1983f1b63a7f81ee43b0ddd87144fad55eb9))
- **custom-element:** add custom extension support to wysiwyg editor ([d7fae4c](https://github.com/d-zero-dev/BurgerEditor/commit/d7fae4c8491892e1e995ed5774f632718b3c589f))
- **custom-element:** add custom table extensions for wysiwyg editor ([ea1ff1f](https://github.com/d-zero-dev/BurgerEditor/commit/ea1ff1f8929dec857af5730ebf824c758ebb5a97))
- **custom-element:** add description list support ([3fc98ae](https://github.com/d-zero-dev/BurgerEditor/commit/3fc98ae49cf027080cbaa9a7c5c6ed4829a34c69))
- **custom-element:** add flex-box extension to wysiwyg editor ([1872892](https://github.com/d-zero-dev/BurgerEditor/commit/18728920599ed9a0f51b8acdad02c149ab4ff9c3))
- **custom-element:** add general-block node and improve description list parsing ([d49d7fd](https://github.com/d-zero-dev/BurgerEditor/commit/d49d7fd20ac3b4332c4d840451a99b791d63b21d))
- **custom-element:** add note block functionality ([1f1566d](https://github.com/d-zero-dev/BurgerEditor/commit/1f1566d617c8484a9304921e144887d40d8b6688))
- **custom-element:** add syncWysiwygToTextarea method ([10b1a0a](https://github.com/d-zero-dev/BurgerEditor/commit/10b1a0a57df0124ac80d907b712946df90acdc08))
- **custom-element:** improve button-like-link toggle behavior and add validation ([7383212](https://github.com/d-zero-dev/BurgerEditor/commit/73832122e508522865cbb2de4e32e53871d24d80))
- **custom-element:** support initial value from innerHTML in bge-wysiwyg-editor-element ([7e269a0](https://github.com/d-zero-dev/BurgerEditor/commit/7e269a0765a9dc91672458e684ab7439e1ce6a5f))
- **local:** add client path validation for sample image path ([efe8edb](https://github.com/d-zero-dev/BurgerEditor/commit/efe8edb4ae35ca20fdc709891e55baf41982cfb6))
- **local:** add disclosure block label in client configuration ([aa80359](https://github.com/d-zero-dev/BurgerEditor/commit/aa80359cc96116e4e9dba5e1d84e58623750caf8))
- **local:** add sample image support and file exclusion to FileListManager ([769717a](https://github.com/d-zero-dev/BurgerEditor/commit/769717a92a0387128f37a71d279ca15487611bff))

# [4.0.0-alpha.9](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.8...v4.0.0-alpha.9) (2025-07-11)

**Note:** Version bump only for package burger-editor_v4

# [4.0.0-alpha.8](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.7...v4.0.0-alpha.8) (2025-07-11)

### Bug Fixes

- **blocks:** change text-image blocks layout from inline to grid ([401c912](https://github.com/d-zero-dev/BurgerEditor/commit/401c912bdfb98f1bd2ef84ad3dbdf8d4eab0c81e))
- **blocks:** correct heading level in title-h3 template ([5b37941](https://github.com/d-zero-dev/BurgerEditor/commit/5b37941ad29b772da8dc418796a0ef9203a71f7b))
- **blocks:** remove unnecessary CSS classes and styles ([eede195](https://github.com/d-zero-dev/BurgerEditor/commit/eede1955f8c301d8e75fae9255d940b7cdf4be6e))
- **blocks:** update background color options ([f14084b](https://github.com/d-zero-dev/BurgerEditor/commit/f14084b40dac082247bc89ac4fa4c414439c9292))
- **client:** change outline display condition to hover only ([4f82950](https://github.com/d-zero-dev/BurgerEditor/commit/4f82950ff0761b5c7bdaaa93c217ab42c511468f))
- **local:** correct type imports and exports paths ([623d4a4](https://github.com/d-zero-dev/BurgerEditor/commit/623d4a4e4bb2404c2f7909d00e3fa722f2febe8e))

### Features

- **blocks:** migrate wysiwyg editor from trix to lexical ([9bf448b](https://github.com/d-zero-dev/BurgerEditor/commit/9bf448bd6e341db08d257fef8315f057699e5637))
- **blocks:** separate container and container frame structure ([ed1e70d](https://github.com/d-zero-dev/BurgerEditor/commit/ed1e70d3f421509a1a5a7c94590a372d235490ef))
- **core:** add CSS layer support for better style management ([8965e42](https://github.com/d-zero-dev/BurgerEditor/commit/8965e42156f1bcd153ebdb04026f5f135c650f7b))
- **core:** filter out null valued custom properties ([37db905](https://github.com/d-zero-dev/BurgerEditor/commit/37db905db3c453c8c59ad5ed5bb58d946c6547a5))
- **local:** add TypeScript type definitions export ([6994c6a](https://github.com/d-zero-dev/BurgerEditor/commit/6994c6a2094e877f17e00db70cd940c29355a6c9))
- **local:** enable stylesheets and add development comment ([b46d5bc](https://github.com/d-zero-dev/BurgerEditor/commit/b46d5bcd8cd8b9e50f7eefb89b24f62a91167639))
- **local:** improve prettier configuration handling in saveContent ([ec889de](https://github.com/d-zero-dev/BurgerEditor/commit/ec889defe412ebaa4b748f6930c70ce08cf01b6c))

# [4.0.0-alpha.7](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.6...v4.0.0-alpha.7) (2025-07-03)

### Features

- **css:** add `@burger-editor/css` ([49c0f0b](https://github.com/d-zero-dev/BurgerEditor/commit/49c0f0b5e466f14c914f168b8a7ab3e417aa27c6))
- **local:** add editable area control functionality ([aae890e](https://github.com/d-zero-dev/BurgerEditor/commit/aae890eea97ab8749a76e0226c0bc93f47fd1087))
- **local:** add prettier formatting to content saving ([d541be9](https://github.com/d-zero-dev/BurgerEditor/commit/d541be90f231d6b407bebddab0cd529cf6997287))

# [4.0.0-alpha.6](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.5...v4.0.0-alpha.6) (2025-06-26)

### Bug Fixes

- **blocks:** add types.d.ts as a public file ([845d6e9](https://github.com/d-zero-dev/BurgerEditor/commit/845d6e97ca22458d0fdfd8a89427e5b6610b0e58))

# [4.0.0-alpha.5](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.4...v4.0.0-alpha.5) (2025-06-26)

### Bug Fixes

- **blocks:** fix alt text editing not reflecting in image item ([79a3cf5](https://github.com/d-zero-dev/BurgerEditor/commit/79a3cf553ffb9b0a9b1e64a5180bd573f8e5f154))
- **blocks:** wrap imported items with data-bgi attribute ([a8ba458](https://github.com/d-zero-dev/BurgerEditor/commit/a8ba458e0e4773122bd448b4f68e71ee29ed742a))
- **core:** ensure values are set after service initialization in item editor ([ca39e68](https://github.com/d-zero-dev/BurgerEditor/commit/ca39e68ffa501d732ac26a390a8a5d831785763c))
- **core:** fix typo in filename from data-form-html to data-from-html ([126a831](https://github.com/d-zero-dev/BurgerEditor/commit/126a831bb48069bc8a473a97dc3742180f7fda53))
- **core:** improve type safety and encoding for item primitive data ([a645fbc](https://github.com/d-zero-dev/BurgerEditor/commit/a645fbc31d215fe1c9c8a395401c446374235d94))
- **core:** update jaco dependency from 4.0.0 to 5.0.0 and fix import path ([e80ea28](https://github.com/d-zero-dev/BurgerEditor/commit/e80ea2801dd43000b830ddb1d764e8ce2aefcebf))
- **frozen-patty:** add src attribute support in getValues ([65b6525](https://github.com/d-zero-dev/BurgerEditor/commit/65b6525a4928861fdf3964ac7a60793b5e742080))
- **repo:** replace list command with lint in test workflow ([b804d78](https://github.com/d-zero-dev/BurgerEditor/commit/b804d788f1a62043883d819d8040ffc69fa1cfae))
- **utils:** align dataConverter execution order with DOM appearance order ([2c7d891](https://github.com/d-zero-dev/BurgerEditor/commit/2c7d891b2d8a4aa0db4503bcf2f2d293d41f1cbe))

### Features

- **blocks:** use CSS variable for last container margin ([2bcca53](https://github.com/d-zero-dev/BurgerEditor/commit/2bcca539d6be83a185dda156d001940bb9b8b393))
- **core:** add primitive data encoding/decoding utils ([a22b33c](https://github.com/d-zero-dev/BurgerEditor/commit/a22b33c23795bcdd1d13626f1436a2d12fefb514))
- **legacy:** add v3 block and item definitions ([9f96786](https://github.com/d-zero-dev/BurgerEditor/commit/9f96786e8445c78e12ad8c53b845df31496f2238))
- **mcp-server:** implement Model Context Protocol server ([3d25043](https://github.com/d-zero-dev/BurgerEditor/commit/3d25043c1d5b98d10585fb57582bb89a6fec5aa8))
- **migrator:** add v3 block creation function ([6c0a83b](https://github.com/d-zero-dev/BurgerEditor/commit/6c0a83b71e5e1d4b439bcaea2a2c2ee37e9b0c38))
- **migrator:** add v3 module with create-block functionality ([89e49d5](https://github.com/d-zero-dev/BurgerEditor/commit/89e49d5f1e3abc4e8c04b8ae5c1dd75566d14bb7))
- **utils:** add replaceCommentWithHTML utility ([22fbff4](https://github.com/d-zero-dev/BurgerEditor/commit/22fbff4a68f892c6069d54225b9bbeccc9146757))

# [4.0.0-alpha.4](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.3...v4.0.0-alpha.4) (2025-04-07)

### Bug Fixes

- **blocks:** remove a column from "1 column image block" ([0bce595](https://github.com/d-zero-dev/BurgerEditor/commit/0bce595f78ff95ec8b589f975757c3684fc0f0a8))
- **frozen-patty:** preserve content while removing dangerous elements in XSS protection ([5c17982](https://github.com/d-zero-dev/BurgerEditor/commit/5c179823a9e0ffde7d618f7b407077c81c92c163))

### Features

- **blocks:** image item supports a picture element and responsive images ([d2f8afe](https://github.com/d-zero-dev/BurgerEditor/commit/d2f8afe5e830b3dd529e8cd09f6126db0494dd1f))
- **client:** add tabs UI ([8518ed2](https://github.com/d-zero-dev/BurgerEditor/commit/8518ed2cf1ef2e6201d28a19cc71128c7edfbdfd))
- **core:** add `tabs` UI type ([8a81c4e](https://github.com/d-zero-dev/BurgerEditor/commit/8a81c4ea7842ae8360fc037d8eea34012ae7497f))
- **core:** item editor supports an array data ([a1e5598](https://github.com/d-zero-dev/BurgerEditor/commit/a1e559826ebddfcea06bd5c63f6303094d0fd471))

# [4.0.0-alpha.3](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.2...v4.0.0-alpha.3) (2025-04-03)

### Bug Fixes

- **local:** set public files ([0da42fe](https://github.com/d-zero-dev/BurgerEditor/commit/0da42fe8fed2135dec43bb363150aa04f0dc04ef))

# [4.0.0-alpha.2](https://github.com/d-zero-dev/BurgerEditor/compare/v4.0.0-alpha.1...v4.0.0-alpha.2) (2025-04-03)

### Bug Fixes

- **local:** set public files ([7cf36a7](https://github.com/d-zero-dev/BurgerEditor/commit/7cf36a7e7965f6974231dbdbead2ef8ae28b151c))

# [4.0.0-alpha.1](https://github.com/d-zero-dev/BurgerEditor/compare/v0.10.0...v4.0.0-alpha.1) (2025-04-03)

### Features

- **frozen-patty:** update to ESM ([979a1c8](https://github.com/d-zero-dev/BurgerEditor/commit/979a1c814a79a440a58f4085cc0086ed2f38737b))
- **repo:** create v4 ([1efcf18](https://github.com/d-zero-dev/BurgerEditor/commit/1efcf18e2f59567a87c5589ae057195c31dbc0e8))

### BREAKING CHANGES

- **repo:** created v4
