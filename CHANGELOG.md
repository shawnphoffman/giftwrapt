# Changelog

## [1.20.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.20.0...v1.20.1) (2026-12-26)


### Bug Fixes

* **purchases:** show the sprout avatar for dependents ([5a6325e](https://github.com/shawnphoffman/giftwrapt/commit/5a6325e8b065b0c8531fc528910061ce3d638de9))

## [1.20.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.19.0...v1.20.0) (2026-12-26)


### Features

* **comments:** hide comments older than six months behind a link ([85371ae](https://github.com/shawnphoffman/giftwrapt/commit/85371ae120a0a563c3a7bfec1394c0e3f2a937d0))


### Bug Fixes

* **cron:** send partner anniversary reminders again ([efe43c6](https://github.com/shawnphoffman/giftwrapt/commit/efe43c61c7eade60fe94d18ac598da0c16d2021e))
* **items:** keep group locks when a filter hides the claimed item ([db81609](https://github.com/shawnphoffman/giftwrapt/commit/db8160937853e6b544e7b512e6faff6a8fb72f0c))
* **items:** keep purchases when claimed items are bulk deleted ([db5a2b5](https://github.com/shawnphoffman/giftwrapt/commit/db5a2b5607668773acdee7f8c9956ffad06ac912))
* **items:** tell owners not to delete gifts they received ([ff695e4](https://github.com/shawnphoffman/giftwrapt/commit/ff695e41b11f5aff7b65f0b66e96912f16e0a9bd))
* **items:** warn that listed items may already be claimed ([2482c2c](https://github.com/shawnphoffman/giftwrapt/commit/2482c2cfbf3b26d1811e63eb1872b2fa97916bf4))
* **jobs:** hold per-user job locks in a transaction ([3487553](https://github.com/shawnphoffman/giftwrapt/commit/3487553baffd0c9db31522cbf2d66946a64d0bdb))

## [1.19.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.18.2...v1.19.0) (2026-12-11)


### Features

* **lists:** upload an image to an off-list gift ([45b68d4](https://github.com/shawnphoffman/giftwrapt/commit/45b68d42afc7c017d9cf4655f65fce769902b67f))
* **mcp:** say whose list each result is on and require a list on writes ([b27c0d1](https://github.com/shawnphoffman/giftwrapt/commit/b27c0d1af97b0dc0f8a1636985232ded8ee57982))
* **ui:** remember each page's date range across visits ([7bcc23c](https://github.com/shawnphoffman/giftwrapt/commit/7bcc23c843c7c743515b3c381114a90de7117f01))


### Bug Fixes

* **comments:** hide comments from viewers the list's owner restricted ([084b53b](https://github.com/shawnphoffman/giftwrapt/commit/084b53b6d790d79eb538e179c3f8322c1e0e3693))
* **groups:** treat a deleted item that had a claim as gone when grouping ([86cd0d2](https://github.com/shawnphoffman/giftwrapt/commit/86cd0d221379e423c4c79934afc371b6f3af82b7))
* **items:** answer not-found when reordering a deleted item that had a claim ([311d6e2](https://github.com/shawnphoffman/giftwrapt/commit/311d6e2160f22874d22b2e98f97a42cf2c2aba58))
* **items:** widen the add and edit item dialogs ([7574c21](https://github.com/shawnphoffman/giftwrapt/commit/7574c2144da5f0a49bf41b20115e886825afd431))
* **lists:** stop the editor picker overflowing the settings sheet ([725bfe1](https://github.com/shawnphoffman/giftwrapt/commit/725bfe1690144fafdc5055697fe2a1a32acae1c2))
* **purchases:** give dependents their own row on the purchases page ([d77ebdb](https://github.com/shawnphoffman/giftwrapt/commit/d77ebdb9eaefc5ecf12d6b7018be8bfd78013a6f))
* **purchases:** one rule for who may edit a purchase's details ([c93fed6](https://github.com/shawnphoffman/giftwrapt/commit/c93fed65e59947dff1be59eee3c8527d32e651d6))
* **ui:** keep selects and their dropdowns inside their container ([8cbc8fb](https://github.com/shawnphoffman/giftwrapt/commit/8cbc8fbab2121497bce8fb16ddec0a64c4b0edad))
* **ui:** make the calendar's month arrows clickable across the whole button ([090791f](https://github.com/shawnphoffman/giftwrapt/commit/090791fd318d02d529180f076e77356f4c857739))

## [1.18.2](https://github.com/shawnphoffman/giftwrapt/compare/v1.18.1...v1.18.2) (2026-12-01)


### Bug Fixes

* **items:** offer dependents' lists in the Add Item and Copy Item pickers ([b73cfa8](https://github.com/shawnphoffman/giftwrapt/commit/b73cfa8b6dfd8ba0fd0f80b70fb54b76e090d544))
* **people:** hide people who set you to none and lock a mutual none ([78edb93](https://github.com/shawnphoffman/giftwrapt/commit/78edb9343ecf49959f109c5d995674580014c882))

## [1.18.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.18.0...v1.18.1) (2026-11-30)


### Bug Fixes

* **admin:** show banned people in the Edit User permissions section ([9f2e48c](https://github.com/shawnphoffman/giftwrapt/commit/9f2e48c6f091c091af88d1e76d5a74db031e2804))
* **mcp:** name the connected users in the admin clients table ([e103838](https://github.com/shawnphoffman/giftwrapt/commit/e103838d1725dc630c35cb7ecf9477bc82e0e7d3))
* **mcp:** retire a refresh token once it has been exchanged ([087dcc2](https://github.com/shawnphoffman/giftwrapt/commit/087dcc2151ac9749babfd28faef9573b757e1b05))
* **people:** keep a ban in place until an admin lifts it ([403274c](https://github.com/shawnphoffman/giftwrapt/commit/403274c5ec4c365b70a275f0c5520f2393386a35))
* **people:** treat a banned account as gone for everyone else ([13d1f89](https://github.com/shawnphoffman/giftwrapt/commit/13d1f897e385fc5fe3fd71b69345a1b252cf4d21))
* **scraping:** let a ScrapFly entry pin its proxy country ([af4612d](https://github.com/shawnphoffman/giftwrapt/commit/af4612dbb3fc1511960164f67785220cc14190dd))

## [1.18.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.17.0...v1.18.0) (2026-11-29)


### Features

* **lists:** let list owners sort items into categories ([4c9d3ba](https://github.com/shawnphoffman/giftwrapt/commit/4c9d3ba74e642286d95c394e5fa692b143aace21))
* **lists:** show gifters how gifts are spread across categories ([3d2beac](https://github.com/shawnphoffman/giftwrapt/commit/3d2beac05c7de20da590873ca758183f56e86cc9))
* **lists:** suggest categories for items that have none ([f490f6c](https://github.com/shawnphoffman/giftwrapt/commit/f490f6cdc9e979e84ca547e61a7c6152ae860850))


### Bug Fixes

* **auth:** sign out of the identity provider when a Logout URL is set ([c3180d9](https://github.com/shawnphoffman/giftwrapt/commit/c3180d9e3941149aa283ae9e9d3500fc3f659d99))
* **items:** offer the category field in the quick Add Item dialog ([843485b](https://github.com/shawnphoffman/giftwrapt/commit/843485bfa1eebb5da07953c454e1bd15331b739e))
* **items:** refuse copying an item onto a todo list ([06d3c2a](https://github.com/shawnphoffman/giftwrapt/commit/06d3c2aa0924f8c4e7b33018f789bca442307f8b))
* **notes:** render single line breaks in markdown notes ([2584df1](https://github.com/shawnphoffman/giftwrapt/commit/2584df1aa606bae0df4562671810daaa880a10d6))

## [1.17.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.16.0...v1.17.0) (2026-11-27)


### Features

* **auth:** let admins limit password sign-in to admins when OIDC is on ([ac04805](https://github.com/shawnphoffman/giftwrapt/commit/ac048053c03936b4e20ede1cba341e41c65c8e7d))


### Bug Fixes

* **gift-ideas:** show ideas grouped and in priority order on a list ([3936ea0](https://github.com/shawnphoffman/giftwrapt/commit/3936ea0d9e876cd6fd4f2189eb4f03717852ed24))
* **items:** add priority quick-change to group overflow menu ([a9782bd](https://github.com/shawnphoffman/giftwrapt/commit/a9782bd39dd641bcbe367af62aadf164c626ee28))
* **observability:** ignore extension messaging errors in Sentry ([#116](https://github.com/shawnphoffman/giftwrapt/issues/116)) ([0d2d209](https://github.com/shawnphoffman/giftwrapt/commit/0d2d209c46ec6fd51ab6ac18ac655e49f39e16c4))

## [1.16.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.15.0...v1.16.0) (2026-11-25)


### Features

* **gift-exchange:** avoid repeating the last exchange's pairs ([5ff502d](https://github.com/shawnphoffman/giftwrapt/commit/5ff502d78b835c0cb5d93a2560d92211ec1e0217))

## [1.15.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.14.1...v1.15.0) (2026-11-25)


### Features

* **gift-exchange:** add admin setup screens for gift exchanges ([8846a69](https://github.com/shawnphoffman/giftwrapt/commit/8846a69566295b229a26ef44ff7d3c7c98423a2e))
* **gift-exchange:** add assignment emails and Send Emails ([29cae20](https://github.com/shawnphoffman/giftwrapt/commit/29cae200c52b290c2281d12df5dd631a4d1d6474))
* **gift-exchange:** add exchange schema, gifting rules and the draw ([53cc1d8](https://github.com/shawnphoffman/giftwrapt/commit/53cc1d8da4743c9fff6daeab62be9cc98e5b1f26))
* **gift-exchange:** add the Gift Exchange page for members ([ae63630](https://github.com/shawnphoffman/giftwrapt/commit/ae63630f311abc7dd9adf7d15ed4848af14f7049))
* **mcp:** add list_my_gift_exchanges ([8d96f7f](https://github.com/shawnphoffman/giftwrapt/commit/8d96f7f94ff56aa7870774ec988c7fdc1ae44a81))
* **mobile-api:** add GET /v1/gift-exchanges for iOS ([2fc2bd0](https://github.com/shawnphoffman/giftwrapt/commit/2fc2bd0e58214d8ca0b5685e6280602a40f05903))


### Bug Fixes

* **forms:** stop password managers autofilling name and title fields ([fb0835d](https://github.com/shawnphoffman/giftwrapt/commit/fb0835d397152f4ee47f33d1e4126cc41f0bb8d3))
* **gift-exchange:** call the admin pages Gift Exchanges ([de47cd8](https://github.com/shawnphoffman/giftwrapt/commit/de47cd81304e1b2ab2e6596b1ac9c616507fec74))
* **gift-exchange:** keep the exchange title readable beside its actions ([5a4a35b](https://github.com/shawnphoffman/giftwrapt/commit/5a4a35b5d0631d534347ea05245d5c2d928a6561))
* **gift-exchange:** let the exchange page use the full width ([dbd70b7](https://github.com/shawnphoffman/giftwrapt/commit/dbd70b75e184c82942d1cf2757d28077f7faeb57))
* **gift-exchange:** refuse gift dates in the past ([fe2f174](https://github.com/shawnphoffman/giftwrapt/commit/fe2f174ea0f03596691341ff803e59a64150b62e))
* **gift-exchange:** say Answer Yes in the no-options warnings ([b898e66](https://github.com/shawnphoffman/giftwrapt/commit/b898e66461f8b3b698484a1abaaebda6c83583c8))
* **gift-exchange:** use short names in locked-pair reasons ([1465654](https://github.com/shawnphoffman/giftwrapt/commit/1465654469011b7715a24cd3363735e2745c4f6c))
* **i18n:** load the default language only when nothing else decides it ([0912b0e](https://github.com/shawnphoffman/giftwrapt/commit/0912b0e16352b7be4d9d24de77a8f94843005d0c))
* **i18n:** review the gift exchange French and clarify the rules table ([adef99d](https://github.com/shawnphoffman/giftwrapt/commit/adef99dcd80cc279da6ec9f17f82bbb504b593cc))


### Performance Improvements

* **observability:** turn off Sentry's ESM loader hooks ([195f545](https://github.com/shawnphoffman/giftwrapt/commit/195f54552634ba61b6e6da0d09a97cff5b04be2f))

## [1.14.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.14.0...v1.14.1) (2026-11-23)


### Bug Fixes

* **i18n:** apply a native French speaker's review of the translation ([0f10c7b](https://github.com/shawnphoffman/giftwrapt/commit/0f10c7b5e5dcb8b3b5ed639258b8cb9cdd53c4bb))
* **i18n:** compile Paraglide messages into modules of 50 ([433ee25](https://github.com/shawnphoffman/giftwrapt/commit/433ee25e4c1eaef04475638511eed804e13314a8))

## [1.14.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.13.0...v1.14.0) (2026-11-19)


### Features

* **ai:** add optional fast and vision model slots ([d43d133](https://github.com/shawnphoffman/giftwrapt/commit/d43d133482c250a313b3e92054c20e82e78eb171))
* **email:** write each email in its recipient's language ([f77b85c](https://github.com/shawnphoffman/giftwrapt/commit/f77b85c867f837aed4abbe6acffc3a7efe423301))
* **i18n:** let each deployment choose its languages with APP_LOCALES ([01d81e2](https://github.com/shawnphoffman/giftwrapt/commit/01d81e26892c076f6392760af73deccc59d207ba))
* **i18n:** send API errors and holiday names in the reader's language ([979a652](https://github.com/shawnphoffman/giftwrapt/commit/979a65267e750858468c3539e869c662a9f83176))
* **intelligence:** write suggestions in the user's language ([25b87db](https://github.com/shawnphoffman/giftwrapt/commit/25b87db249006f25c97705b35385f82374ab6ac5))
* **prices:** format money by language and add a default currency ([06f20c1](https://github.com/shawnphoffman/giftwrapt/commit/06f20c1bc258dd86056c6ced558d6e13abc727ee))
* **scraping:** add an opt-in web fetch step to the AI scraper ([919f5de](https://github.com/shawnphoffman/giftwrapt/commit/919f5deb3d0e6993989c56d6274e3236a239c34e))
* **scraping:** let the AI scraper read HTML an earlier tier fetched ([5dda967](https://github.com/shawnphoffman/giftwrapt/commit/5dda9673a39aecd4cd22b3dc7b697c7f0d7923b4))


### Bug Fixes

* **admin:** show and reveal the admin's own lists on the reveals page ([ecf0f82](https://github.com/shawnphoffman/giftwrapt/commit/ecf0f8240a4d54941dbffdbcb48f5e7aa865e7a7))
* **ai:** run the AI scraper on the default model ([f776e39](https://github.com/shawnphoffman/giftwrapt/commit/f776e396a49e423b2762ba70f964194668fa5dea))
* **auth:** send the full code from the two-factor challenge ([fae2f43](https://github.com/shawnphoffman/giftwrapt/commit/fae2f43c336a3af826fb638bee600b0f2818e462))
* **build:** cap the Vercel build heap at 6 GB ([d814ad3](https://github.com/shawnphoffman/giftwrapt/commit/d814ad3712a55379845f0d4725d5de51ff6b39bc))
* **build:** keep Stagehand and Playwright out of the server bundle ([66cc717](https://github.com/shawnphoffman/giftwrapt/commit/66cc7178ca6e2e04a1e386811f50ed9c08a880bd))
* **embedded:** reload the iOS web tab on a new build ([7ffb919](https://github.com/shawnphoffman/giftwrapt/commit/7ffb9198272fb18678c4d3d061048887017cdd58))
* **embedded:** tell the iOS app what kind of error the web tab hit ([4593027](https://github.com/shawnphoffman/giftwrapt/commit/4593027129c44167faa6c3c64172fc8fa9a46ad6))
* **i18n:** review the French translation against the style guide ([cbd32a4](https://github.com/shawnphoffman/giftwrapt/commit/cbd32a4e23f4925853d0b388d5012ff4ab7d0277))
* **i18n:** shorten French labels that did not fit their controls ([245c33c](https://github.com/shawnphoffman/giftwrapt/commit/245c33c2038795bda3c37cf2d9c1f7e26327917e))
* **i18n:** show catalog text for errors instead of raw messages ([77ba737](https://github.com/shawnphoffman/giftwrapt/commit/77ba737feb1f99dc5695d5d1d6045be2a2efe099))
* **nav:** wrap long side-navigation labels instead of letting them spill ([d67ec59](https://github.com/shawnphoffman/giftwrapt/commit/d67ec593f5b31b9900d6b7a3d387e5f673a3b899))
* **routes:** stop the 404 page logging a hydration error ([9086b2d](https://github.com/shawnphoffman/giftwrapt/commit/9086b2d394abecbcf1f9c7c14abd3a4b2a321fb3))
* **scrapers:** keep why a scrape attempt failed, with secrets removed ([01a69ec](https://github.com/shawnphoffman/giftwrapt/commit/01a69ec3da0687a2132f525af93918440f055959))
* **scraping:** record why an AI web fetch failed ([bd31aae](https://github.com/shawnphoffman/giftwrapt/commit/bd31aae8859ee7fbda99c0880963b958008aa91d))
* **settings:** show tick marks at each text size stop ([ce68c63](https://github.com/shawnphoffman/giftwrapt/commit/ce68c6332611afd0a1f7197eb02dc3aa32fc3fda))
* **shell:** keep the sidebar toggle on screen when scrolled ([6d7ad28](https://github.com/shawnphoffman/giftwrapt/commit/6d7ad286a61224dace3284e0e503b4553f806006)), closes [#100](https://github.com/shawnphoffman/giftwrapt/issues/100)

## [1.13.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.12.1...v1.13.0) (2026-11-16)


### Features

* **scan:** identify scanned items and fill notes with size, color, style and store ([7b61705](https://github.com/shawnphoffman/giftwrapt/commit/7b617053747b1390117dfafe00a936afdc67eecf))


### Bug Fixes

* **groups:** place items when they join a group ([7cda250](https://github.com/shawnphoffman/giftwrapt/commit/7cda2506ab1df8c2b091d7b160194fc13705a9a6))
* **lists:** give user-level editors a way into the lists they can edit ([ef24fc2](https://github.com/shawnphoffman/giftwrapt/commit/ef24fc256bf036fb2beb71ac7ec821920c098764))
* **lists:** show editors the same item and group controls as owners ([5420d4a](https://github.com/shawnphoffman/giftwrapt/commit/5420d4af0a09e184fef3fe11849b6ace162476c6))
* **scan:** let the identify prompt name a partly visible item and keep full style codes ([d5957fe](https://github.com/shawnphoffman/giftwrapt/commit/d5957fee6e17861c876adde90c81778cb2dee900))
* **scan:** tighten the identify prompt after the first eval on real tag photos ([e17b89a](https://github.com/shawnphoffman/giftwrapt/commit/e17b89ab9d160919e7c2cf71d9a78404e2c48662))
* **storage:** skip the boot HeadBucket probe on Vercel ([c721646](https://github.com/shawnphoffman/giftwrapt/commit/c72164642cfe5210af199729b9d6821d78127b93))

## [1.12.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.12.0...v1.12.1) (2026-11-12)


### Bug Fixes

* **lists:** draw list page skeletons from the real layout ([4f36c75](https://github.com/shawnphoffman/giftwrapt/commit/4f36c7505621e53015c4e4d4524bbbaed37311da))
* **lists:** measure edit, home and My Lists skeletons from the real layout ([730df03](https://github.com/shawnphoffman/giftwrapt/commit/730df0366ea6cc8f9f01c602ecae7d51babec890))
* **lists:** restore list page section spacing ([1d03d5d](https://github.com/shawnphoffman/giftwrapt/commit/1d03d5d657a329c46a912669775129486aaef437))
* **ui:** show hover-revealed controls on touch devices ([c688a90](https://github.com/shawnphoffman/giftwrapt/commit/c688a902c56fd94b18c86ffbb3309334505f0298))

## [1.12.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.11.0...v1.12.0) (2026-11-07)


### Features

* **auth:** add an admin setting to close public sign-ups ([2d5374b](https://github.com/shawnphoffman/giftwrapt/commit/2d5374b1957a6322359a6b312423404e74748bd7))


### Bug Fixes

* **auth:** refuse partner fields on better-auth endpoints ([af227a5](https://github.com/shawnphoffman/giftwrapt/commit/af227a5c041bbd2fe033510b479f3eb1ab021331))
* **mcp:** keep sign-in mid-flow signed in, keep used registrations ([f9e1f83](https://github.com/shawnphoffman/giftwrapt/commit/f9e1f83da5247206c084d00e1d6afd3f08ff3e8b))
* **mcp:** re-create a swept client registration from authorize ([db7e97b](https://github.com/shawnphoffman/giftwrapt/commit/db7e97b9ba3f29c29d92f88b350f970a7b35ac5e))
* **security:** add browser headers and return 401s from feeds ([5961a4b](https://github.com/shawnphoffman/giftwrapt/commit/5961a4b738edd52d0b4aa33b45f0cb4c5e7f1ce0))

## [1.11.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.10.0...v1.11.0) (2026-10-30)


### Features

* **admin:** show barcode lookup history on the barcode page ([193c53f](https://github.com/shawnphoffman/giftwrapt/commit/193c53f70e8a09d77fd1c1e3fc89752b1bece68b))


### Bug Fixes

* **build:** externalize kerberos in the Nitro server bundle ([c8830ee](https://github.com/shawnphoffman/giftwrapt/commit/c8830eefba433021c40bed8ee37d98ae28fbb7ff))
* **items:** allow reordering items in pick-one groups ([f2a5eb8](https://github.com/shawnphoffman/giftwrapt/commit/f2a5eb8202d2492bf6a3d092e85a27c31926e3b0))
* **items:** close the item menu after a quick priority change ([b848e74](https://github.com/shawnphoffman/giftwrapt/commit/b848e74e57ee481c34b7c7e380579feb3712be87))
* **items:** follow the saved reorder within each priority ([2a7c355](https://github.com/shawnphoffman/giftwrapt/commit/2a7c35567ce549b3330260743346c52a11580bba))
* **items:** join the move up and down arrows into one control ([4d2959b](https://github.com/shawnphoffman/giftwrapt/commit/4d2959b66d9ba42ed135aa83ab63e529b8768a9e))
* **items:** stabilize mobile item dialogs around the keyboard ([a8bd9f5](https://github.com/shawnphoffman/giftwrapt/commit/a8bd9f57cf3ed74e8d603c23073037dfa557abc1))
* **items:** stop the mobile item dialog chasing the keyboard on iOS ([9714271](https://github.com/shawnphoffman/giftwrapt/commit/9714271b8f0b4fdba2ac97cafd5b9cf09b362234))
* **organize:** keep the bulk-action bar above the list rows ([0a46bd2](https://github.com/shawnphoffman/giftwrapt/commit/0a46bd23ceea8c3e790f4df802ce329811acce0c))

## [1.10.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.9.1...v1.10.0) (2026-10-24)


### Features

* **received:** open thank-you drafts in the user's email app ([f91b9ac](https://github.com/shawnphoffman/giftwrapt/commit/f91b9ac719502f70dd53dc2fdde3e03ba966e2dc))


### Bug Fixes

* **items:** archive the rest of a pick-one group when its pick is revealed ([0c9ef7c](https://github.com/shawnphoffman/giftwrapt/commit/0c9ef7cf4ca6e73ce5624b3fae3f2ded81e46bfc))
* **items:** delete groups an archive leaves empty ([91162d3](https://github.com/shawnphoffman/giftwrapt/commit/91162d39692c874078d3c28c8730ee16ad679727))
* **ui:** align button sizes and title case action labels ([aa4c762](https://github.com/shawnphoffman/giftwrapt/commit/aa4c762241e9f999b3c7d9a35eeb71abb5bebd2a))
* **ui:** title case buttons, titles, and form labels ([c798ba0](https://github.com/shawnphoffman/giftwrapt/commit/c798ba090225f42482bd9f2c62780f220771fca4))

## [1.9.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.9.0...v1.9.1) (2026-10-16)


### Bug Fixes

* **scrapers:** detect DataDome interstitial and captcha pages ([3d27e71](https://github.com/shawnphoffman/giftwrapt/commit/3d27e71819e4d74ab751544d01e1a417cd9709ad))
* **scrapers:** detect the Akamai edge Access Denied page ([133e3b9](https://github.com/shawnphoffman/giftwrapt/commit/133e3b95b06cbc1438ff7599e6478650cc18aa38))
* **scrapers:** detect the BLOCKED_EDGE block page ([5aabc0d](https://github.com/shawnphoffman/giftwrapt/commit/5aabc0d8b69c4a7aca983eb02a948bb53ab918ae))
* **scrapers:** keep title credit for titles that start with a number ([40b1d42](https://github.com/shawnphoffman/giftwrapt/commit/40b1d4245732d93b46138c944f9b31bfb7d2cdc4))

## [1.9.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.8.0...v1.9.0) (2026-10-15)


### Features

* **settings:** add a text size slider on a new Appearance page ([19fd749](https://github.com/shawnphoffman/giftwrapt/commit/19fd749ee3d3c49d88a11ec956bd3955c3043559))


### Bug Fixes

* **gift-help:** give the idea marks labeled, full-size buttons ([41128a0](https://github.com/shawnphoffman/giftwrapt/commit/41128a0de3af1f4a4b2cb4fb1e9989e12c2470fd))
* **scripts:** make the layout check wait for the session ([ec0867f](https://github.com/shawnphoffman/giftwrapt/commit/ec0867fdb59835d512e8bea20ef97509f28f27aa))
* **ui:** fix layouts the layout check found at the default text size ([7ad4ed8](https://github.com/shawnphoffman/giftwrapt/commit/7ad4ed8a0ba9755cfee6c95ac338984d9d57e152))
* **ui:** keep layouts intact at larger text sizes ([fb17dcb](https://github.com/shawnphoffman/giftwrapt/commit/fb17dcb288436d98832fef2bd72c014ec19b7472))
* **ui:** make every button semibold and line up the list filter row ([dac5d35](https://github.com/shawnphoffman/giftwrapt/commit/dac5d350ef6409189dee73c0724e694b9ca57e25))

## [1.8.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.7.0...v1.8.0) (2026-10-14)


### Features

* **admin:** add a Reveals page to reveal one list's hidden gifts now ([24ff05b](https://github.com/shawnphoffman/giftwrapt/commit/24ff05bf2622264c3431459b50f1060adba00faa))
* **admin:** add a Send Test Error button for Sentry ([67c1e11](https://github.com/shawnphoffman/giftwrapt/commit/67c1e11e9e14f61962ac09cd50e10d81dd098112))
* **auth:** add the iOS web tab sign-in handoff and embedded shell ([e1cdeb7](https://github.com/shawnphoffman/giftwrapt/commit/e1cdeb7d8fc5837e421f3b7b62ca54ccab0eda64))
* **embedded:** report error boundaries to the iOS web tab ([98689cc](https://github.com/shawnphoffman/giftwrapt/commit/98689cc2b877b9b4c020fbe7b052ed4cce6c195f))
* **gift-suggestions:** add they-have-it and thumbs-down marks on ideas ([6a5fb0a](https://github.com/shawnphoffman/giftwrapt/commit/6a5fb0a041f6232b50e922aabcb8226de512b98d))
* **gift-suggestions:** build the prompt as a profile with received and dropped items ([48dd123](https://github.com/shawnphoffman/giftwrapt/commit/48dd123d543762f2d7abda13be7c50078cbe71d2))
* **gift-suggestions:** keep the last Need ideas? answer per asker ([4cfb3e7](https://github.com/shawnphoffman/giftwrapt/commit/4cfb3e76c70e1806b75b0467e48250106334697a))
* **gift-suggestions:** tag each already-have line with its source ([160cd1b](https://github.com/shawnphoffman/giftwrapt/commit/160cd1b50c0c84122d8ff3c302169fa05b23e807))
* **routes:** title every page "&lt;tenant title&gt; - &lt;page&gt;" ([e0177ce](https://github.com/shawnphoffman/giftwrapt/commit/e0177ceb72590abbac2d2dc6b8399aa9b8475648))
* **selfhost:** bundle the scraper gateway in the full compose shapes ([b28b655](https://github.com/shawnphoffman/giftwrapt/commit/b28b655cc7ffe71c030b6c913fe2987de066bbd9))


### Bug Fixes

* **gift-suggestions:** drop near copies that share most of their words ([e94afc7](https://github.com/shawnphoffman/giftwrapt/commit/e94afc7bcbb13c2593787726c336268bee56f5a9))
* **lists:** only describe reveal controls that apply to the list ([512fb06](https://github.com/shawnphoffman/giftwrapt/commit/512fb060bae9002b04e7b8bc0276969d5a1cd7a5))
* **observability:** capture server errors in Sentry from every bundle ([9461da7](https://github.com/shawnphoffman/giftwrapt/commit/9461da77459faf5c100106845898187687e1c13e))
* **observability:** default the Sentry release to the build commit ([795929d](https://github.com/shawnphoffman/giftwrapt/commit/795929dbace1f8e6e447a014935dd20a2fc153b7))
* **security:** build the CSP at server start instead of build time ([a396095](https://github.com/shawnphoffman/giftwrapt/commit/a396095dbdd7ba2b08ea4551f4c190fd2fe6ac1a))

## [1.7.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.6.0...v1.7.0) (2026-10-03)


### Features

* **gift-help:** add an admin-configured Search link to each idea ([8986702](https://github.com/shawnphoffman/giftwrapt/commit/89867026be5fae4b0e59446e2350e03d9f0850da))
* **gift-help:** focus the dialog on AI ideas and add off-list gifts ([0957e8e](https://github.com/shawnphoffman/giftwrapt/commit/0957e8ef6ab5435212a40375c60bea6607cb342b))
* **mobile-api:** add photo lookup and item photo upload for iOS ([d8537ad](https://github.com/shawnphoffman/giftwrapt/commit/d8537adb4b5c58077814b692f88191977849dc6d))


### Bug Fixes

* **ai:** bump @ai-sdk/anthropic so Claude 5 models get structured output ([89c31bd](https://github.com/shawnphoffman/giftwrapt/commit/89c31bdf62066b0aafe4e3da6e9f308ff7a01176))
* **comments:** keep the composer placeholder to one line for Safari ([6b0766f](https://github.com/shawnphoffman/giftwrapt/commit/6b0766fd98f742ae0b6697b3eab86d28beed29ca))
* **comments:** stop the comment panel clipping its composer on mobile ([9d2562c](https://github.com/shawnphoffman/giftwrapt/commit/9d2562caeec3db67e3beebef74c903fb7bbe2e8f))

## [1.6.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.5.0...v1.6.0) (2026-10-03)


### Features

* **admin:** list private receipts in storage without preview or link ([c030161](https://github.com/shawnphoffman/giftwrapt/commit/c03016104438b221b95a5919624cad29ac2399da))
* **ai:** add Paste Text import, picks in reminder emails, and thank-you drafts ([0a73da0](https://github.com/shawnphoffman/giftwrapt/commit/0a73da0452474284af10e1782553991761ade114))
* **ai:** add usage ledger, monthly ceiling, and per-feature data disclosure ([14fe91e](https://github.com/shawnphoffman/giftwrapt/commit/14fe91e8a9ec81071224d38a6e29eb7aadda2d2c))
* **ai:** record who started each AI call and from where; generate docs catalogs ([7884d18](https://github.com/shawnphoffman/giftwrapt/commit/7884d1880c6ae6e5497d81d93dcb868390e6be37))
* **gift-help:** add Pick for Me and AI gift suggestions on other people's lists ([574a586](https://github.com/shawnphoffman/giftwrapt/commit/574a5868e6212a24a1d018d6c168f1e0a14ec9cb))
* **gift-help:** move gift help into a dialog opened from the filter row ([1991169](https://github.com/shawnphoffman/giftwrapt/commit/19911690c43c6bb4966633ebe8d0eaa423aa7c67))
* **gift-help:** return detailed text ideas with no search link ([66adfbe](https://github.com/shawnphoffman/giftwrapt/commit/66adfbe06b700a3caf072c46fcf933f09276d111))
* **gift-help:** take the occasion from the list type; restyle the Need ideas? button ([b155511](https://github.com/shawnphoffman/giftwrapt/commit/b155511abc30df548d1cc83ab1dde1040a373135))
* **mcp:** add get_gift_context, bounded results, and an eval harness ([74bc912](https://github.com/shawnphoffman/giftwrapt/commit/74bc9121b10eb54a064fdbafe3ca02e53e9178bc))
* **mcp:** add read-only connections and a shared rate limit ([fb86680](https://github.com/shawnphoffman/giftwrapt/commit/fb8668098bc4a4880d4d9d72464c8add66106ca8))
* **receipts:** serve receipts privately through an authorized route ([80c6bd1](https://github.com/shawnphoffman/giftwrapt/commit/80c6bd1c9bd07fcbb61dc667d82f75e336c7380c))


### Bug Fixes

* **auth:** enforce bans on web cookies and mobile api keys ([3805dbe](https://github.com/shawnphoffman/giftwrapt/commit/3805dbe9583dba1e42c6a4d09f5a255310f3a9c2))
* **gift-help:** put the whole Help Me Choose panel behind the suggestions flag ([7b6bbec](https://github.com/shawnphoffman/giftwrapt/commit/7b6bbec5b18502e0c200c68c9e2a0e83125c0194))
* **gifts:** lock the item group so two 'pick one' claims cannot both win ([294524b](https://github.com/shawnphoffman/giftwrapt/commit/294524b688ad037c220574e7cb7dfa4719e6a3eb))
* **mcp:** mark web-reaching tools open world and put ids in tool text ([2fa0706](https://github.com/shawnphoffman/giftwrapt/commit/2fa0706d5bf4c314d3782075c23140a069cdc264))
* **sse:** stop list events leaking claims to the recipient ([c8a3366](https://github.com/shawnphoffman/giftwrapt/commit/c8a336612fdb1a49d90ef06480aa503e3df16182))

## [1.5.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.4.0...v1.5.0) (2026-10-02)


### Features

* **admin:** flag scrape providers that never or mostly fail ([228d15c](https://github.com/shawnphoffman/giftwrapt/commit/228d15c07d32eac6efbd78975ab7157b5fdadfd3))
* **items:** show a placeholder when an item image fails to load ([9c6d7c0](https://github.com/shawnphoffman/giftwrapt/commit/9c6d7c02852751abaf265eed8911a2b7a2ede62d))
* **mcp:** add an Add to Claude button that prefills the connector dialog ([b4b64e1](https://github.com/shawnphoffman/giftwrapt/commit/b4b64e1283cf1a70b88eae7b4fa15c9edecd370f))
* **scrapers:** merge results across tiers and persist the final result ([0da6da8](https://github.com/shawnphoffman/giftwrapt/commit/0da6da8bbbccbe47afce23804d8207f90df11a91))
* **scrapers:** report dead product links instead of prefilling the homepage ([9d8d5a6](https://github.com/shawnphoffman/giftwrapt/commit/9d8d5a6d36f75d718a1c2875676bf1097e1e58d0))
* **scrapers:** weight price and photos, keep going until both found ([3b3a4ee](https://github.com/shawnphoffman/giftwrapt/commit/3b3a4eeb5cedd80723e706e6ef271c70d507bf0f))


### Bug Fixes

* **admin:** label the built-in fetcher "Built-in" in Recent Scrapes ([0b7ac54](https://github.com/shawnphoffman/giftwrapt/commit/0b7ac543875bfa2710bec3dabb355beb54e30997))
* **mcp:** keep private gift ideas separate from people's list items ([78b722f](https://github.com/shawnphoffman/giftwrapt/commit/78b722f05386e2f0e860aeb956fc22198d6bacb3))
* **mobile-api:** give scrape failure codes their own messages ([6d2dbf8](https://github.com/shawnphoffman/giftwrapt/commit/6d2dbf867f046522e724b94e0dd217d2a776b72c))
* **scrapers:** extract Amazon price and full-size photos ([4fe83fe](https://github.com/shawnphoffman/giftwrapt/commit/4fe83fef2ba360c81ee307c998c1b37dbf4c97d3))
* **scrapers:** list only guard rejections and cap merged images ([dc94ba4](https://github.com/shawnphoffman/giftwrapt/commit/dc94ba4af73475cc1ae1cfdd1cd30d17f186662b))
* **scrapers:** rank photos first and stop reading other products' prices ([f66c22d](https://github.com/shawnphoffman/giftwrapt/commit/f66c22d652905600599759aa18e9e4a8c9ca9811))
* **storage:** accept GIF images ([84ccb8b](https://github.com/shawnphoffman/giftwrapt/commit/84ccb8bb7c6ac314c7d42093ad95235772f72364))
* **storage:** mirror protocol-relative and data: image URLs ([18bb312](https://github.com/shawnphoffman/giftwrapt/commit/18bb3128dddb4003bba337f7c04fed492be91def))

## [1.4.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.3.0...v1.4.0) (2026-10-01)


### Features

* **admin:** add MCP client and connected-apps screens behind enableMcp ([4baccbb](https://github.com/shawnphoffman/giftwrapt/commit/4baccbbbbaa000cbf9499a6c58183983cc9ab667))
* **admin:** polish custom holiday recipient picker and catalog rows ([db135c6](https://github.com/shawnphoffman/giftwrapt/commit/db135c6e4bb7b9d5b1a4fdbb7629ad766da2abae))
* **auth:** add OAuth 2.1 foundation for MCP clients behind enableMcp ([b18961f](https://github.com/shawnphoffman/giftwrapt/commit/b18961febc49c51fc00726b924c5b6eb67942069))
* **mcp:** add gifter-side shopping and comment tools ([40584d5](https://github.com/shawnphoffman/giftwrapt/commit/40584d5b623dd2c5146b6f950e0d5f21cd4e5c72))
* **mcp:** add occasions, received gifts, suggestions, dependents, resources, prompts ([b481985](https://github.com/shawnphoffman/giftwrapt/commit/b481985ffa9328e2ae4f66d1561335919dda0683))
* **mcp:** add owner-side write tools ([5b40eff](https://github.com/shawnphoffman/giftwrapt/commit/5b40eff2b59352a19b86bf71e8639f2f06240691))
* **mcp:** add the /api/mcp endpoint with the first read tools ([5b3e9d0](https://github.com/shawnphoffman/giftwrapt/commit/5b3e9d02b9ac1552b260f60cc30837e65223b8c9))
* **reveal:** dependents' birthdays, admin bulk reveal, mail-safe images ([8100c1d](https://github.com/shawnphoffman/giftwrapt/commit/8100c1d498f7dc3ea2fd67f68c89387d62b16029))


### Bug Fixes

* **auth:** stop mobile apiKeys from minting web sessions ([2b8c826](https://github.com/shawnphoffman/giftwrapt/commit/2b8c826c687657a2a053796ec104c174a415b5de))
* **email:** send the gift summary from the reveal itself ([f94ab6b](https://github.com/shawnphoffman/giftwrapt/commit/f94ab6be84633aafdca5e716a242d0bf246914b9))
* **reminders:** use the per-country Valentine's date ([59b90fa](https://github.com/shawnphoffman/giftwrapt/commit/59b90fa7f2326d3f79728e1d1190f67f5e318494))
* **ui:** clean up help copy ([a20c2da](https://github.com/shawnphoffman/giftwrapt/commit/a20c2dadde74b3f7f4300d32865fd46ecff38020))

## [1.3.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.2.0...v1.3.0) (2026-09-29)


### Features

* **changelog:** add in-app What's New page linked from the sidebar ([9dffbfb](https://github.com/shawnphoffman/giftwrapt/commit/9dffbfb0885e55d0c46d7ecd748f9ec7b4937464))
* **comments:** add [@mentions](https://github.com/mentions) with email notifications ([5160a07](https://github.com/shawnphoffman/giftwrapt/commit/5160a07f80211b897adc42fab3cb0f193760c5ef))
* **cron:** move email crons later and warn when they run late locally ([d9ca9f0](https://github.com/shawnphoffman/giftwrapt/commit/d9ca9f0e987a6312c7664ba9ca542494be5e2619))
* **gift-ideas:** show gift ideas on a recipient's list ([08913e6](https://github.com/shawnphoffman/giftwrapt/commit/08913e6c46d9f8379bda0732c31662010eb4d8a8))
* **intelligence:** judge whole lists for grouping and suggest group additions ([81d4cbc](https://github.com/shawnphoffman/giftwrapt/commit/81d4cbc804b4edac262a2b8dfae4649ecf6e255e))
* **list-addons:** add url and image to off-list gifts ([4819e1b](https://github.com/shawnphoffman/giftwrapt/commit/4819e1bbd51befbd597dcbed3cc3b28e60069d88))
* **settings:** add a deployment time zone for calendar-day logic ([dfd0970](https://github.com/shawnphoffman/giftwrapt/commit/dfd097015ddac955c55e7fa39155271975126918))
* **sidebar:** move What's New link to a full-row button atop the nav group ([b1f1529](https://github.com/shawnphoffman/giftwrapt/commit/b1f15295b4f23ca1f5657bbf7aecaef1ea37b80f))
* **sidebar:** render the signed-in user in the footer on the server ([b71062e](https://github.com/shawnphoffman/giftwrapt/commit/b71062eb98d8825c2296b2091f477edc48cfb0c4))


### Bug Fixes

* **auth:** make useSession hydration-safe ([12a279b](https://github.com/shawnphoffman/giftwrapt/commit/12a279b2559f7b5c6f00a32621740313666d2cae))
* **backup:** restore every column and table the admin backup dropped ([e0d1568](https://github.com/shawnphoffman/giftwrapt/commit/e0d156847377698960cafec08d32e518299e1507))
* **changelog:** unwrap inline links in What's New entries ([900c9f8](https://github.com/shawnphoffman/giftwrapt/commit/900c9f8c22495d63da1c46f197a3ea48c3a887ab))
* **comments:** place the mention caret in the same commit as the pick ([30c66c8](https://github.com/shawnphoffman/giftwrapt/commit/30c66c801961c4f3eda0bcae3107197fec116b59))
* **gift-ideas:** load ideas with the rest of the list page ([4865c78](https://github.com/shawnphoffman/giftwrapt/commit/4865c7835da315c05d8a9dd0e675f841d363a313))
* **intelligence:** stop carried dependent scopes keeping stale self recs ([e6fa512](https://github.com/shawnphoffman/giftwrapt/commit/e6fa512811338543b23e5676c61a5e64d95cdc1d))
* **intelligence:** stop sending the operator digest to the From address ([ad17ba5](https://github.com/shawnphoffman/giftwrapt/commit/ad17ba5631bd2488e5f7497d26079ba89957f68a))
* **items:** block copying items hidden from the viewer ([fcb9cab](https://github.com/shawnphoffman/giftwrapt/commit/fcb9cab89f4542fb7ec31439faaa4c3178a87c31))
* **lists:** apply guardian denials and restricted filter to dependents feed ([fb8c33b](https://github.com/shawnphoffman/giftwrapt/commit/fb8c33b0bf0e9e759a50817b4d9fe5706a64c847))
* **purchases:** stop long recipient names colliding in charts ([5211b29](https://github.com/shawnphoffman/giftwrapt/commit/5211b291ecb2be376f9ede36d464a5327f5277d3))
* **scripts:** let admin-reset-password set a password for users with none ([231ce22](https://github.com/shawnphoffman/giftwrapt/commit/231ce22f5edaab37bceebd2a431fabf91d16c1f5))
* **widgets:** compute upcoming holidays from the viewer's local day ([e4b2476](https://github.com/shawnphoffman/giftwrapt/commit/e4b24767472634a761ade437ade8d6951a3a1a61))

## [1.2.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.1.1...v1.2.0) (2026-09-18)


### Features

* **intelligence:** scroll Open List to the flagged item for stale-item recs ([a854f5e](https://github.com/shawnphoffman/giftwrapt/commit/a854f5e2264a9f696a12203e86c180825b50332b))


### Bug Fixes

* **emails:** stop naming the recipient as a co-giver in the post-birthday summary ([009ad3d](https://github.com/shawnphoffman/giftwrapt/commit/009ad3d9625e46675aefcc7bb1b80cb7b88ea847))
* **intelligence:** keep editItem actions from being coerced into nav links ([dc522c4](https://github.com/shawnphoffman/giftwrapt/commit/dc522c4b599636c02de522836808fd36f7125956))
* **items:** scrape and save scheme-less URLs in the item dialogs ([e7c3a97](https://github.com/shawnphoffman/giftwrapt/commit/e7c3a971c5fad8ddcc451d9e4753c58851cb569e))
* **orphan-claims:** never email the recipient about a partner's claim ([99fbb57](https://github.com/shawnphoffman/giftwrapt/commit/99fbb57051149c2461f592d574d182ae4ab8692e))

## [1.1.1](https://github.com/shawnphoffman/giftwrapt/compare/v1.1.0...v1.1.1) (2026-09-03)


### Bug Fixes

* **items:** stop add-item scrape prefill refilling cleared fields ([2352b91](https://github.com/shawnphoffman/giftwrapt/commit/2352b91ee7abe3ce6b9416aa26265c6a556f01a5))

## [1.1.0](https://github.com/shawnphoffman/giftwrapt/compare/v1.0.0...v1.1.0) (2026-09-02)


### Features

* **admin:** list AI models live from the configured provider ([2f4f8a8](https://github.com/shawnphoffman/giftwrapt/commit/2f4f8a82a245b8ab1010644bcf5023a7e0f74e0d))

## [1.0.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.46.0...v1.0.0) (2026-09-01)


### Miscellaneous Chores

* release 1.0.0 ([f2faacc](https://github.com/shawnphoffman/giftwrapt/commit/f2faacc3283c130611874acb8768ce259e972d5f))

## [0.46.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.45.0...v0.46.0) (2026-09-01)


### Features

* **intelligence:** add operator digest email ([589458b](https://github.com/shawnphoffman/giftwrapt/commit/589458bbe2d3328900e7e63b54b732dcefa0d682))
* **intelligence:** add skip gates, facet store, and verdict caches ([5c0ab9a](https://github.com/shawnphoffman/giftwrapt/commit/5c0ab9a522852a46b7693eec8fe562eb3a314ff1))
* **intelligence:** make the cost fixes work without config ([3f52fbd](https://github.com/shawnphoffman/giftwrapt/commit/3f52fbd98dc6d8e3a1b950404883536a19289e4d))
* **items:** add cross-list item search on My Lists ([053cbfd](https://github.com/shawnphoffman/giftwrapt/commit/053cbfd55557eef5b2e70f1bca9ce47f47c206d5))
* **security:** back the mobile sign-in rate limiter with the database ([fbf51cd](https://github.com/shawnphoffman/giftwrapt/commit/fbf51cd9237102f4d4dabf5a92951fd7eeaad9cb))


### Bug Fixes

* **admin:** drop the stale scaffold notice from intelligence notifications ([20d4ee4](https://github.com/shawnphoffman/giftwrapt/commit/20d4ee46e03da126f3d4ad656824b2a57f2c150a))
* **intelligence:** compare enrichment timestamps in the same time zone ([80743f4](https://github.com/shawnphoffman/giftwrapt/commit/80743f42712e3c64eb151cb5617525d516e76c48))
* **items:** make item search server-side and gate it at 3 characters ([68950b3](https://github.com/shawnphoffman/giftwrapt/commit/68950b3dc147389f5cc3e4bee1c55adf5261ea2a))
* **lists:** keep gift-ideas lists private when an update omits the type ([9b9d979](https://github.com/shawnphoffman/giftwrapt/commit/9b9d97965c3b1b8b67b3cf958339306262faa03e))
* **screenshots:** make the hero viewport opt-in ([1af2d76](https://github.com/shawnphoffman/giftwrapt/commit/1af2d7662abcfaa0ad57963f4b913f17c8ccf895))
* **settings:** stop leaking the OIDC client secret to unauthenticated callers ([c3ea6f3](https://github.com/shawnphoffman/giftwrapt/commit/c3ea6f3230ba16e7e28ace4b2241c2688423c7a1))
* **sse:** gate per-list subscriptions on list visibility ([6443009](https://github.com/shawnphoffman/giftwrapt/commit/644300901f28206ac1a32754bf1e6cb5bf871b78))

## [0.45.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.44.2...v0.45.0) (2026-06-22)


### Features

* **items:** add inline priority picker to item action menu ([2ca4b6f](https://github.com/shawnphoffman/giftwrapt/commit/2ca4b6fdcb3ece6b5ed8e2151060f53ae1f73fd2))


### Bug Fixes

* recover from stale chunks without flashing the error page ([36ad655](https://github.com/shawnphoffman/giftwrapt/commit/36ad655bc98479af94b39d4d2566becc4d6a3aa3))

## [0.44.2](https://github.com/shawnphoffman/giftwrapt/compare/v0.44.1...v0.44.2) (2026-06-22)


### Bug Fixes

* **admin,ui:** stabilize current-date values out of render ([86377bb](https://github.com/shawnphoffman/giftwrapt/commit/86377bb926e6802296cccd2491f41ccb38fe78c8))
* **intelligence,scrape:** call hooks unconditionally to prevent crash ([bf59d9a](https://github.com/shawnphoffman/giftwrapt/commit/bf59d9acdaeee7a52fc71971f6a3aa0c71988d02))
* **intelligence:** refresh recs on interval regardless of engagement ([71a7f92](https://github.com/shawnphoffman/giftwrapt/commit/71a7f92b8f23d30b183268139d9a23f1b20097b5))
* **routes:** order route properties so type inference flows ([c8662e5](https://github.com/shawnphoffman/giftwrapt/commit/c8662e5f025b5d26b4a2aec6679e2e102ca58e59))
* **scrape:** derive purchase axes from variant signals, not spec bags ([41ecec7](https://github.com/shawnphoffman/giftwrapt/commit/41ecec7b6128ce9ca16936efa52b533afedc4c4d))


### Performance Improvements

* **api:** parallelize independent sequential DB reads in hot paths ([85b3276](https://github.com/shawnphoffman/giftwrapt/commit/85b3276b0cf115d21b5ddc04a44f3bff6ad27ad7))

## [0.44.1](https://github.com/shawnphoffman/giftwrapt/compare/v0.44.0...v0.44.1) (2026-06-18)


### Bug Fixes

* **gifts:** reflect own claims and addons without a full page reload ([77df1ac](https://github.com/shawnphoffman/giftwrapt/commit/77df1acd4a95dfbcaf2f9ff1f8632a803dce6d5c))
* **storybook:** add missing @/api/lists mock exports ([f0aba41](https://github.com/shawnphoffman/giftwrapt/commit/f0aba41808a5eb25983d51a64cba06b3e18f2c32))

## [0.44.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.43.0...v0.44.0) (2026-06-16)


### Features

* **items:** reuse cached scrape images when editing an item ([9ddabb3](https://github.com/shawnphoffman/giftwrapt/commit/9ddabb3c6e44cef2505f4e9a2ceba1698d7b8c0c))
* **received:** link gift items to their product URL ([3e23db0](https://github.com/shawnphoffman/giftwrapt/commit/3e23db0cb338735f745c49fe5672a6d575e7fb08))


### Bug Fixes

* **items:** contain tall thumbnails in Safari by dropping w-fit ([b4d906a](https://github.com/shawnphoffman/giftwrapt/commit/b4d906ae9f2b6f33aaa44a3b1d108c45bf84ec81))
* **storybook:** unbreak the storybook vitest project in CI ([e10a9d4](https://github.com/shawnphoffman/giftwrapt/commit/e10a9d48c7838df6eaef0a01706a429d728c819b))

## [0.43.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.42.0...v0.43.0) (2026-06-11)


### Features

* **backup:** include gift_contributions in admin backup/restore ([6888959](https://github.com/shawnphoffman/giftwrapt/commit/688895911b8ad2e32c91708493e7409ce84fc5f5))
* **db:** add gift_contributions table for custom split overrides ([057c17f](https://github.com/shawnphoffman/giftwrapt/commit/057c17fbd30bf5f4a9f4ef3570e927fdf435fa55))
* **gifts:** allow a partner to edit a claim's cost ([7d9cffc](https://github.com/shawnphoffman/giftwrapt/commit/7d9cffcd5ea434ed8528f94364830d5e6fa0d44b))
* **gifts:** block the recipient and partner as co-gifters ([e33e05e](https://github.com/shawnphoffman/giftwrapt/commit/e33e05edf66643d0b50bf54319687825a0a40791))
* **purchases:** add the residual split editor ([9e52afa](https://github.com/shawnphoffman/giftwrapt/commit/9e52afa1d6907447f15b0e6def05c6e0b0f4a59f))
* **purchases:** show each gifter's even share of a co-gifted claim ([1358097](https://github.com/shawnphoffman/giftwrapt/commit/13580979f66e3ab5b0c6b6b81f4616624fad7042))
* **purchases:** support custom per-gifter contribution splits ([eb7cee2](https://github.com/shawnphoffman/giftwrapt/commit/eb7cee22796d90aeed837faf529c396419ab4c23))


### Bug Fixes

* **items:** show co-gifter avatars in the gifting view ([5c536fa](https://github.com/shawnphoffman/giftwrapt/commit/5c536fa7b043f0b9dbae7bace657d36162e32143))

## [0.42.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.41.0...v0.42.0) (2026-06-10)


### Features

* **admin:** control new user's default and per-user list access ([a284111](https://github.com/shawnphoffman/giftwrapt/commit/a28411194eb9c3371f3da2632bd78016bca8ee37))


### Bug Fixes

* **admin:** lock guardian rows from server flag, cover viewer bypass ([38875c3](https://github.com/shawnphoffman/giftwrapt/commit/38875c34286c3e1468945f48e18435d632040571))

## [0.41.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.40.0...v0.41.0) (2026-06-09)


### Features

* **cron:** respect archive defer and add deferred-due reveal pass ([9eb5796](https://github.com/shawnphoffman/giftwrapt/commit/9eb579665073a1d892ddd1dccc3442dadb897352))
* **lists:** add archive defer + last-archived columns and max-defer setting ([76003dc](https://github.com/shawnphoffman/giftwrapt/commit/76003dc95f88da26e534c785e9bbe7f77fed147c))
* **lists:** add archive-schedule derivation helper ([3433a74](https://github.com/shawnphoffman/giftwrapt/commit/3433a742519481f9e8e157a6991527dd62dc7df4))
* **lists:** add force-reveal, set/extend, and cancel defer server fns ([3844494](https://github.com/shawnphoffman/giftwrapt/commit/384449445f18526e766934b7cb62c2e506f7aa01))
* **lists:** add reveal-date banners, force/extend controls, last-archived ([e70e8d3](https://github.com/shawnphoffman/giftwrapt/commit/e70e8d35af9e32df8f36fb25a95f31a2ce2d804d))
* **lists:** expose archive banner info from list view/edit loaders ([88cbb28](https://github.com/shawnphoffman/giftwrapt/commit/88cbb280aac8e069265547f187b681044a21595e))


### Bug Fixes

* **items:** clear stale import progress alert on add-item reopen ([d901147](https://github.com/shawnphoffman/giftwrapt/commit/d901147c20e1841510edbf8818278501d7db32d0))
* **items:** restore thumbnail max-width to fix Safari gifter view ([0fa3713](https://github.com/shawnphoffman/giftwrapt/commit/0fa371361b03af6e3b65b12cdc4508b06cd6dc8c))
* **permissions:** enforce child-account guardrails server-side ([8697433](https://github.com/shawnphoffman/giftwrapt/commit/8697433dc925e536411754781201faaa356fbb7f))
* **scrape:** apply AI-cleaned title to add-item form ([9e1bf46](https://github.com/shawnphoffman/giftwrapt/commit/9e1bf4604eb6fe333bbf9dad050a18207cd35aa8))
* **scrape:** persist cleaned title so cache hits stay cleaned ([8bfc01a](https://github.com/shawnphoffman/giftwrapt/commit/8bfc01a3469d82f8d5baf0edeab2e7f0cffeaa5d))

## [0.40.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.39.0...v0.40.0) (2026-05-26)


### Features

* **errors:** granular route-level fallbacks and friendlier 404 ([e5f96fc](https://github.com/shawnphoffman/giftwrapt/commit/e5f96fca323b683c66fff4aa705d2d0b64338311))
* **lists:** show countdown badge on custom-holiday list rows ([0f2f40f](https://github.com/shawnphoffman/giftwrapt/commit/0f2f40f82bab3ab84a7eac0b97dcfc2e05a82c01))
* **notes:** render markdown images via item lightbox ([5276652](https://github.com/shawnphoffman/giftwrapt/commit/5276652c306d502f2dbbb0403012e8ae10ea3fae))
* **screenshots:** add hero viewport for docs site marketing captures ([a9b0231](https://github.com/shawnphoffman/giftwrapt/commit/a9b023143245439da10fda871bc13872dd4a6a43))


### Bug Fixes

* **auth:** allow iOS keyboard text replacement on email inputs ([7b84200](https://github.com/shawnphoffman/giftwrapt/commit/7b84200b0f99b478eaed77fb0edb61ce81d1cf9b))

## [0.39.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.38.0...v0.39.0) (2026-05-26)


### Features

* **admin:** add scrape health stats card ([bdb047f](https://github.com/shawnphoffman/giftwrapt/commit/bdb047fe6f87bc58e2c3a356504bc42e0422bfb9))
* **admin:** show scraper tiers and per-domain URL examples on scrape health ([3bb4958](https://github.com/shawnphoffman/giftwrapt/commit/3bb495883deaa8dc95866f10637c245c16d733ae))
* **holidays:** optional recipient on custom holidays ([61529e4](https://github.com/shawnphoffman/giftwrapt/commit/61529e452f03dfb1408a3c0e6b14032a0d5a2eb2))
* **recent:** support timeframe filters in recent feeds ([aedabb8](https://github.com/shawnphoffman/giftwrapt/commit/aedabb87410292f52cb21b17db31240ef85f6966))

## [0.38.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.37.0...v0.38.0) (2026-05-25)


### Features

* **todos:** edit todos, icon buttons, markdown notes ([1744de7](https://github.com/shawnphoffman/giftwrapt/commit/1744de7d80868432540a6d1c3c97bdbe3d0d1db1))
* **ui:** add TapTooltip for tap-to-open on touch devices ([8104a83](https://github.com/shawnphoffman/giftwrapt/commit/8104a83539fa74336138873bba279e762ad59674))


### Bug Fixes

* **intelligence:** drop no-op wishlist convert from stale-list rec ([db84759](https://github.com/shawnphoffman/giftwrapt/commit/db847591b18d1d037fa7f6238c2543379f9868c7))
* **items:** hide empty groups from gifter view ([6ca2fac](https://github.com/shawnphoffman/giftwrapt/commit/6ca2fac2802eac3adcfbce413da17b3a7d2c131a))
* **scrapers:** handle Amazon twister variants and skip cart-quantity ([f3e1dee](https://github.com/shawnphoffman/giftwrapt/commit/f3e1deeb1f5965b7624d7923d7213a051da147d6))

## [0.37.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.36.0...v0.37.0) (2026-05-25)


### Features

* **admin:** wire edit-user action buttons ([924f0b0](https://github.com/shawnphoffman/giftwrapt/commit/924f0b00ec67ed1956660c2d80bb967d9f28c707))
* **backup:** include todoItems table in export and import ([9ec18ed](https://github.com/shawnphoffman/giftwrapt/commit/9ec18edcfd6e4209154ab9432ab202a0ae651bdb))
* **email:** fan out child-account emails to guardians ([f1aa097](https://github.com/shawnphoffman/giftwrapt/commit/f1aa0974085a72af726fee29d38721cdf22aa858))
* **email:** use admin appTitle in email subjects and bodies ([bf27e43](https://github.com/shawnphoffman/giftwrapt/commit/bf27e434488f08766f0346142c68410322f4b8e1))
* **intelligence:** add inline Edit action to single-item stale-item recs ([d011944](https://github.com/shawnphoffman/giftwrapt/commit/d01194446fa2e11f4491eec027c3429d849293b1))
* **intelligence:** default suggestions filter to public lists only ([337dc54](https://github.com/shawnphoffman/giftwrapt/commit/337dc5498e5107ba07a36c4dfbbe65dfc732e1f9))
* **intelligence:** open sub-item Edit inline on suggestions page ([7240a6b](https://github.com/shawnphoffman/giftwrapt/commit/7240a6b525f6b645233ddb2d699a72e532f50ac4))
* **intelligence:** route stale-items pick-one recs to grouping ([44beff6](https://github.com/shawnphoffman/giftwrapt/commit/44beff61432f78aef6f3283d678d7609cd089214))
* **intelligence:** tint recommendation subsection headers ([ca0fcd8](https://github.com/shawnphoffman/giftwrapt/commit/ca0fcd8ebd2f6a436781f72e2e5eaeae305457b5))
* **items:** show date added on item and addon rows ([e0dd380](https://github.com/shawnphoffman/giftwrapt/commit/e0dd380e70e7ef789d7037cd320bfb57538a759b))
* **lists:** add delete control to list settings panel ([f40e859](https://github.com/shawnphoffman/giftwrapt/commit/f40e859e8fde8c243dad2dd4bbabedf1fa73249f))
* **observability:** expose Prometheus metrics endpoint and instrument domain ([0ae1e9a](https://github.com/shawnphoffman/giftwrapt/commit/0ae1e9aaa2acf423144c9a914c3aa856562b5956))
* **observability:** scaffold opt-in Sentry and Prometheus toggles ([f3620be](https://github.com/shawnphoffman/giftwrapt/commit/f3620be8c3919ccfd03f1342ecd5fe76d74749f6))
* **observability:** wire Sentry server + client SDKs ([0fe0a60](https://github.com/shawnphoffman/giftwrapt/commit/0fe0a60ed92d8818c93463be3c77dc1d39a63d8b))
* **perf:** add VITE_PERF_DEBUG nav timing instrumentation ([5dee255](https://github.com/shawnphoffman/giftwrapt/commit/5dee255c440a7d26e29d4ad761d79ecf6098c305))
* **realtime:** backstop SSE with focus and interval refresh ([3aeefc4](https://github.com/shawnphoffman/giftwrapt/commit/3aeefc4ce812315ba01d7f4c7a850e9cd3516ca8))
* **scrapers:** prefill notes from purchase-variant axes ([cd8724f](https://github.com/shawnphoffman/giftwrapt/commit/cd8724f3692901d0a34df5649341637ac835f22c))


### Bug Fixes

* **2fa:** keep password prompt open and surface errors on failed enable/disable ([efe65c2](https://github.com/shawnphoffman/giftwrapt/commit/efe65c294f1e5830f295e8921bcb7da9d604b8f9))
* **admin-intelligence:** reflect all in-flight runs in the Run buttons ([a18065e](https://github.com/shawnphoffman/giftwrapt/commit/a18065e1542256c17cff81334bdd6e47254fd17a))
* **auth:** keep sign-in form mounted across useSession refetches ([f570958](https://github.com/shawnphoffman/giftwrapt/commit/f57095807651bc7d344dd11708d4efafc249e5a9))
* **auth:** un-nest two-factor route so the challenge actually renders ([24f4ad9](https://github.com/shawnphoffman/giftwrapt/commit/24f4ad96e65a1eeaa0ca10edbabaac2ab1469d00))
* **breadcrumbs:** show My Lists and list name on organize page ([d7871e6](https://github.com/shawnphoffman/giftwrapt/commit/d7871e6478af59608586c18f45905629f74c2722))
* **gifts:** allow purchase-detail edits on revealed items ([c97fba6](https://github.com/shawnphoffman/giftwrapt/commit/c97fba6ec11705947759ad093f260cb0996704e1))
* **intelligence:** dismiss bundle sub-item after successful edit ([fbad33d](https://github.com/shawnphoffman/giftwrapt/commit/fbad33dd09f7de6e6e6109a71ca7d3d09b3ecdda))
* **intelligence:** keep stale-items rec active when one item is deleted ([3515eb4](https://github.com/shawnphoffman/giftwrapt/commit/3515eb4a12d76638c99ce25bf0ca2b741f502eab))
* **intelligence:** preserve suggestion filter across refetch ([5362914](https://github.com/shawnphoffman/giftwrapt/commit/53629142d5fb9f63d32d3991bfece22280d6dda3))
* **intelligence:** stop list-hygiene cold-calling custom holidays ([2c91941](https://github.com/shawnphoffman/giftwrapt/commit/2c91941de11e18a2cd83cda6c28b38bfeb2b01cd))
* **items:** contain Amazon import preview rows within the dialog ([aad9bca](https://github.com/shawnphoffman/giftwrapt/commit/aad9bcade268e99ea1bb305a696e07efdf16836e))
* **items:** hide actions menu on items linking to another list ([d49d08c](https://github.com/shawnphoffman/giftwrapt/commit/d49d08ce0953b5936ee71e6bd85eb0bb5e85b679))
* **items:** hide claim button on items linking to another list ([be03bc9](https://github.com/shawnphoffman/giftwrapt/commit/be03bc99fb1cadab33998945d19ee3702f2f8283))
* **list-addons:** archive addons in recipient reveal flows ([014fa34](https://github.com/shawnphoffman/giftwrapt/commit/014fa344682f71a0a16afebbc68709e3ae4b3b68))
* **list-addons:** hide archived addons and show added-on date ([4337056](https://github.com/shawnphoffman/giftwrapt/commit/43370567ee2b79862d96bb57cd24f4e39722a34e))
* **lists:** hide off-list gift price from other gifters ([dc4b542](https://github.com/shawnphoffman/giftwrapt/commit/dc4b542c82dc44b8b2bf1b566accf194ef80a3bf))
* **lists:** plumb canEdit through ListHeader so editors see todo affordances ([1b4ed07](https://github.com/shawnphoffman/giftwrapt/commit/1b4ed07a3395fe0c0769fc3cc358f9ad8519e52a))
* **markdown-textarea:** delete highlighted range on iOS Safari ([3e8d173](https://github.com/shawnphoffman/giftwrapt/commit/3e8d173f72606d7b11c7681373d8fbf5fc86690c))
* **mobile-passkey:** de-nest the route from sign-in via flat-route rename ([deb905f](https://github.com/shawnphoffman/giftwrapt/commit/deb905f80302a202a74559f371193d7ee5de62b1))
* **mobile-passkey:** redirect to _native-done from the fetch onSuccess hook ([4b43a1c](https://github.com/shawnphoffman/giftwrapt/commit/4b43a1ca9f20ac2aaeb50865ee4c3d37b3c12c4d))
* **purchases:** use sticky-note icon for notes indicator ([14878e0](https://github.com/shawnphoffman/giftwrapt/commit/14878e0bd019bf3c84236d443c969d665ee3abd6))
* **seed:** write todo seed rows to todo_items instead of items ([6ce6c4b](https://github.com/shawnphoffman/giftwrapt/commit/6ce6c4b150d304ce5c580cd42998d97951bac98d))
* **settings:** cap each sub-page card at max-w-2xl to match admin ([9d15a02](https://github.com/shawnphoffman/giftwrapt/commit/9d15a026f9cd8e02946337fccf86949e7d8bdcc8))
* **settings:** widen settings canvas to match admin ([cfb2830](https://github.com/shawnphoffman/giftwrapt/commit/cfb2830e5c762bbf4fd6e8ec32bdd58d69587f13))
* **todos:** allow owners and editors to read private todo lists ([0049ee7](https://github.com/shawnphoffman/giftwrapt/commit/0049ee788e42fdc3aac3017992a51a4d047a0d8b))
* **ui:** keep dialogs above the iOS keyboard ([c8e9f71](https://github.com/shawnphoffman/giftwrapt/commit/c8e9f71bff0401cf6a831939022e335c91462b90))


### Reverts

* **mobile-passkey:** drop the fetchOptions.onSuccess redirect ([56e217a](https://github.com/shawnphoffman/giftwrapt/commit/56e217ad9cc0c13596690f78e3760f9e6fa10d25))

## [0.36.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.35.0...v0.36.0) (2026-05-21)


### Features

* **admin/email:** pick template and recipient when sending test email ([190328d](https://github.com/shawnphoffman/giftwrapt/commit/190328d6ae964e3c4e633be1d953c73206a1bbe4))
* **admin:** restructure edit-user modal for desktop ([82365d9](https://github.com/shawnphoffman/giftwrapt/commit/82365d9127021304f8b6f421428b3752ede6ce83))
* **lists,admin:** row affordances and relation labels in matrix ([dfb9b26](https://github.com/shawnphoffman/giftwrapt/commit/dfb9b263d4c65eb9fad39aa0db31b8918bf115a2))
* **purchases:** add receipt attachments and tracking numbers ([be55c14](https://github.com/shawnphoffman/giftwrapt/commit/be55c14ea6f156405a0107190966764dfa0b1ef9))


### Bug Fixes

* **build:** clear bundler warnings and give CI heap headroom ([ff6744e](https://github.com/shawnphoffman/giftwrapt/commit/ff6744e9c51346deb23a29e29fc3e7fdf36a2154))
* **ci:** unblock typecheck, lint, and the sendTestEmail timeout ([b3d7b77](https://github.com/shawnphoffman/giftwrapt/commit/b3d7b777f3d9b58594a12d3686bb8b9d7ed47370))


### Performance Improvements

* **intelligence:** auto-confirm near-identical duplicate pairs ([10b4b0c](https://github.com/shawnphoffman/giftwrapt/commit/10b4b0ce5960df0566bffa5f988c717c3de7efd0))
* **intelligence:** cache stable prompt prefix across analyzers ([921c6f5](https://github.com/shawnphoffman/giftwrapt/commit/921c6f567d759bfd35e6c7d8425c44d811f0a745))
* **intelligence:** per-analyzer model override ([7f5c5e0](https://github.com/shawnphoffman/giftwrapt/commit/7f5c5e046b856750b597ed916fb6df4979cacb8d))
* **intelligence:** short-circuit duplicates on shared product URL ([2393241](https://github.com/shawnphoffman/giftwrapt/commit/239324145e73c42b71fa33f4728812d419c5b633))
* **intelligence:** skip AI rename when regex already rebuilt the name ([c940acb](https://github.com/shawnphoffman/giftwrapt/commit/c940acb80748b0398559e86a7e35b314c39e0aa4))
* **intelligence:** widen duplicates pre-filter with token Jaccard ([fdbebab](https://github.com/shawnphoffman/giftwrapt/commit/fdbebab00ec52819d030909eeee3a041d475f516))

## [0.35.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.34.0...v0.35.0) (2026-05-18)


### Features

* **admin:** gate barcode page on enableMobileApp setting ([bb2a607](https://github.com/shawnphoffman/giftwrapt/commit/bb2a607ed9c130a582f4b1981342d123c76ffc00))
* **barcode:** add admin page and live probe ([32a2e97](https://github.com/shawnphoffman/giftwrapt/commit/32a2e97dbcd7431ce0d65b241d7ceb91c81320bb))
* **barcode:** add product-lookup endpoint for mobile ([0b9a18d](https://github.com/shawnphoffman/giftwrapt/commit/0b9a18d8d7d035e90a44f5e1708c401ada6a9f0f))
* **barcode:** add schema, settings, and provider layer ([1a2c834](https://github.com/shawnphoffman/giftwrapt/commit/1a2c834a1a2ce93ce0f60c5bc8462f786da61378))
* **items:** add product photo upload with AI vision prefill ([aa13d16](https://github.com/shawnphoffman/giftwrapt/commit/aa13d169f9f5ad679f9f9c176048bba012d89d8e))
* **migrate:** detect post-squash upgrade and link recovery docs ([a2f82f8](https://github.com/shawnphoffman/giftwrapt/commit/a2f82f83b1fc7729a597fd8cf9f941b8d6738e5f))


### Bug Fixes

* **admin:** toast and close edit-user dialog on save ([a74e825](https://github.com/shawnphoffman/giftwrapt/commit/a74e8251a760c156a3ded15a4ccc168cf67007f6))
* **csp:** allow blob: in img-src for client-picked image previews ([54369c9](https://github.com/shawnphoffman/giftwrapt/commit/54369c99d0cd2cae7097e7ed2e940b32aabe916e))
* **garage:** use loopback for in-container CLI rpc_public_addr ([21e6fa2](https://github.com/shawnphoffman/giftwrapt/commit/21e6fa21370dc69a82166e4c3d5fa046327031cb))
* **scrapers:** make AI structured output schema Gemini-compatible ([c984b37](https://github.com/shawnphoffman/giftwrapt/commit/c984b373a432c1b85e3d29850815f3345bcecbaa))

## [0.34.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.33.0...v0.34.0) (2026-05-16)


### Features

* **profile:** circular crop dialog and unified admin edit-user save ([f4cabc8](https://github.com/shawnphoffman/giftwrapt/commit/f4cabc8bf958af5560dd9156261bbc2daca7e8c3))

## [0.33.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.32.0...v0.33.0) (2026-05-16)


### ⚠ BREAKING CHANGES

* **settings:** fresh deployments no longer expose the todos list type out of the box. Operators can re-enable via the admin app-settings editor.

### Features

* **admin:** expand edit-user modal with DatePicker and per-user permissions ([3663060](https://github.com/shawnphoffman/giftwrapt/commit/3663060977f0b1998f27570075a260442704d4da))
* **docker:** generate selfhost compose matrix from feature registry ([6b0a407](https://github.com/shawnphoffman/giftwrapt/commit/6b0a40708b7031a651b6747ef08a2c825af331cb))
* **settings:** default enableTodoLists to false for new tenants ([7076921](https://github.com/shawnphoffman/giftwrapt/commit/7076921f111b2f0fdce159db18b8ffbcefbdd87f))
* **todos:** confirm item deletes and align settings UI with type-lock ([c1f0610](https://github.com/shawnphoffman/giftwrapt/commit/c1f06106a3d6e391c0805b2a4d006b7fa42bf2b6))


### Bug Fixes

* **calendar:** render dropdown caption layout cleanly ([3c08c00](https://github.com/shawnphoffman/giftwrapt/commit/3c08c009fab15203e32ee6c4aac703ccfaf2e3b4))
* capitalize "Amazon Wish List" consistently ([eece254](https://github.com/shawnphoffman/giftwrapt/commit/eece254baa88a8ceaf21f7670a12a398269e3bbd))
* **lists:** gate "test" list type to local dev only ([c74e7f9](https://github.com/shawnphoffman/giftwrapt/commit/c74e7f9972145ebab6bc5f1aa3c411028ee7eb76))
* **todos:** render TodoList on edit page and align add-item dialogs ([73b6061](https://github.com/shawnphoffman/giftwrapt/commit/73b6061508a7c8b382b1c9a3c5774ce79a072883))

## [0.32.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.31.0...v0.32.0) (2026-05-15)


### ⚠ BREAKING CHANGES

* squash migrations to baseline and overhaul local dev setup

### Features

* squash migrations to baseline and overhaul local dev setup ([a813eca](https://github.com/shawnphoffman/giftwrapt/commit/a813eca31a61101d3d9acdbe710b22824a1c04ab))

## [0.31.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.30.1...v0.31.0) (2026-05-15)


### Features

* **admin:** extract mobile-app redirect URIs into dedicated editor ([e910ec7](https://github.com/shawnphoffman/giftwrapt/commit/e910ec7eeba31a3f7d3553e0cf41577d4866e9df))
* **cron:** auto-cleanup orphan claims on event date ([e4ac509](https://github.com/shawnphoffman/giftwrapt/commit/e4ac5098590ef5a2c897867e3bc9de37f662fd2a))
* **deploy:** publish Railway one-click template ([c985642](https://github.com/shawnphoffman/giftwrapt/commit/c985642d2d299d1ca13ef9b26a682e658de830cd))
* **intelligence:** ai-assisted rename for convert (list-hygiene phase 2) ([0a503c0](https://github.com/shawnphoffman/giftwrapt/commit/0a503c0324b3aca5335c5cb087a167879236fae6))
* **intelligence:** list-hygiene analyzer for upcoming archive events ([6153bc3](https://github.com/shawnphoffman/giftwrapt/commit/6153bc3fcd1af9efc7798ffb0d065686e45627d5))
* **intelligence:** merge duplicate event lists (list-hygiene phase 2) ([e18836d](https://github.com/shawnphoffman/giftwrapt/commit/e18836d1965ad0eb08b4e18ca784a7234e6bbf7f))
* **intelligence:** stale-public-list detection (list-hygiene phase 2) ([6e1ecce](https://github.com/shawnphoffman/giftwrapt/commit/6e1eccee992fe698732c0743c21a9ea0a5660248))
* **items:** add pendingDeletionAt + read-time safety net ([6f68492](https://github.com/shawnphoffman/giftwrapt/commit/6f684921b39d1bf25b037c50c7de184658edaee9))
* **items:** orphan-claim flow for recipient-deleted items ([16378fa](https://github.com/shawnphoffman/giftwrapt/commit/16378fa14153341507be4f745eec5ad1addd6ebb))
* **me:** list-type legend modal ([cbb3079](https://github.com/shawnphoffman/giftwrapt/commit/cbb3079ee3d387f88683a9da72bfccdfa61fe73b))
* **orphan-claims:** per-list alert + /purchases summary UI ([57cada7](https://github.com/shawnphoffman/giftwrapt/commit/57cada749a9bfdc5ded6e16ec2133ef8f529a83b))
* **settings:** hoist mobileRedirectUris to top-level mobileApp config ([51f9be1](https://github.com/shawnphoffman/giftwrapt/commit/51f9be1ba2dd2cf28b165c195f60ff2a917f773b))


### Bug Fixes

* **auth:** auto-revoke other sessions + mobile keys on password change ([bcd160e](https://github.com/shawnphoffman/giftwrapt/commit/bcd160e6505951e1098f39957ce7b2404b10c587))
* **build:** keep client bundle free of node:crypto ([4b569b7](https://github.com/shawnphoffman/giftwrapt/commit/4b569b74fd74e473c03410dcf8be38f771663921))
* **comments:** warn that comments are public in the input placeholder ([84b3815](https://github.com/shawnphoffman/giftwrapt/commit/84b3815f0e6b14babf437203846df9d16e8737ba))
* **email:** surface Resend errors from sendTestEmail ([1a6d159](https://github.com/shawnphoffman/giftwrapt/commit/1a6d159cd35a319928d726e260aa85810d715e69))
* **images:** upgrade http image URLs to https ([e2c6a4e](https://github.com/shawnphoffman/giftwrapt/commit/e2c6a4eebb0651c174312c9e38bf645e98364f2e))
* **markdown-notes:** show list bullets and isolate link hover ([f87e393](https://github.com/shawnphoffman/giftwrapt/commit/f87e3933d274367d7f08c90cdd0f7872af5a77c0))
* **migrations:** split 0034 with statement-breakpoint for pglite ([843f9a1](https://github.com/shawnphoffman/giftwrapt/commit/843f9a10f22f80dc792b9e74ebb87f1bffda6d06))
* **purchases:** restore page icon color to match sidebar ([e05fcc6](https://github.com/shawnphoffman/giftwrapt/commit/e05fcc6b9ae52a00f5fcff2cdb7564604d28622b))
* **stories:** query orphan-summary link by text, not role ([148731e](https://github.com/shawnphoffman/giftwrapt/commit/148731eb208f2a6f83e4cfd8d5227af167e57f9b))
* **tests,orphan-claims:** unblock suite and resolve partner symmetrically ([ce7a682](https://github.com/shawnphoffman/giftwrapt/commit/ce7a682e91b85e0c6c2fc64826ff94b550b6db31))


### Performance Improvements

* **charts:** lazy-load recharts on purchases and admin intelligence ([d114d14](https://github.com/shawnphoffman/giftwrapt/commit/d114d14ad37ed6537d66b984523210dad57fd767))
* **email:** lazy-load templates in resend so they stay out of routes ([61646c0](https://github.com/shawnphoffman/giftwrapt/commit/61646c06a1ee06f41308210441b25e22c935ca7c))

## [0.30.1](https://github.com/shawnphoffman/giftwrapt/compare/v0.30.0...v0.30.1) (2026-05-13)


### Bug Fixes

* **cron:** fix stale .notes/cron-and-jobs.md path in code comments ([6a8507f](https://github.com/shawnphoffman/giftwrapt/commit/6a8507fe07a006eb4291cea34226f66277a58384))

## [0.30.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.29.0...v0.30.0) (2026-05-12)


### Features

* **holidays:** route Mother's Day per country, expand catalog ([517328c](https://github.com/shawnphoffman/giftwrapt/commit/517328cba6fb87d517bf98bbcea991e839dabdf9))
* **widget:** add custom_holidays resolution path ([be7ce83](https://github.com/shawnphoffman/giftwrapt/commit/be7ce830b912811de59f9f1d241369db38ec17ef))
* **widgets:** redesign upcoming-holidays feed as per-user list ([939e8ab](https://github.com/shawnphoffman/giftwrapt/commit/939e8abcc21fb3b6063c451131a6d6b6b5cccac6))


### Bug Fixes

* **admin:** gate custom-holidays section on enableGenericHolidayLists ([e783264](https://github.com/shawnphoffman/giftwrapt/commit/e78326437e71775d2661754a9067a95f3c92cd7d))
* **admin:** unfilter relation-labels picker in admin edit-user flow ([d4cadfb](https://github.com/shawnphoffman/giftwrapt/commit/d4cadfb79c8574005c103ad7d4b31e747916f496))
* **cron:** satisfy tanstack-start serializer for admin cron return types ([1051316](https://github.com/shawnphoffman/giftwrapt/commit/10513160ddee0ad9304dec189d567fc83fbb4168))
* **permissions:** hide restricted indicator from restricted users ([bf4a181](https://github.com/shawnphoffman/giftwrapt/commit/bf4a1815781dffda35e45b79bc8b046db89694e8))
* **profile:** replace native date input with masked date picker ([3b7bd9c](https://github.com/shawnphoffman/giftwrapt/commit/3b7bd9c8f80cd8ca771bf45aef31f2657e13513b))

## [0.29.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.28.0...v0.29.0) (2026-05-12)


### Features

* **admin,profile:** partner anniversary + relationships in admin edit ([3ab04df](https://github.com/shawnphoffman/giftwrapt/commit/3ab04dff0a64981fb8ab1673a17ed8283848c55e))
* **admin:** add Custom Holidays section, replace legacy catalog UI ([ecf0aaa](https://github.com/shawnphoffman/giftwrapt/commit/ecf0aaa85e96f9c7dd5f38ad3c44e82ea5757da6))
* **admin:** expand reminder + relationship-reminder UI ([affcd89](https://github.com/shawnphoffman/giftwrapt/commit/affcd8924f464447c1564bdf4058670e119d4e08))
* **admin:** generic-holiday settings section and renamed gates ([ef446fe](https://github.com/shawnphoffman/giftwrapt/commit/ef446fe78236f6e900c9160e7237a6109f9e3c09))
* **admin:** parental-relations admin section and mobile flag ([54163c8](https://github.com/shawnphoffman/giftwrapt/commit/54163c854fd4fb39f1574ce13a06e1e75c31a280))
* **api:** get/add/remove user relation labels ([3d370d9](https://github.com/shawnphoffman/giftwrapt/commit/3d370d9c1d612fb8819b964f1755e128a52a265e))
* **auth:** "Sign in with OpenID" - external OIDC client end-to-end ([e9bd995](https://github.com/shawnphoffman/giftwrapt/commit/e9bd99580e8bf98a99e8fd337cc742cd6f593412))
* **avatars:** shrink dependent avatar large variant on mobile ([23d6d02](https://github.com/shawnphoffman/giftwrapt/commit/23d6d021eb4a250a1221cd7f893d75396f3ab727))
* **cron:** add list-owner-reminders + relationship-reminders fan-outs ([e5105be](https://github.com/shawnphoffman/giftwrapt/commit/e5105bee79f59e0141cae5eff4cf397d416c6261))
* **cron:** auto-archive supports customHolidayId resolution ([8318a59](https://github.com/shawnphoffman/giftwrapt/commit/8318a59239a31bf2aa2da775c4aa5b545b2a7a80))
* **cron:** daily parental-relations reminder pass ([79e90c5](https://github.com/shawnphoffman/giftwrapt/commit/79e90c514f2175dfcc23237c761eb7e673262008))
* **cron:** generic-holiday auto-archive pass and email send ([be7bc86](https://github.com/shawnphoffman/giftwrapt/commit/be7bc862c8104fbbf2089c8edb1e394537307c34))
* **cron:** wire enableChristmasEmails for post-archive owner email ([35c7de3](https://github.com/shawnphoffman/giftwrapt/commit/35c7de387b7e74d3b21d7efd542bb6f7782cd177))
* **db:** add 'holiday' list type and metadata columns ([97772dd](https://github.com/shawnphoffman/giftwrapt/commit/97772dd9a76dc2cfb10ac0f1809791aad2044665))
* **db:** user_relation_labels table and relation_label enum ([442d393](https://github.com/shawnphoffman/giftwrapt/commit/442d3939c805edb82382bf49c7cf22b3341c96e8))
* **emails:** add pre-event reminder templates and send wrappers ([164136d](https://github.com/shawnphoffman/giftwrapt/commit/164136df46746179eb19d599d9b47bd09e9fa557))
* **emails:** generic post-holiday email template ([d553fe3](https://github.com/shawnphoffman/giftwrapt/commit/d553fe33d7e18b598eb6673cfd99a19c7b5098d9))
* **emails:** parental-relations reminder template + send fn ([c1447ec](https://github.com/shawnphoffman/giftwrapt/commit/c1447eca7c6317eac1c5fbb4595ac0d9e8e70265))
* **holidays:** admin-curated holiday catalog ([6f4e050](https://github.com/shawnphoffman/giftwrapt/commit/6f4e05061cd4e7c417050e46a73fbd800fa2b4d5))
* **holidays:** make every catalog entry opt-in by default ([435c965](https://github.com/shawnphoffman/giftwrapt/commit/435c96522131aae17205f82d0c1f528cf5980c04))
* **intelligence:** "set your people" analyzer ([e6df13d](https://github.com/shawnphoffman/giftwrapt/commit/e6df13d5526636442516731070971da334943e60))
* **intelligence:** add per-item polish suggestion analyzers ([3e83fc6](https://github.com/shawnphoffman/giftwrapt/commit/3e83fc69a9a490027b272afe708ea1bd3188a308))
* **intelligence:** add per-list filter popover to the suggestions page ([a3ac9e8](https://github.com/shawnphoffman/giftwrapt/commit/a3ac9e873334e791744c2f853392625772cc42e4))
* **intelligence:** bundle noisy per-item recs into per-list cards with sub-item actions ([f5f2c46](https://github.com/shawnphoffman/giftwrapt/commit/f5f2c463c940a16c423fe41894ea3bb862684ef3))
* **intelligence:** exclude todo lists from analyzers ([83f6754](https://github.com/shawnphoffman/giftwrapt/commit/83f6754f44ffbd57802ad869f75b68a8981f3a5e))
* **lists:** country and holiday pickers for the holiday list type ([deb618a](https://github.com/shawnphoffman/giftwrapt/commit/deb618ac6f77ea9fc7c4f5133894cb3aae018c05))
* **lists:** curated holiday catalog backed by date-holidays ([4cc416b](https://github.com/shawnphoffman/giftwrapt/commit/4cc416b784a85f6e36e3b98f11e93e184e526a36))
* **lists:** enforce admin list-type toggles in API ([e88eeca](https://github.com/shawnphoffman/giftwrapt/commit/e88eeca5c2bb79df8a0bb2a1649bcbe5bc783e29))
* **lists:** show recipient avatar on edit header for non-owner lists ([19f52f9](https://github.com/shawnphoffman/giftwrapt/commit/19f52f95f341a12ff5aae077f2822d583d8f3e01))
* **lists:** use customHolidays picker on create and settings flows ([32bb3f1](https://github.com/shawnphoffman/giftwrapt/commit/32bb3f1b2c405f967ceef7ec9173ded7f52976dd))
* **lists:** validate holiday metadata on create and update ([d01f964](https://github.com/shawnphoffman/giftwrapt/commit/d01f964fb6865cf57c8b0412323759393f09815d))
* **mobile-api:** capabilities probe and TOTP challenge fork ([12687d1](https://github.com/shawnphoffman/giftwrapt/commit/12687d1afbee2999477d480c51fc4842505c3c4b))
* **mobile-api:** passkey sign-in begin/finish endpoints ([23597ab](https://github.com/shawnphoffman/giftwrapt/commit/23597ab9f4f9b19c9b7ee861e436f0dee9f1155f))
* **mobile-api:** switch passkey to browser-driven flow ([4f4bee9](https://github.com/shawnphoffman/giftwrapt/commit/4f4bee9a09c4091a2747ed24a63c0b77b69afd70))
* **mobile-api:** wire OIDC begin/finish stub and fix capabilities probe ([8633088](https://github.com/shawnphoffman/giftwrapt/commit/863308892c85b91e5c1e16208598c62e0d74b515))
* **profile:** add optional bidirectional partner anniversary ([da38d7d](https://github.com/shawnphoffman/giftwrapt/commit/da38d7dc505f470656b6805a433ee1a2158451b9))
* **relationships:** per-arm gating, drop legacy enableParentalRelations ([71285eb](https://github.com/shawnphoffman/giftwrapt/commit/71285eb068adf202c406933d79e74a761078d8c8))
* **schema:** add custom_holidays, custom_holiday_reminder_logs, todo_items ([5049b56](https://github.com/shawnphoffman/giftwrapt/commit/5049b56358349caed6733edc3808ad6db73be147))
* **scrapers:** extract aggregate review rating from product pages ([68154f5](https://github.com/shawnphoffman/giftwrapt/commit/68154f51906680d7d3c4b784dc8cfe3ff6b40360))
* **screenshots:** dedicated screenshot env + new routes ([1d0192a](https://github.com/shawnphoffman/giftwrapt/commit/1d0192a1dae35e5c397aa9abfcc18db07a0a74ea))
* **screenshots:** emit diagonal split images per viewport ([ecf183f](https://github.com/shawnphoffman/giftwrapt/commit/ecf183f8ed2481472e615c70121548327f0e4842))
* **screenshots:** mirror basic screenshots to docs ([17981c3](https://github.com/shawnphoffman/giftwrapt/commit/17981c3b49c93792d33089d17d370c9aaa45cda9))
* **settings:** add reminder + relationship-reminders keys ([c808283](https://github.com/shawnphoffman/giftwrapt/commit/c808283d1addd4c57fac5cbaa6ed224ba81e8a30))
* **settings:** parental-relations flag and reminder lead-time ([2f96b00](https://github.com/shawnphoffman/giftwrapt/commit/2f96b00bc7c0deed4d17bac6372fde9de51c1f52))
* **settings:** rename christmas gate and add generic-holiday flags ([7fe8424](https://github.com/shawnphoffman/giftwrapt/commit/7fe8424956b86db24a592e3f84aefea512f7cf31))
* **sse:** broadcast item, comment, addon, and list events ([4c61fbf](https://github.com/shawnphoffman/giftwrapt/commit/4c61fbfd503e7b0b637945070dfe9c61ec2e0fdd))
* **sse:** subscribe /me, edit, and organize surfaces ([a17706b](https://github.com/shawnphoffman/giftwrapt/commit/a17706b29b1259331d0736744cb9a10938806403))
* **sse:** subscribe recent and purchases feed surfaces ([8e8ef79](https://github.com/shawnphoffman/giftwrapt/commit/8e8ef79f943532f8af27df6943a0b8ea700e4e1a))
* **todos:** add todo API + list-type isolation rules ([4bf4dbe](https://github.com/shawnphoffman/giftwrapt/commit/4bf4dbe394c057437dd346cdc06dd10ce2303813))
* **todos:** minimal todo-list UI surface ([6cade17](https://github.com/shawnphoffman/giftwrapt/commit/6cade171400a70668b22acce09d8b3854f6f7533))
* **ui:** add TreeRow primitive with reusable hierarchy connectors ([18d0979](https://github.com/shawnphoffman/giftwrapt/commit/18d0979867872c8346de7fec71374ecf9528d0ba))
* **ui:** list-type icon and tile for the holiday list type ([b18434d](https://github.com/shawnphoffman/giftwrapt/commit/b18434dfe27104d5bbee137a937266de63efbcc5))
* **ui:** profile section for tagging mothers and fathers ([3479288](https://github.com/shawnphoffman/giftwrapt/commit/3479288812168717c79c2c1e9c647999873d5ca0))
* **widgets:** upcoming-holidays feed alongside birthdays ([38b83c1](https://github.com/shawnphoffman/giftwrapt/commit/38b83c1026cea32e6759805be79732d320a806cd))


### Bug Fixes

* **admin:** use Select dropdown for Mother's/Father's Day country ([0d6e011](https://github.com/shawnphoffman/giftwrapt/commit/0d6e011303a29a670b46976c26fd36321504a80d))
* **auth:** drop server-fn URLs from the post-sign-in redirect ([a4192d8](https://github.com/shawnphoffman/giftwrapt/commit/a4192d8688f4006a2ccfb135f3ad4e686ce9c8e5))
* **crypto:** pin GCM auth tag length to 16 bytes ([e15c2ca](https://github.com/shawnphoffman/giftwrapt/commit/e15c2ca980dd3ecf357af155e7c4201d2f605915))
* **intelligence:** per-item delete rows + pending overlay on rec cards ([8a99283](https://github.com/shawnphoffman/giftwrapt/commit/8a9928384e462878063267173484e9fcb50f034b))
* **intelligence:** point relation-labels rec at /settings/ via path-shaped nav ([d777588](https://github.com/shawnphoffman/giftwrapt/commit/d777588817c9e574b8ab3eb0f4279207bf9d93d8))
* **intelligence:** skip primary-list rec for dependent subjects ([7368f88](https://github.com/shawnphoffman/giftwrapt/commit/7368f882a0d8c538ee7d7d32423ea0a696f4b258))
* **lists:** widen create-list dialog and truncate long select values ([2b93f94](https://github.com/shawnphoffman/giftwrapt/commit/2b93f94df5ff5852d69e8d0d921eedaf9e28b4b8))
* **me:** wrap children's lists in ListsCard like dependents' ([559bcd0](https://github.com/shawnphoffman/giftwrapt/commit/559bcd05ae641d0040e3eb34258912ec765e7d14))
* **mobile-api:** wrap GET /v1/app-settings in `{ settings }` ([99f7a47](https://github.com/shawnphoffman/giftwrapt/commit/99f7a473550a52b6755aa2633a20a35f8972e7df))
* **mobile-api:** wrap GET /v1/storage/status in `{ status }` with `canUpload` ([eb1d91d](https://github.com/shawnphoffman/giftwrapt/commit/eb1d91daa9cf99757f81610c8d0d674b986cc382))
* **readme:** trim and route to giftwrapt.dev ([3673188](https://github.com/shawnphoffman/giftwrapt/commit/36731886cfa36d25b3c152f31ddb8d896039fe88))
* **screenshots:** wait for all images to load before capture ([eab6145](https://github.com/shawnphoffman/giftwrapt/commit/eab6145bb60543987ca61f266be43a72acbd801f))
* **settings:** drop zod defaults so partial().parse stays sparse ([f000626](https://github.com/shawnphoffman/giftwrapt/commit/f000626214afc3aea719e0a1576e20d4d7644e0f))
* **storybook:** stub @tanstack/react-start/server to unblock build ([7258e3c](https://github.com/shawnphoffman/giftwrapt/commit/7258e3cd066b7249ef6899a6f96a7336290b1493))
* **ui:** keep first-paint splash dark and centered ([99b55bb](https://github.com/shawnphoffman/giftwrapt/commit/99b55bbf414e8baafa70b70a9263832dd4355189))

## [0.28.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.27.0...v0.28.0) (2026-05-05)


### Features

* **admin:** add scheduling page with cron run history and manual triggers ([99df09e](https://github.com/shawnphoffman/giftwrapt/commit/99df09e02d303bdb939c92c499555e92f379f050))
* **deploy:** wire cron defaults across vercel, render, and self-host ([afdf681](https://github.com/shawnphoffman/giftwrapt/commit/afdf681da96c41022fda805f0cf1a95fab23345d))
* **filters:** add price filter with presets and custom range ([6170240](https://github.com/shawnphoffman/giftwrapt/commit/61702404ba49e23944117fd3f761356357c4ddc3))
* **import:** add itemScrapeJobs schema and import settings ([7509324](https://github.com/shawnphoffman/giftwrapt/commit/7509324d09ebb9e7970eb677c6171d9b213351a5))
* **import:** amazon wishlist source ([fedfa63](https://github.com/shawnphoffman/giftwrapt/commit/fedfa63cd7e192020cb69ce1d13b3bbf04ed7207))
* **import:** apple notes source ([1e750c9](https://github.com/shawnphoffman/giftwrapt/commit/1e750c99066433fb3026199ac48ff880013df64f))
* **import:** bulkCreateItems server fn ([9555cea](https://github.com/shawnphoffman/giftwrapt/commit/9555cea2f6bf07b28553819634c65a0fcac2fe89))
* **import:** paste-urls source ([5be1bee](https://github.com/shawnphoffman/giftwrapt/commit/5be1bee8d150a009591af4b53c4572dbaed23154))
* **import:** preview table for bulk imports ([1562369](https://github.com/shawnphoffman/giftwrapt/commit/1562369648756ef9fdb82fe8271b9373fdd5a9d8))
* **import:** scrape-queue runner with cron tick ([8ce042a](https://github.com/shawnphoffman/giftwrapt/commit/8ce042a6d5d5f727cc52cf3b280ddf69570e6288))
* **intelligence-admin:** polish admin page ([7bf6226](https://github.com/shawnphoffman/giftwrapt/commit/7bf622656753a8bba103a01dc0e745e8697accdb))
* **intelligence:** add CLI scripts for Shape B/C deployments ([10abe86](https://github.com/shawnphoffman/giftwrapt/commit/10abe86a9ff2cd13ea843cede4ae32e8f195157a))
* **intelligence:** add DB schema and admin settings ([eaf5622](https://github.com/shawnphoffman/giftwrapt/commit/eaf5622db465c942ba02d23fdc1f2d87f05e33a0))
* **intelligence:** add per-run debug panel to admin runs table ([#62](https://github.com/shawnphoffman/giftwrapt/issues/62)) ([1786fb6](https://github.com/shawnphoffman/giftwrapt/commit/1786fb615d2a3517d515b1ff1bd562b73f9d564e))
* **intelligence:** admin run debug panel + settings cleanup ([#63](https://github.com/shawnphoffman/giftwrapt/issues/63)) ([0c458ec](https://github.com/shawnphoffman/giftwrapt/commit/0c458ecca8cce3eaf189a9d946d865f1dd36b2fb))
* **intelligence:** adminRunForMe + integration tests ([1e60f34](https://github.com/shawnphoffman/giftwrapt/commit/1e60f346744b8127c90916d94a418dc5d243c0d2))
* **intelligence:** allow un-dismissing recs from the suggestions page ([275b810](https://github.com/shawnphoffman/giftwrapt/commit/275b8103f202b7a6e503572c71b7221772dc7634))
* **intelligence:** confirm rec-resolving actions in a dialog ([4753958](https://github.com/shawnphoffman/giftwrapt/commit/47539582ecff0e624219401a2f19c8dbba4e11d9))
* **intelligence:** cron endpoint and server functions ([f300e5b](https://github.com/shawnphoffman/giftwrapt/commit/f300e5ba6a96ab2fe3097cb5f32ddb6bbcbd6605))
* **intelligence:** grouping analyzer with apply-able recs ([691419e](https://github.com/shawnphoffman/giftwrapt/commit/691419ebea03a56d0eabb99fa5c7bbed82b682a1))
* **intelligence:** include dependents in guardian recommendations ([13e468c](https://github.com/shawnphoffman/giftwrapt/commit/13e468c23b51ef7c68e8a6c4eb1683606c04a968))
* **intelligence:** pipeline core, three analyzers, runner ([38dbbce](https://github.com/shawnphoffman/giftwrapt/commit/38dbbce839c0024a32a6474cf3ff4948b2c3aa73))
* **intelligence:** rename to Suggestions, split admin into sub-routes ([2c32a01](https://github.com/shawnphoffman/giftwrapt/commit/2c32a0123362be3a2bdda2297af01f741043ee1c))
* **intelligence:** storybook scaffolding for AI recommendations page ([d7672ad](https://github.com/shawnphoffman/giftwrapt/commit/d7672ada264b9dea64ff89374573a20cd815b7ab))
* **intelligence:** user-list actions card with per-user run + stats ([8e97178](https://github.com/shawnphoffman/giftwrapt/commit/8e97178c4d7eee80504d18e6afccad6c3dcf73d1))
* **intelligence:** wire admin intelligence route ([3fe0791](https://github.com/shawnphoffman/giftwrapt/commit/3fe0791962fb22fa4bd016b1fa4b1e2fa47432b0))
* **intelligence:** wire delete-items + set-primary-list apply kinds ([1ad2efe](https://github.com/shawnphoffman/giftwrapt/commit/1ad2efec3244c0daae1adbb35dba38c67975c929))
* **intelligence:** wire user-facing route + nav and add tests ([b35c5af](https://github.com/shawnphoffman/giftwrapt/commit/b35c5af9e326931ab5175d96a65f7c69a613a38d))
* **items:** always show Group submenu with create-and-assign options ([3f8e8a1](https://github.com/shawnphoffman/giftwrapt/commit/3f8e8a1dcfbb7a75a6f706ad2edf3edf77d7b227))
* **items:** split add-item button with import dropdown ([c35a247](https://github.com/shawnphoffman/giftwrapt/commit/c35a247252fe2a857161e319e9e99670af1cbc0e))
* **lists:** hide users without lists, surface them in heading popover ([f985b11](https://github.com/shawnphoffman/giftwrapt/commit/f985b11c2ccbb1f7f3c857fa58be9146ca669ae6))
* **lists:** interleave dependents with users by upcoming birthday on All Lists ([5ac798f](https://github.com/shawnphoffman/giftwrapt/commit/5ac798ffa220e123d07fc2adc856992cf41d1a79))
* **lists:** pair Type with List-is-for, swap private checkbox for switch ([dd2b7ae](https://github.com/shawnphoffman/giftwrapt/commit/dd2b7ae873750cc08bb5caabe5d3fcd628aa4e62))
* **sidebar:** hide Suggestions link when no active recs ([9da9458](https://github.com/shawnphoffman/giftwrapt/commit/9da9458021e9b27cc619ceab05464abedf2264c2))
* **storybook:** add project patterns reference ([d8e877e](https://github.com/shawnphoffman/giftwrapt/commit/d8e877e22c664913dac597a22ac443f3aead271e))
* **theme:** add split button to project patterns ([8318762](https://github.com/shawnphoffman/giftwrapt/commit/8318762ae813ff9dea28f91c248d5ebdbfff1823))
* **theme:** add split button to theme reference ([f424bd1](https://github.com/shawnphoffman/giftwrapt/commit/f424bd11f4d7571ecf6cc00188ce0989b17d2a7d))
* **theme:** document canonical Card variants in project-patterns story ([c632084](https://github.com/shawnphoffman/giftwrapt/commit/c632084da58f6a1b29ac84c64dcb2bbfe59b465b))
* **ui:** add lg size variant to Switch ([83e31e1](https://github.com/shawnphoffman/giftwrapt/commit/83e31e1a791397a45c0a76d2b4d3c0e32da2c684))


### Bug Fixes

* **admin:** use EyeOff icon for restricted access glyph ([ce9aa2a](https://github.com/shawnphoffman/giftwrapt/commit/ce9aa2a00f12c99ad9ad0efb3aa3dd4f1651798e))
* **db:** allow null app_settings.value ([de441b9](https://github.com/shawnphoffman/giftwrapt/commit/de441b9be4c0238b0911d27af755772dce046fed))
* **error-boundary:** make Go home actually clear error state ([daf535b](https://github.com/shawnphoffman/giftwrapt/commit/daf535b23247082cc7a863131a3456b91d2fd71b))
* **intelligence:** coerce admin run-summary aggregate to Date ([ad8bdb8](https://github.com/shawnphoffman/giftwrapt/commit/ad8bdb84d096b38a2284b17c849b184d7d1a1d98))
* **intelligence:** make navigation actions actually navigate ([2dcb3de](https://github.com/shawnphoffman/giftwrapt/commit/2dcb3ded78183324712a0cd69d402c1915559a6f))
* **intelligence:** scope stale-items recs to the items the AI flagged ([0557e02](https://github.com/shawnphoffman/giftwrapt/commit/0557e02908aad38ff5ec847d01293a20797da5ce))
* **items:** darken claim-state copy for light-mode contrast ([1a41520](https://github.com/shawnphoffman/giftwrapt/commit/1a41520d87b6d6f01242d55b75a3810a0364ddcc))
* **lists:** wait for both user and dependent queries on All Lists ([788656d](https://github.com/shawnphoffman/giftwrapt/commit/788656dfd82a41c416b56d1d397579778960e119))
* **theme:** tidy split button styles and labels ([85a6177](https://github.com/shawnphoffman/giftwrapt/commit/85a61778b318025b5cc3c5494730a77691ad5d5d))
* **version-check:** single toast for stale build ([bc73515](https://github.com/shawnphoffman/giftwrapt/commit/bc7351572794940c33ecba72e6e55fdd0392a675))

## [0.27.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.26.0...v0.27.0) (2026-05-02)


### Features

* **filters:** add date-range filter with presets and custom range ([9461d94](https://github.com/shawnphoffman/giftwrapt/commit/9461d9460e26dd1b1bb83c1197afffd6602c8628))
* **items:** rework reorder panel with multi-select drag and mobile-friendly grip ([6eab08d](https://github.com/shawnphoffman/giftwrapt/commit/6eab08dd0647a1b646ae420600ebfb112b68d204))
* **items:** show dependent lists in move/bulk-move pickers ([2e9496a](https://github.com/shawnphoffman/giftwrapt/commit/2e9496a2587e4a24cd8152b157174d458b476fec))
* **lists:** allow reassigning a list to a dependent from settings ([d71e4ec](https://github.com/shawnphoffman/giftwrapt/commit/d71e4ec5cb6f0d5bc6b0dd020be1eeac42be360a))
* **received:** aggregate by gifter household with timeframe + KPIs ([fc38b50](https://github.com/shawnphoffman/giftwrapt/commit/fc38b5084a94252d54912bb97a23b1dd67c000ba))


### Bug Fixes

* **db:** bump 0017 journal when past 0016 high-water mark ([1aafefe](https://github.com/shawnphoffman/giftwrapt/commit/1aafefe2a7a1782df1cc8977a1f4b04cc38a104c))
* **db:** fall back to POSTGRES_URL in drizzle config ([b8c37df](https://github.com/shawnphoffman/giftwrapt/commit/b8c37df13b64789c9a40e5b519ebba0ceee5c6a2))
* **items:** don't auto-scrape unchanged URL on edit ([6e355d2](https://github.com/shawnphoffman/giftwrapt/commit/6e355d2667c21e6e303bd53ed369a5636c6cfc2e))

## [0.26.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.25.0...v0.26.0) (2026-05-02)


### Features

* **admin:** redesign users list with subgrid alignment and richer per-row info ([dd12ee6](https://github.com/shawnphoffman/giftwrapt/commit/dd12ee6b099919c7f45b2c799ce396d8cb8e492c))
* **admin:** section permissions matrix legend and add 50-user story ([5cd515d](https://github.com/shawnphoffman/giftwrapt/commit/5cd515dfa60c7c4e8d2582c6436aee8c116e314e))
* **admin:** show banner when admins are missing 2FA ([5770c8e](https://github.com/shawnphoffman/giftwrapt/commit/5770c8ec8310fea7a73e103393376a351a860a39))
* **auth:** use 6-slot OTP input on 2FA challenge ([5446c6d](https://github.com/shawnphoffman/giftwrapt/commit/5446c6dd3c2bb1881d55af19ff0f7d12bde190c2))
* **dependents:** admin-only CRUD with shadcn confirms ([690af28](https://github.com/shawnphoffman/giftwrapt/commit/690af28011e8fddce9ff39bccabc948cd5a312d2))
* **dependents:** non-user gift recipients (pets, babies, anyone managed) ([ae4677f](https://github.com/shawnphoffman/giftwrapt/commit/ae4677ff188bd4e99d956636c491c0d1b6d99e86))
* **items:** unify badge with over-claim and unavailable states ([add9c43](https://github.com/shawnphoffman/giftwrapt/commit/add9c43357ec50f545c6d68910ab5be8d717cc8c))
* **lists:** nudge owners to pick a primary list ([abf8882](https://github.com/shawnphoffman/giftwrapt/commit/abf888275094050307d422fcc14f129a44c0f4bf))
* **lists:** surface primary list at top of all-lists view ([50acf67](https://github.com/shawnphoffman/giftwrapt/commit/50acf673f934baf05ff17dc6bd13ded17027d439))
* **permissions:** add restricted access level ([a3237d2](https://github.com/shawnphoffman/giftwrapt/commit/a3237d22dcc90e4085db5aa3d21c048bcf42e806))
* **settings:** disable already-partnered users in partner picker ([8668ccd](https://github.com/shawnphoffman/giftwrapt/commit/8668ccd9b6aff59f067af1cd5484e4cfcaa000c7))


### Bug Fixes

* **auth:** center sign-out spinner ([ae5bd32](https://github.com/shawnphoffman/giftwrapt/commit/ae5bd320e74e22ff895c0529de811b4ce72acf28))
* **dependents:** show dependent identity on lists for a dependent ([de75907](https://github.com/shawnphoffman/giftwrapt/commit/de759070ca8d350fa564f43879006452641a883a))
* **settings:** polish profile + 2FA copy and form spacing ([a5b2b46](https://github.com/shawnphoffman/giftwrapt/commit/a5b2b46251f60fa8bc86bc834d9b0db4f3005fa3))
* **settings:** stop infinite refetch loop in passkeys panel ([73ba7bf](https://github.com/shawnphoffman/giftwrapt/commit/73ba7bf07002317afa7e4eac704957672748a012))

## [0.25.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.24.0...v0.25.0) (2026-05-01)


### Features

* **auth:** foundation + password reset / account recovery ([ff5722a](https://github.com/shawnphoffman/giftwrapt/commit/ff5722a5a2f47a0ae6571d4674e0be7f69f8a211))
* **auth:** oidc provider with admin CRUD and consent screen ([a3d6c7e](https://github.com/shawnphoffman/giftwrapt/commit/a3d6c7e68c07bd00892e6b2a75e6bb17461ac162))
* **auth:** passkeys (webauthn) as opt-in sign-in path ([6e0f5e8](https://github.com/shawnphoffman/giftwrapt/commit/6e0f5e8a332a6d1ad97b3b9fde9e957db63c0a47))
* **auth:** totp two-factor authentication ([97f1d1b](https://github.com/shawnphoffman/giftwrapt/commit/97f1d1b5b1091351f1caf54cfbdccad2223a0314))
* **mobile-api:** add /me/profile, /me/people, /me/gifts for MCP sidecar ([68c1637](https://github.com/shawnphoffman/giftwrapt/commit/68c1637bf5f5f92968d594168e5c15f37cf539ba))
* **mobile-api:** land iOS-facing REST surface and isolate impls into _*-impl files ([52cf92a](https://github.com/shawnphoffman/giftwrapt/commit/52cf92ae25531fae0ee22ce6bc26f0b8190f811a))
* **screenshots:** add interactive Playwright capture CLI ([c31c672](https://github.com/shawnphoffman/giftwrapt/commit/c31c67277980a394161e8eb7464733a1afd82a63))
* **seed:** add screenshots fixture seeder ([c52b1e4](https://github.com/shawnphoffman/giftwrapt/commit/c52b1e48cf9e5bd0c84fa1fb81c9763a75266fa8))
* **ui:** refine group, settings, comment, and lightbox interactions ([a340a64](https://github.com/shawnphoffman/giftwrapt/commit/a340a642a8c00fd7d3528f597e47a477f7cfdfc8))


### Bug Fixes

* **admin:** refresh public app-settings after admin toggle ([286122d](https://github.com/shawnphoffman/giftwrapt/commit/286122dfb49a55efa20376864817b74e71c42121))
* **lists:** rework owner and editors avatar stack on list rows ([24ade32](https://github.com/shawnphoffman/giftwrapt/commit/24ade326d34aeca9ae6614e439e6693e8dd627b6))

## [0.24.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.23.0...v0.24.0) (2026-04-30)


### Features

* **api:** add /api/mobile/v1/lists/public, narrow public-lists shape ([2126920](https://github.com/shawnphoffman/giftwrapt/commit/21269208a30e5e5cb4be387d677b9e5d0444b27a))
* **auth:** add storybook stories for sign-in and sign-out pages ([d16c113](https://github.com/shawnphoffman/giftwrapt/commit/d16c11374005c39deece5db41f599eeba571c169))
* **items:** cap priority tab height at 64px ([bc523fe](https://github.com/shawnphoffman/giftwrapt/commit/bc523fe562007d80fa45b4f3b56596dd1b246804))
* **items:** group known vendors and show counts in vendor filter ([d06e24e](https://github.com/shawnphoffman/giftwrapt/commit/d06e24eb3b94df09f2263c4ad5b4476dee5d0bef))
* **list-row:** show avatar+name tooltip on hover ([0c097ba](https://github.com/shawnphoffman/giftwrapt/commit/0c097ba67fd5bc35a84b8c1f20fa1373cb0a67b2))
* **lists:** expose child birthdates on getMyLists ([3844127](https://github.com/shawnphoffman/giftwrapt/commit/3844127db5346ecd7e65c528075646d725380e14))
* **lists:** expose lastGiftedAt for upcoming-birthdays widget ([1e32bbe](https://github.com/shawnphoffman/giftwrapt/commit/1e32bbe74fe589165810524ee00f9acf85b48f81))
* **lists:** open settings sheet from row Edit, hide denied users ([803a6d4](https://github.com/shawnphoffman/giftwrapt/commit/803a6d44c64753aa758497d9c7bf0f303633c6c2))
* **me:** differentiate gift-ideas recipient and list owner ([d41fdec](https://github.com/shawnphoffman/giftwrapt/commit/d41fdec06e95a8c15be4d665f7722e024a7780cc))
* **me:** show editable gift-ideas lists in Gift Ideas section ([7718dcc](https://github.com/shawnphoffman/giftwrapt/commit/7718dcc1b6b7b9f3bdb4fcbdba0d23fc2ba7eed9))
* **mobile-api:** add PATCH and DELETE for items on v1 ([c661014](https://github.com/shawnphoffman/giftwrapt/commit/c6610147b950eecbb850f33d7de4d6c38781abe5))
* **mobile-api:** add per-user device key management ([092c2f8](https://github.com/shawnphoffman/giftwrapt/commit/092c2f845ca204361c56e24cae800de1200eb767))
* **notes:** style links to stand out in light and dark modes ([1d305bc](https://github.com/shawnphoffman/giftwrapt/commit/1d305bc601473fd10d7fe60e269375a96a392433))
* **settings:** add icons to settings nav links ([bc38dce](https://github.com/shawnphoffman/giftwrapt/commit/bc38dce0b41fe766fe5b56d6f88c5578505fa069))
* **temp:** add /temp/widgets preview for iOS birthdays widget ([a8fb619](https://github.com/shawnphoffman/giftwrapt/commit/a8fb61934cf32c423548a57c3f5ed2a356ef8a35))


### Bug Fixes

* **auth:** hard-reload after sign-in to dodge cookie/cache races ([645d365](https://github.com/shawnphoffman/giftwrapt/commit/645d365184ef4b4df57fd7c2474fb5416e7b4fc8))
* **auth:** raise mobile apiKey plugin rate limit ([843f8f4](https://github.com/shawnphoffman/giftwrapt/commit/843f8f4d5783da8b640ecb536f8c76acd5f50c6c))
* **list-addons:** stack header on narrow screens ([0f77833](https://github.com/shawnphoffman/giftwrapt/commit/0f77833d2c29c897d3f97d8088b7f5bc705ced37))
* **storybook:** stub getGiftIdeasRecipients in api mocks ([ee8466f](https://github.com/shawnphoffman/giftwrapt/commit/ee8466f8d588889f034e87076c28293b0843dbec))
* **styles:** prevent h1 descender clipping under truncate ([eb9a19d](https://github.com/shawnphoffman/giftwrapt/commit/eb9a19de00cc54bdaf336bca1a7e2a1d8349d3af))


### Performance Improvements

* **mobile-api:** drop redundant getSession in auth middleware ([015c802](https://github.com/shawnphoffman/giftwrapt/commit/015c802b0e43ac4952e11877b44027bea75a7b24))

## [0.23.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.22.0...v0.23.0) (2026-04-30)


### Features

* **client:** detect build-version mismatch after deploy ([ed0c5b2](https://github.com/shawnphoffman/giftwrapt/commit/ed0c5b2422adc5bdfb28012607a0d373849ea536))


### Bug Fixes

* **auth:** purge client caches and retry on sign-in ([04f7552](https://github.com/shawnphoffman/giftwrapt/commit/04f75528a9c5e58b094ab849b615c95d88ec80d0))
* **auth:** purge client caches on sign-out ([8173ca5](https://github.com/shawnphoffman/giftwrapt/commit/8173ca51c7992592010d9261eb0c228136aa9652))
* **forms:** disable browser autocomplete on list and item name inputs ([96d21eb](https://github.com/shawnphoffman/giftwrapt/commit/96d21eb2ef54cbc6bd9c2791c17572d8a464f02a))
* **items:** skip $ prefix when price already has one or is non-numeric ([cf13099](https://github.com/shawnphoffman/giftwrapt/commit/cf13099f2c95e7f09fd7d94634b9cbe8a7a788ec))

## [0.22.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.21.0...v0.22.0) (2026-04-30)


### Features

* **admin:** show optional vercel deployment info on debug page ([df51548](https://github.com/shawnphoffman/giftwrapt/commit/df515486dba1c139730a41cf32d7ef6463fd7847))
* **auth:** auto-derive BETTER_AUTH_URL on Vercel production ([c7fec7d](https://github.com/shawnphoffman/giftwrapt/commit/c7fec7d8a95690c3d369006efdc7e26837c0dba3))
* **items:** skip scrape for sublist URLs and lock URL during scrape ([ea0699b](https://github.com/shawnphoffman/giftwrapt/commit/ea0699beef1df6bbc45140ca1b3facaa3fbb8ba3))
* **lists:** animate user avatar on card hover ([ff15710](https://github.com/shawnphoffman/giftwrapt/commit/ff157102aff8b16a9fe59db311f7b40c088e5a87))
* **lists:** include guardian's children as gift-ideas recipients ([c749d9e](https://github.com/shawnphoffman/giftwrapt/commit/c749d9ed460ff74022031b62d77b0974751c4d33))
* **lists:** show avatar in gift-ideas recipient select ([94619f5](https://github.com/shawnphoffman/giftwrapt/commit/94619f524f4b9e157cd1004aee0e40354cb86015))
* **lists:** show recipient avatar on gift-ideas rows ([4b8313d](https://github.com/shawnphoffman/giftwrapt/commit/4b8313d1e0a983ef26536bdf61235f704f8e6b80))
* **purchases:** show partner avatar on partner-claimed rows ([1e39712](https://github.com/shawnphoffman/giftwrapt/commit/1e397126596389cbbc31337b1a975de1000cd83a))
* **ui:** show avatar alongside name in user select options ([ec15159](https://github.com/shawnphoffman/giftwrapt/commit/ec15159bebdda59562ad85fe68fe2830c0e2aa88))


### Bug Fixes

* **items:** upgrade http image URLs to https ([25c3837](https://github.com/shawnphoffman/giftwrapt/commit/25c3837da2be2b236593e4e663d5635b16b044b1))
* **lists:** widen gift-ideas recipients to anyone visible to viewer ([b967b8c](https://github.com/shawnphoffman/giftwrapt/commit/b967b8c4b19290b51a7a83f16be342fdcb174700))

## [0.21.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.20.0...v0.21.0) (2026-04-29)


### Features

* **admin:** add purge-all-lists action on /admin/data ([02dd274](https://github.com/shawnphoffman/giftwrapt/commit/02dd2746bcf784a71f0ffc8058976952b2138507))
* **admin:** show version, commit, and build time on debug page ([9b9f8e6](https://github.com/shawnphoffman/giftwrapt/commit/9b9f8e64afa89c85169132be88e7830a17544e77))

## [0.20.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.19.0...v0.20.0) (2026-04-29)


### Features

* **api:** add /api/mobile REST surface and bearer auth ([7fc3e45](https://github.com/shawnphoffman/giftwrapt/commit/7fc3e45bd515e3c66d04735c15b08ee3f704dbaf))
* **deploy:** add one-click deploy buttons for Vercel, Railway, Render, Coolify ([cae8091](https://github.com/shawnphoffman/giftwrapt/commit/cae80918bf2802b18cb7435b8bc243d430345f9b))
* **mobile:** isolate mobile API behind Hono gateway with apiKey auth ([99013f8](https://github.com/shawnphoffman/giftwrapt/commit/99013f8c8a3d0b35733bf27ed9fb6f90dc02c4bd))
* **title:** move app title from build-time env to runtime config ([2099db1](https://github.com/shawnphoffman/giftwrapt/commit/2099db1b1a2e74854f3375b65af6b093e9b6b71a))


### Bug Fixes

* **deploy:** alias @/db to client stub to keep pg out of browser bundle ([d5e68bc](https://github.com/shawnphoffman/giftwrapt/commit/d5e68bcb3f59fcd8e5aa82173168802501368b06))
* **deploy:** unblock sign-out and rate limits on multi-instance deploys ([6a8c6c8](https://github.com/shawnphoffman/giftwrapt/commit/6a8c6c846583274db0cf8e654a466f9b0df2403e))

## [0.19.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.18.0...v0.19.0) (2026-04-29)


### Features

* **items:** open add-item dialog via /me?url= and /import?url= ([6da3143](https://github.com/shawnphoffman/giftwrapt/commit/6da3143dab5a2844886f7417eadf909c1daff268))
* **validation:** cap free-text inputs and add admin counters ([ea9c814](https://github.com/shawnphoffman/giftwrapt/commit/ea9c814f6c57b14137182e19e67cc619f74bc00d))

## [0.18.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.17.0...v0.18.0) (2026-04-29)


### Features

* **addons:** refresh off-list gifts section UI ([dcd7b03](https://github.com/shawnphoffman/giftwrapt/commit/dcd7b033b7cd0d0d2040af3f4a085f55bb9b43f9))
* **admin:** add storage browser for image objects ([ddc9b7b](https://github.com/shawnphoffman/giftwrapt/commit/ddc9b7b3a678585f1f7f2525b4eee985cdeb75c5))
* **admin:** add user permissions matrix to admin/users ([af2ffec](https://github.com/shawnphoffman/giftwrapt/commit/af2ffec113496b6252f38741c0f412ef582fe2ce))
* **admin:** delete user from edit page ([97dbd37](https://github.com/shawnphoffman/giftwrapt/commit/97dbd3753f186477a1cf92f312ba74a26689a6a0))
* **admin:** show Guardian badge on users with guardianship ([b96c6f9](https://github.com/shawnphoffman/giftwrapt/commit/b96c6f9be0fd46ca3afc790e3ee5d7ddd80e3ee7))
* **claim:** tint gift icon green on claim button hover ([1850b5d](https://github.com/shawnphoffman/giftwrapt/commit/1850b5d49f94d21a04831a1e52d9bfa8c1fe382f))
* **cron:** cleanup-verification cron to purge expired tokens ([4bac914](https://github.com/shawnphoffman/giftwrapt/commit/4bac9149c9148c36d40a7caf1b5091243727e4fc))
* **items:** admin toggle to mirror external images into storage on save ([3ac1ad1](https://github.com/shawnphoffman/giftwrapt/commit/3ac1ad129e725dc96b7596d30980480c5d98a4d5))
* **items:** celebrate successful claims with a check-morph flourish ([ecf0fd2](https://github.com/shawnphoffman/giftwrapt/commit/ecf0fd2c6b2f527f1b46e0fd1250527c7aa54683))
* **items:** copy item to your own list ([f520b2c](https://github.com/shawnphoffman/giftwrapt/commit/f520b2c3f8108e9419512f882e5c42203cfae3ae))
* **items:** move list items into React Query ([9b5a106](https://github.com/shawnphoffman/giftwrapt/commit/9b5a106f85a8a454bf6c770349cfaa86d05bfb23))
* **items:** optimistic updates for group assign, delete, and bulk ops ([531e21e](https://github.com/shawnphoffman/giftwrapt/commit/531e21e1b86c8589ec374d794dfb045d3bf84b0f))
* **items:** optimistic updates with row-level saving indicator ([98b00a4](https://github.com/shawnphoffman/giftwrapt/commit/98b00a4c690a990bb11b0601413d12c3079471b5))
* **items:** render internal-list links as in-app navigation badges ([7cdb12e](https://github.com/shawnphoffman/giftwrapt/commit/7cdb12e2f5f3a5139d4723f58301f182602a739e))
* **items:** use UrlBadge in rows and reorganize storybook ([b72fc02](https://github.com/shawnphoffman/giftwrapt/commit/b72fc0295b554f96322755bf3fb9b3f2e1e51a16))
* **lists:** add back-to-parent affordance on internal-list nav ([3fe596a](https://github.com/shawnphoffman/giftwrapt/commit/3fe596af065739e660e11bc472a87ae6da726f7d))
* **lists:** refresh list header avatar and empty-state alignment ([39b0e29](https://github.com/shawnphoffman/giftwrapt/commit/39b0e29aea732b59d11a8687dcbcac3d9c071ba6))
* **notes:** autolink bare URLs in rendered markdown notes ([7901141](https://github.com/shawnphoffman/giftwrapt/commit/79011418b51c14d6c029cf8d5d1042ffed3f9098))
* **purchases:** stack priority icon under type icon in detail row ([f04d18c](https://github.com/shawnphoffman/giftwrapt/commit/f04d18c3c7ed68253c3e3e440cb4bdce54bd0109))
* **recent:** redesign recent items and comments pages ([7376813](https://github.com/shawnphoffman/giftwrapt/commit/7376813b316206c1d57a324c6b006fa3052c7ceb))
* **recent:** widen recent items and comments window to 60 days ([dee1fb4](https://github.com/shawnphoffman/giftwrapt/commit/dee1fb4a1d7e2051331f28c850a7e186fc1a0a8e))
* **scraping:** per-entry timeout overrides + tier-aware progress alert ([6dc1b32](https://github.com/shawnphoffman/giftwrapt/commit/6dc1b320f7929da500b934124ae10d8cd7e75c9e))
* **storybook:** wrap Pages stories in a centered page-frame decorator ([2b6fd5f](https://github.com/shawnphoffman/giftwrapt/commit/2b6fd5f4c955a3267fa84559368de65ffdf826a2))
* **test:** add pglite integration harness and fix user-delete cascade ordering ([cc6aca8](https://github.com/shawnphoffman/giftwrapt/commit/cc6aca86a1f42ac0a1c18f0c94bbfd810858989b))


### Bug Fixes

* **admin:** also skip R2 .emptyFolderPlaceholder in storage list ([82ab1ef](https://github.com/shawnphoffman/giftwrapt/commit/82ab1efc1b9d0ec200360af9a81c2c6fd8f34a39))
* **admin:** cap admin storage walk + refuse bulk-delete when truncated ([28984d3](https://github.com/shawnphoffman/giftwrapt/commit/28984d3d609f6c67908fa464c2d12daecf89f31b))
* **admin:** hide S3 folder placeholders and open thumbnails in lightbox ([4d4f9d5](https://github.com/shawnphoffman/giftwrapt/commit/4d4f9d509c746da388fd0f4ce7ce918fb0f82eee))
* **auth:** cap cookieCache.maxAge at 24h instead of 7d ([4191601](https://github.com/shawnphoffman/giftwrapt/commit/419160126b04359e54499d9d751bcdcfc0596438))
* **auth:** drop empty-string fallback for BETTER_AUTH_SECRET ([057dde8](https://github.com/shawnphoffman/giftwrapt/commit/057dde8a8e8edbd8954c393930e4d9fd02f46f6f))
* **auth:** refuse INSECURE_COOKIES on HTTPS deployments ([4d1e692](https://github.com/shawnphoffman/giftwrapt/commit/4d1e692a951b800ae0f1319f51c1e4d13a8aad79))
* **auth:** use generic sign-in error message ([226b45d](https://github.com/shawnphoffman/giftwrapt/commit/226b45d378cb93a2aaa1bf59a450b9c80ae6d644))
* **backup:** require typed confirm + auto pre-wipe snapshot + audit log ([9438dc3](https://github.com/shawnphoffman/giftwrapt/commit/9438dc3360590109aba4cb5ac6a0d0ee5f6ab198))
* **cron:** fail-closed without CRON_SECRET, timing-safe bearer compare ([deb7ca3](https://github.com/shawnphoffman/giftwrapt/commit/deb7ca3a298e5c3854ef4aa954908e1c634aba70))
* **deps:** cap better-auth override to 1.4.x to avoid 1.6 admin-plugin bundle break ([0240607](https://github.com/shawnphoffman/giftwrapt/commit/0240607011f25e3e4063d52b1e41f89410cce040))
* **deps:** cap vite override below 8 to avoid rolldown bundler regression ([4dc13b6](https://github.com/shawnphoffman/giftwrapt/commit/4dc13b6715a19929e3f0e9fdbd9f03a087b236d0))
* **files:** add nosniff and Vary headers to file proxy ([865e742](https://github.com/shawnphoffman/giftwrapt/commit/865e742df9c457d865b234d9cb0bd90ba14fd2b7))
* **filters:** show vendor filter when any vendor is present ([d3f1f12](https://github.com/shawnphoffman/giftwrapt/commit/d3f1f129d25c2081a79600b13d7eda47abf43274))
* **gifts:** remove unused getGiftsForItems server function ([016d600](https://github.com/shawnphoffman/giftwrapt/commit/016d600e9ae5001ec19e8ca901162d23ad1e4b75))
* **health:** drop verbose mode from /api/health ([3e8ced7](https://github.com/shawnphoffman/giftwrapt/commit/3e8ced7ba2bf45080f434b86874f67644611bef0))
* **image-picker:** hide candidates whose img element fails to load ([3573629](https://github.com/shawnphoffman/giftwrapt/commit/35736293ee340f29bd6ce8ac3862249a91c9c20b))
* **items:** client-side resize, upload on add, no-image picker option ([5821b5d](https://github.com/shawnphoffman/giftwrapt/commit/5821b5d33ff10d160c0628173078a547472e404e))
* **items:** extract *Impl into server-only sibling to unbreak client build ([5fbd7a6](https://github.com/shawnphoffman/giftwrapt/commit/5fbd7a64d70db94d2d9b7402ab391f36cd9704df))
* **lists:** refresh listing pages on query-cache invalidation ([415be3d](https://github.com/shawnphoffman/giftwrapt/commit/415be3d2491fa15048cba08f792462d4f4e4df29))
* **lists:** shrink edit-page actions on smallest screens ([4afd0a3](https://github.com/shawnphoffman/giftwrapt/commit/4afd0a3a910f8ae65e65b2cb2bb09f259bc7772a))
* **lists:** structured error for child gift-ideas attempts ([6bd2fa8](https://github.com/shawnphoffman/giftwrapt/commit/6bd2fa8023f825610274ef8154530b5431c9718c))
* **permissions:** unify owner-or-viewer check with canViewListAsAnyone ([8bbbd4a](https://github.com/shawnphoffman/giftwrapt/commit/8bbbd4aefa114e7116dd8cb613c5a7e80eac533b))
* rate-limit auth, scrape, file proxy, comments, claims ([b759976](https://github.com/shawnphoffman/giftwrapt/commit/b7599766f30c3cb7788e8d5c99f64ddc0995eb85))
* **scrape:** block SSRF via private-IP check and manual redirect walk ([f4c9200](https://github.com/shawnphoffman/giftwrapt/commit/f4c920071fbc183893bbd14e66f02f2bcdc86f8d))
* **scrape:** bump default timeouts to 20s/45s ([be8b20a](https://github.com/shawnphoffman/giftwrapt/commit/be8b20ad975dfbaf9030a70578aed161685f5268))
* **scrape:** harden AI extractor against prompt injection ([b2eb5e6](https://github.com/shawnphoffman/giftwrapt/commit/b2eb5e69a2db34bf7dcdfeb6137aa8431bfb3abf))
* **settings:** migrate legacy wish-list-scraper type on read ([aa6bb86](https://github.com/shawnphoffman/giftwrapt/commit/aa6bb865f1044a21918ed912db6c0d39b7af0a75))
* **settings:** redact decrypted scraper secrets from public reads ([8216f5a](https://github.com/shawnphoffman/giftwrapt/commit/8216f5a3c756dc1cae81fe5332e42b359875f59e))
* **skeletons:** drop red bg from loading skeleton ([566c7a4](https://github.com/shawnphoffman/giftwrapt/commit/566c7a4d0e372fd613702ff8e0809c425ba0e9d1))
* **storage:** default GARAGE_ADMIN_URL to compose service name ([9b3d71b](https://github.com/shawnphoffman/giftwrapt/commit/9b3d71bf44ee588932c1cbc7d8a93a13291ea777))
* **uploads:** validate magic bytes and cap sharp pixel input ([c794e5f](https://github.com/shawnphoffman/giftwrapt/commit/c794e5f8a76b20c04c379000f1d19ae2688ab87b))
* **urls:** lowercase unknown-vendor display names ([8fc0508](https://github.com/shawnphoffman/giftwrapt/commit/8fc05082f3763d9ef0d334e36a5ec8b84000e195))

## [0.17.0](https://github.com/shawnphoffman/giftwrapt/compare/v0.16.0...v0.17.0) (2026-04-27)


### Features

* **scraping:** add ScrapFly as a hosted scrape provider ([d3372f3](https://github.com/shawnphoffman/giftwrapt/commit/d3372f343d75f62e7b378625c46ff1a621db399c))
* **scraping:** unify providers under tiered, admin-configurable entries ([5a63337](https://github.com/shawnphoffman/giftwrapt/commit/5a63337c7607924440ee60be0f1c905c8434018f))


### Bug Fixes

* **admin:** widen admin canvas; cap narrow pages at max-w-xl ([30ab798](https://github.com/shawnphoffman/giftwrapt/commit/30ab7982fa6e740f8f9e3c1b0157aef81ed29095))
* **scraping:** better signal/noise in scrape UI and result filtering ([84bbce7](https://github.com/shawnphoffman/giftwrapt/commit/84bbce7f997d6a1c632e998095991516745be88c))
* **scraping:** drop duplicate cancel, clarify partial state, broaden extractors ([7b52030](https://github.com/shawnphoffman/giftwrapt/commit/7b5203011bd13be3d37ca97b5744828799a6321e))

## [0.16.0](https://github.com/shawnphoffman/wish-lists/compare/v0.15.0...v0.16.0) (2026-04-27)


### Features

* **admin:** add /admin/scrapes for inspecting scrape attempts ([eba34c9](https://github.com/shawnphoffman/wish-lists/commit/eba34c9988404a1fa7df881e70a5654296f5b7f0))
* **admin:** each scraper has its own Save button instead of autosave on blur ([8ef0ce8](https://github.com/shawnphoffman/wish-lists/commit/8ef0ce8d2e12e3c66d961d04997b8822d3af21f7))
* **admin:** make scraper form rows responsive via container queries ([edd0228](https://github.com/shawnphoffman/wish-lists/commit/edd0228cba8008206f5a557677474c3d69630f98))
* **admin:** pin the Inspect column to the left edge + widen the detail dialog ([f403d8a](https://github.com/shawnphoffman/wish-lists/commit/f403d8a110878029419d17191a516ad14444bbe6))
* **scraper:** replace single auth header with multiline custom headers ([4ea3506](https://github.com/shawnphoffman/wish-lists/commit/4ea350691b900eb7ec1850958456f507c199790c))
* **scraper:** show user-facing names in the streaming progress UX ([ef35576](https://github.com/shawnphoffman/wish-lists/commit/ef35576fe75c9abfc03cd40e5750d105b4f18651))
* **scraper:** support 0:N custom HTTP scrapers + show timing in seconds ([3250912](https://github.com/shawnphoffman/wish-lists/commit/3250912b51d326fb488d7b5b00bfcfa35107e648))


### Bug Fixes

* **items:** tame Add Item dialog overflow and align Notes with Edit Item ([b36f857](https://github.com/shawnphoffman/wish-lists/commit/b36f8578d194eb5be33ee0e34decc00a15b0cc59))
* **scraper:** allow toggling custom HTTP on before endpoint is typed ([49fa2c0](https://github.com/shawnphoffman/wish-lists/commit/49fa2c024834a5337a8f97484e521c3e3129b79a))

## [0.15.0](https://github.com/shawnphoffman/wish-lists/compare/v0.14.0...v0.15.0) (2026-04-27)


### Features

* **admin:** add AI provider configuration page ([3496598](https://github.com/shawnphoffman/wish-lists/commit/34965980bd1c0698543ac75f086581d82f2292fc))
* **admin:** add AI scraping section to AI page ([1223bda](https://github.com/shawnphoffman/wish-lists/commit/1223bda8cc46769b170c6036fb221ff860f68954))
* **admin:** add scraper providers form ([4a1da3e](https://github.com/shawnphoffman/wish-lists/commit/4a1da3e0083b536e1a11669f983165c8979ee4f8))
* **ai:** adopt vercel ai sdk and support openai/anthropic/compatible ([1b6f5f7](https://github.com/shawnphoffman/wish-lists/commit/1b6f5f77ee641d1f305251c8c551c68ed2cab836))
* **avatar:** color fallback by name hash ([b0e8055](https://github.com/shawnphoffman/wish-lists/commit/b0e8055b7fd60ea38d0e5943669eb7599d649940))
* **items:** add ClaimUsers and rework QuantityRemainingBadge claim states ([692550b](https://github.com/shawnphoffman/wish-lists/commit/692550b5c5a119b4e71ffc67998265fcc59b85df))
* **items:** add depth shadow to priority tab ([4b00fa3](https://github.com/shawnphoffman/wish-lists/commit/4b00fa35decf3b5a6672b2f51337f1677d0d93ba))
* **items:** add image picker to add-item form ([c5f5e92](https://github.com/shawnphoffman/wish-lists/commit/c5f5e922316f3fdf536a13cafc852ecbe3d56b5a))
* **items:** add overflow menu for item groups with move-to-list ([a65d6f5](https://github.com/shawnphoffman/wish-lists/commit/a65d6f5c9faa4ba0a57f77684777fd306eb7e834))
* **items:** add scrape progress alert component ([5aeb6eb](https://github.com/shawnphoffman/wish-lists/commit/5aeb6eb273cbed6c16a9b6dec41042a268f8842d))
* **items:** consolidate claim/lock UI in ItemRow ([5b9b81d](https://github.com/shawnphoffman/wish-lists/commit/5b9b81d04e403a6135b59fce294aadc3f4a40ab8))
* **items:** convert add-item flow to modal over my-lists ([0c6ce2d](https://github.com/shawnphoffman/wish-lists/commit/0c6ce2d931eb540bcbeed15a94e7b8e9a3ac9549))
* **items:** filter gifter view by vendor ([89caec1](https://github.com/shawnphoffman/wish-lists/commit/89caec11cb18db1ea4ef1d25094c801f851c5136))
* **items:** move URL above title and add scrape button to dialogs ([324cc5a](https://github.com/shawnphoffman/wish-lists/commit/324cc5a5421907b8a6eab31c7400347f4369b74f))
* **items:** mute fully-claimed cards, keep Edit claim vivid ([ecbacd1](https://github.com/shawnphoffman/wish-lists/commit/ecbacd15a5c725b43026e35a33b8333952f2a61b))
* **items:** mute locked rows and explain lock reason in a popover ([3556dac](https://github.com/shawnphoffman/wish-lists/commit/3556dac64602719808464266d29057f8307f7e90))
* **items:** re-scrape fills empty fields instead of skipping touched ([2ce393f](https://github.com/shawnphoffman/wish-lists/commit/2ce393ff4362f3f6cd0da2dbb6bdfbada4fd50e1))
* **items:** replace priority select with 4-way toggle group ([f80f687](https://github.com/shawnphoffman/wish-lists/commit/f80f6877f2a1d8713b4f67fed0c96b8a4c61d57f))
* **items:** restructure row layout and consolidate dimming ([97ce036](https://github.com/shawnphoffman/wish-lists/commit/97ce0369d52c19dc001be27500b0d14dc5dd7824))
* **items:** toggle availability, block claims, show date tooltip ([c539ac5](https://github.com/shawnphoffman/wish-lists/commit/c539ac57e17bb7c18bda887a6f2c175708ce1b5b))
* **items:** wire scraping into add-item dialog ([5610cb9](https://github.com/shawnphoffman/wish-lists/commit/5610cb91c79cab842153649dc4b8a6b944e2c528))
* **list-settings:** allow editing gift-ideas recipient ([f3f6349](https://github.com/shawnphoffman/wish-lists/commit/f3f634910c5d285e1473a4fb2c29dba59c717214))
* **lists:** warn when gift ideas recipient is also an editor ([27e6459](https://github.com/shawnphoffman/wish-lists/commit/27e645986db992508a1553b90eb100e13d5ed9ad))
* **permissions:** enforce relationship rules and partner editor flows ([639692b](https://github.com/shawnphoffman/wish-lists/commit/639692b82f84c64e95d13f152db14aded8379c68))
* **recent:** scope feeds to viewer access, add jump-to-item links ([a284cd7](https://github.com/shawnphoffman/wish-lists/commit/a284cd7dc009fb77d8fc22c808157667df3c202f))
* **scraper:** add ai-provider as parallel racer ([091f8f8](https://github.com/shawnphoffman/wish-lists/commit/091f8f874226f040e6667846e92c5e94054c1c5c))
* **scraper:** add browserless-provider ([dc313b8](https://github.com/shawnphoffman/wish-lists/commit/dc313b84ffb09445bfc5f760a9eca25584635d11))
* **scraper:** add clean-title post-pass ([612ff0b](https://github.com/shawnphoffman/wish-lists/commit/612ff0ba9e2cf4915a43862d738ca3609c83eaa1))
* **scraper:** add custom-http-provider ([8566351](https://github.com/shawnphoffman/wish-lists/commit/856635155d322df1ad97928caee74fac0ae11d81))
* **scraper:** add fetch-provider with UA rotation ([b903ed5](https://github.com/shawnphoffman/wish-lists/commit/b903ed534ee9fdb792ef80e27b3bd2cb15419748))
* **scraper:** add flaresolverr-provider ([eb0df9a](https://github.com/shawnphoffman/wish-lists/commit/eb0df9a7dd6049d201d8759d3c5d34d6eb1b5b45))
* **scraper:** add HTML extractor, scoring, and image filter ([abc9fa7](https://github.com/shawnphoffman/wish-lists/commit/abc9fa79962a20aad2b651ed2d55b5c4751cdbc9))
* **scraper:** add provider types and orchestrator skeleton ([01c6163](https://github.com/shawnphoffman/wish-lists/commit/01c616313ad13646cf643135ac5b270342150cd6))
* **scraper:** add streaming SSE route handler ([e544956](https://github.com/shawnphoffman/wish-lists/commit/e544956e60bea89f08f770477cba6fb066ab6e73))
* **scraper:** add useScrapeUrl hook ([01de42b](https://github.com/shawnphoffman/wish-lists/commit/01de42b850f4d6d286162de8d71d2eee4bea3996))
* **scraper:** register all four providers in the orchestrator entry points ([32acbe6](https://github.com/shawnphoffman/wish-lists/commit/32acbe66eb416192af19335c9b97b5669fbcd921))
* **scraper:** wire ai-provider into both orchestrator entry points ([febcca2](https://github.com/shawnphoffman/wish-lists/commit/febcca21f360ae5a9eb2db4822104a13aedcf61a))
* **scraper:** wire scrapeUrl server fn and DB cache ([af8978a](https://github.com/shawnphoffman/wish-lists/commit/af8978a39733cb969759af18026a95f4b7d84c30))
* **settings:** redesign permissions page with unified rows ([8ac8eb5](https://github.com/shawnphoffman/wish-lists/commit/8ac8eb54a67eef3fe36005c4f2f949d25ce8f2c0))
* **storage:** add RustFS as a peer to Garage for self-hosting ([4d1abe6](https://github.com/shawnphoffman/wish-lists/commit/4d1abe678420282cf497981996592debeedd4b8e))
* **storybook:** add light/dark theme playground stories ([09373b0](https://github.com/shawnphoffman/wish-lists/commit/09373b048c806a6ff415603b08be604d8c244098))
* **users:** add optional birth year field ([af09fac](https://github.com/shawnphoffman/wish-lists/commit/af09facfd5c0b16c823f9e1b9f207efa8096d694))


### Bug Fixes

* **a11y:** add aria-label to icon-only buttons ([ab281cc](https://github.com/shawnphoffman/wish-lists/commit/ab281ccc1125c12acbc76a934fa970f08bd0fe66))
* **admin:** stop settings upsert from resetting unrelated fields ([2d3583e](https://github.com/shawnphoffman/wish-lists/commit/2d3583ef0293304960a4feebac173ef617d581b7))
* **items:** animate comments panel close, not just open ([1374fbe](https://github.com/shawnphoffman/wish-lists/commit/1374fbeaee9577efef6186f10de7c712b3f36764))
* **permissions:** allow list editors to update list settings ([4a83952](https://github.com/shawnphoffman/wish-lists/commit/4a83952fa60084cd5357e78e6554275b4f8d9d8b))
* **permissions:** grant guardian edit access to child lists ([b932247](https://github.com/shawnphoffman/wish-lists/commit/b9322472a11f1708465252d69d6d2bb1fa4e6323))
* **seed:** force gift-ideas lists to isPrivate ([4806304](https://github.com/shawnphoffman/wish-lists/commit/4806304edcbdb1c898c9ff9115214f40113d0af5))
* **storybook:** export moveGroupToList from api mock ([17dfa9d](https://github.com/shawnphoffman/wish-lists/commit/17dfa9db2ad8df3a9605aeefa037c6cda3060585))
* **ui:** unify empty state and remove redundant list-row underline ([c611821](https://github.com/shawnphoffman/wish-lists/commit/c611821fd5794759f9d397cd4486284260a0d308))
* **user-badge:** title-case all role labels ([6fac819](https://github.com/shawnphoffman/wish-lists/commit/6fac8195e579e2d6110c5134d420d6af2c1a7660))


### Performance Improvements

* **client:** drop dotenv from client bundle and lazy-load motion/markdown ([334f0e4](https://github.com/shawnphoffman/wish-lists/commit/334f0e4e93271824e09c8b53fad7a380521ca2b7))
* **nav:** cut sidebar navigation latency on Vercel ([a51344f](https://github.com/shawnphoffman/wish-lists/commit/a51344fcde526ee8936e2cd1ba2ca81b8060b0fe))

## [0.14.0](https://github.com/shawnphoffman/wish-lists/compare/v0.13.1...v0.14.0) (2026-04-24)


### Features

* **claims:** merge unclaim into edit dialog, add ConfirmDialog ([90dc427](https://github.com/shawnphoffman/wish-lists/commit/90dc4276737591426aa9843cdeeba2dbeae8e28a))
* **comments:** expand by default, blue styling, relative time ([429bd79](https://github.com/shawnphoffman/wish-lists/commit/429bd798c040f33f518a4f685c7275a59df19ef6))
* **comments:** show comment count on item rows without expanding ([ebe958e](https://github.com/shawnphoffman/wish-lists/commit/ebe958e272611100e7f93c0d837e0da7f5fbad49))
* **items:** consolidate qty/price into comment-row pills ([0b94be3](https://github.com/shawnphoffman/wish-lists/commit/0b94be30015b095f4e52d26290a940ffa2eace2a))
* **items:** money-style total cost input with $ prefix ([cf40d80](https://github.com/shawnphoffman/wish-lists/commit/cf40d80251d4d49824a5e404006422ed5a0eb7af))
* **items:** storybook overhaul, image lightbox, grouped prop rename ([a05e694](https://github.com/shawnphoffman/wish-lists/commit/a05e694c959859363a73b5d10937e252215db151))

## [0.13.1](https://github.com/shawnphoffman/wish-lists/compare/v0.13.0...v0.13.1) (2026-04-23)


### Bug Fixes

* **docker:** bump node heap to 4GB during build ([b9a947a](https://github.com/shawnphoffman/wish-lists/commit/b9a947ac0c5f96fbd50b123d21a415ae748ed96d))

## [0.13.0](https://github.com/shawnphoffman/wish-lists/compare/v0.12.1...v0.13.0) (2026-04-23)


### Features

* **admin:** email settings tab with db-backed resend config ([0840e44](https://github.com/shawnphoffman/wish-lists/commit/0840e4419971c4197ce0c33fa0a8df1ee69684ab))
* **admin:** upload avatars for other users ([1793380](https://github.com/shawnphoffman/wish-lists/commit/1793380032de14b517fc44f1bb6ab56fef9fb0ca))
* **auth:** animated gradient background on sign-in and sign-up ([e519cbd](https://github.com/shawnphoffman/wish-lists/commit/e519cbd92df136d94f7489ea6a545671b48d6a34))
* **comments:** edit-page, motion, Cmd+Enter ([47b78e2](https://github.com/shawnphoffman/wish-lists/commit/47b78e2ed025fa175cbbc76fde3f852cf332cf75))


### Bug Fixes

* **admin:** replace number birth day input with month-aware select ([55b5d3d](https://github.com/shawnphoffman/wish-lists/commit/55b5d3daa3ab7238595a44573d1a27ae91f4d9af))
* **uploads:** hide upload hints when storage is disabled ([a293019](https://github.com/shawnphoffman/wish-lists/commit/a2930193dc3b8522f3b0d3b6aa08199caf5eabb3))

## [0.12.1](https://github.com/shawnphoffman/wish-lists/compare/v0.12.0...v0.12.1) (2026-04-23)


### Bug Fixes

* **compose:** don't gate app on garage healthcheck during cold boot ([2e4a995](https://github.com/shawnphoffman/wish-lists/commit/2e4a99505cbe994ecc03809ea564498c7f5d66c9))
* **docker:** bump base to node:22-slim, strip vendored npm ([05e11ef](https://github.com/shawnphoffman/wish-lists/commit/05e11ef42a27353b6b535059dbd37cbca44f597b))
* **uploads:** invalidate auth cookie cache on avatar update ([1bbd3a4](https://github.com/shawnphoffman/wish-lists/commit/1bbd3a467e2315f5e21bfaeb6cf2b3b94518974b))

## [0.12.0](https://github.com/shawnphoffman/wish-lists/compare/v0.11.0...v0.12.0) (2026-04-23)


### Features

* **items:** file uploads for item images, cleanup orphaned objects on delete ([80662da](https://github.com/shawnphoffman/wish-lists/commit/80662da1ee143adac75aaa21c44be11bdd44f86a))
* **lists:** add ListsCard composable component ([4a0ee8d](https://github.com/shawnphoffman/wish-lists/commit/4a0ee8d80b4a83ad5d1d0997bdd82a72dffd645a))
* **purchases:** polish row UI, chart tooltip, color scheme, icons ([b5480a4](https://github.com/shawnphoffman/wish-lists/commit/b5480a430d18a6c06387b41000aa4d8df99d8660))
* **purchases:** restructure metrics, add Spend by Recipient chart ([7d573f2](https://github.com/shawnphoffman/wish-lists/commit/7d573f21ff1b04f5e640ac9bb9e2e803ee352b63))
* **settings:** wire avatar upload and remove ([1a3a9b8](https://github.com/shawnphoffman/wish-lists/commit/1a3a9b8f6323cf6748600f26aac244661f795855))
* **storage:** add S3-compatible adapter + boot validation ([67835f1](https://github.com/shawnphoffman/wish-lists/commit/67835f12d3e13e07ae35a61d5e101a2d308c5542))
* **storage:** boot Garage in docker compose with one-shot init ([6baffab](https://github.com/shawnphoffman/wish-lists/commit/6baffaba6d124da901c63aa0cdd055ef0f84915d))
* **storage:** fold Garage bootstrap into the app entrypoint ([3a0ae8c](https://github.com/shawnphoffman/wish-lists/commit/3a0ae8c0551f3eab4b4778b2d18e6c0bda00909f))
* **storage:** upload API and /api/files proxy route ([6c56d53](https://github.com/shawnphoffman/wish-lists/commit/6c56d53d36cbf3998ebc1ac51279147ef2140885))


### Bug Fixes

* **loading:** center app-load spinner in viewport ([f4ab3e3](https://github.com/shawnphoffman/wish-lists/commit/f4ab3e383d57222e92047a9451ce3ea606910278))
* **seed:** load .env.local when running db:seed via tsx ([0eb1e83](https://github.com/shawnphoffman/wish-lists/commit/0eb1e83b1e252825815248763c483c8bd97981d3))
* **storage:** gracefully degrade when STORAGE_* env vars are missing ([5df0c0d](https://github.com/shawnphoffman/wish-lists/commit/5df0c0d0cda4268bde96379428ca45eaf5a71d14))
* **storage:** scope disabled banner to admin page only ([890e508](https://github.com/shawnphoffman/wish-lists/commit/890e508869d2f82f1b3200ea69c1b12a874f4d40))
* **storage:** scope disabled banner to authenticated app shell ([fd613da](https://github.com/shawnphoffman/wish-lists/commit/fd613da6c9e188a05715b03d1772dead83fbab37))
* **storybook:** alias @/api/storage-status to mocks ([0c8a1d2](https://github.com/shawnphoffman/wish-lists/commit/0c8a1d24d2d8975973f36aacc92a638c2e9cdc75))
* **storybook:** alias @/api/uploads to mocks ([e7b4670](https://github.com/shawnphoffman/wish-lists/commit/e7b4670fad4ba1e1660da900a4f3aeadfe494757))
* **storybook:** wrap stories in TooltipProvider ([e979afa](https://github.com/shawnphoffman/wish-lists/commit/e979afae8c3c6a8130eb996c160d1632dc7a9047))

## [0.11.0](https://github.com/shawnphoffman/wish-lists/compare/v0.10.0...v0.11.0) (2026-04-21)


### Features

* **purchases:** consolidate My Purchases and Summary into one page ([f234770](https://github.com/shawnphoffman/wish-lists/commit/f2347707ecac8154ffe4847fc72b0d4aff8e393f))

## [0.10.0](https://github.com/shawnphoffman/wish-lists/compare/v0.9.1...v0.10.0) (2026-04-21)


### Features

* **admin:** add data export and import for backup/restore ([678207e](https://github.com/shawnphoffman/wish-lists/commit/678207e6f37de13f2cb57dda4988c4da5a30f7c7))
* **devtools:** gate TanStack devtools on env + worktree ([da46d5d](https://github.com/shawnphoffman/wish-lists/commit/da46d5d37e336949c32e9a5a37ac8fcd20dc90d0))
* **list-addons:** restyle as cards, drop gifter-facing mark-as-given ([b076380](https://github.com/shawnphoffman/wish-lists/commit/b076380f6263f7b0d7399cb6a57622a482a7ac8b))
* **list-view:** restyle items to match edit page, add filter/sort ([a8212d7](https://github.com/shawnphoffman/wish-lists/commit/a8212d709e12ff8d5e9c4f5c676a174ca790b457))
* **logging:** pino-based structured logging with runtime LOG_LEVEL ([8220c8f](https://github.com/shawnphoffman/wish-lists/commit/8220c8ffaa8b9ce3532562ef062d924b972c4244))
* **nav:** split Purchases sidebar section with Received ([39b8431](https://github.com/shawnphoffman/wish-lists/commit/39b8431e3b20ee8333a0ff3da20f2f996fe4685d))
* **settings:** remove connections page ([27a8b1c](https://github.com/shawnphoffman/wish-lists/commit/27a8b1c608273d2be33c4e44037a86096922f90a))
* **sidebar:** enable icon-only collapsed mode ([b3c5045](https://github.com/shawnphoffman/wish-lists/commit/b3c504531a3ec0e93cdee04ee50eb9e75ef19a32))


### Bug Fixes

* **docker:** follow PORT env in healthcheck, hit 127.0.0.1 not localhost ([807c4ba](https://github.com/shawnphoffman/wish-lists/commit/807c4bafda26bf4ad411c0dd5be01143c1286306))
* **permissions:** center checkboxes under their column icons ([1eacf5b](https://github.com/shawnphoffman/wish-lists/commit/1eacf5b5a095bea6e77bda1bc70bc9765fff0ed1))
* stop leaking server env access into the client bundle ([ee079dc](https://github.com/shawnphoffman/wish-lists/commit/ee079dc11d4b400c7f76978d85e456f324c70bc2))

## [0.9.1](https://github.com/shawnphoffman/wish-lists/compare/v0.9.0...v0.9.1) (2026-04-21)


### Bug Fixes

* **selfhost:** boot on plain-HTTP non-localhost origins ([bdb9e9a](https://github.com/shawnphoffman/wish-lists/commit/bdb9e9a18ceb87ef7bbda2d8962434d9bfb36e53))

## [0.9.0](https://github.com/shawnphoffman/wish-lists/compare/v0.8.1...v0.9.0) (2026-04-21)


### Features

* **auth:** support multi-origin self-host configs ([357a85e](https://github.com/shawnphoffman/wish-lists/commit/357a85eba50586137a9b0f53660bf1833ae20deb))

## [0.8.1](https://github.com/shawnphoffman/wish-lists/compare/v0.8.0...v0.8.1) (2026-04-21)


### Bug Fixes

* **security:** drop upgrade-insecure-requests from CSP ([a00175d](https://github.com/shawnphoffman/wish-lists/commit/a00175d2850252bca76791c7d0afded45f3ea29e))

## [0.8.0](https://github.com/shawnphoffman/wish-lists/compare/v0.7.2...v0.8.0) (2026-04-21)


### Features

* **security:** add CSP and HSTS response headers ([2186396](https://github.com/shawnphoffman/wish-lists/commit/218639662be18d8f017a9861e7fe68380123d7aa))


### Bug Fixes

* **auth:** use window.location.origin as client baseURL fallback ([e938f9f](https://github.com/shawnphoffman/wish-lists/commit/e938f9f1d5ddab5936230a093167c91e44b939bb))

## [0.7.2](https://github.com/shawnphoffman/wish-lists/compare/v0.7.1...v0.7.2) (2026-04-21)


### Bug Fixes

* **ssr:** let start manifest auto-inject stylesheet link ([9bc6134](https://github.com/shawnphoffman/wish-lists/commit/9bc6134df6888968829a3fc71273d8dd32c8ede6))


### Performance Improvements

* **images:** convert logo and email icons to webp ([058483d](https://github.com/shawnphoffman/wish-lists/commit/058483da7c779a95820a996af499495294d722f8))

## [0.7.1](https://github.com/shawnphoffman/wish-lists/compare/v0.7.0...v0.7.1) (2026-04-21)


### Bug Fixes

* **auth:** match sign-up layout to sign-in ([a35864c](https://github.com/shawnphoffman/wish-lists/commit/a35864c0e8318049dff8d14a60394b3c91b43138))

## [0.7.0](https://github.com/shawnphoffman/wish-lists/compare/v0.6.1...v0.7.0) (2026-04-20)


### Features

* **auth:** redirect sign-in to sign-up when no admin exists ([5297218](https://github.com/shawnphoffman/wish-lists/commit/5297218f54f2c3d2fe159567317071d68f11605a))
* **lists:** style empty users state and link admins to invite page ([318e8da](https://github.com/shawnphoffman/wish-lists/commit/318e8da36ef27256d8c810894a825b98569a344c))


### Bug Fixes

* **auth:** clear cookies when session points at a deleted user ([afa1ead](https://github.com/shawnphoffman/wish-lists/commit/afa1ead2924ae7e24f0f40cb514d5888c218f0a1))
* **email:** make Resend optional so the server boots without RESEND_API_KEY ([00ed6c0](https://github.com/shawnphoffman/wish-lists/commit/00ed6c0c887ed2431122da2278817f09ea255a2b))

## [0.6.1](https://github.com/shawnphoffman/wish-lists/compare/v0.6.0...v0.6.1) (2026-04-20)


### Bug Fixes

* **docker:** skip husky prepare in prod-deps stage ([a658d2e](https://github.com/shawnphoffman/wish-lists/commit/a658d2e8c187d898906b0fa0752da5ba69b374e2))

## [0.6.0](https://github.com/shawnphoffman/wish-lists/compare/v0.5.0...v0.6.0) (2026-04-20)


### Features

* **admin:** consolidate general settings, move test email to debug ([516869b](https://github.com/shawnphoffman/wish-lists/commit/516869b871b3e16bf29bd1b9a8e03e4661e2ffe8))
* **admin:** expand theme test page with overlays, fields, tables ([f64edf2](https://github.com/shawnphoffman/wish-lists/commit/f64edf228d189d334a108e17063b78b796fd3d76))
* **admin:** restructure settings into General + Scheduling, add comment toggles ([2008cf3](https://github.com/shawnphoffman/wish-lists/commit/2008cf3d63c524f2e026b4cb1f9642b8badb4f98))
* **admin:** show row id label in list/item action menus ([78479f5](https://github.com/shawnphoffman/wish-lists/commit/78479f5dbce805a79fe791d4301400d63b54c6cc))
* **auth:** gate (core) routes behind sign-in ([4a5cdee](https://github.com/shawnphoffman/wish-lists/commit/4a5cdeec84c31b3250245a9f7b2da6a4a2ddddae))
* **common:** MarkdownTextarea with connected toolbar ([dd57988](https://github.com/shawnphoffman/wish-lists/commit/dd57988ba5da8ab58182b64ef91ccc5c7aab329e))
* **docker:** polish self-hosted deployment ([#11](https://github.com/shawnphoffman/wish-lists/issues/11)) ([1ecf879](https://github.com/shawnphoffman/wish-lists/commit/1ecf8796153c425e08a26728429cd6e6c7266ec4))
* **emails:** credit partners and co-gifters in post-birthday summary ([e74eb33](https://github.com/shawnphoffman/wish-lists/commit/e74eb33d25548448bf960929aa3c74e13837228a))
* **gifts:** claim flow - create + read ([#2](https://github.com/shawnphoffman/wish-lists/issues/2)) ([00eb082](https://github.com/shawnphoffman/wish-lists/commit/00eb082f87b415b918ecc4ed915f3167c779e7d1))
* **gifts:** unclaim + edit-claim flow; drop unused isArchived ([#3](https://github.com/shawnphoffman/wish-lists/issues/3)) ([818f338](https://github.com/shawnphoffman/wish-lists/commit/818f338faf187512d5f43c06eb9bc91523e4a240))
* **groups:** add contextual help to group badges ([459376c](https://github.com/shawnphoffman/wish-lists/commit/459376ca3c5d1f11be3aea66d853801123f41d31))
* **groups:** add sortOrder + bulk priority/delete + mixed reorder ([f80a3d9](https://github.com/shawnphoffman/wish-lists/commit/f80a3d9c344f2fd114dc4f01fd8c48ecc39aaa6c))
* **groups:** larger hoverable help icon next to group badge ([336907a](https://github.com/shawnphoffman/wish-lists/commit/336907aed6e470c257eb4f2e41e0185d7d5b3c1d))
* **groups:** lock later items in an ordered group ([d3acfd2](https://github.com/shawnphoffman/wish-lists/commit/d3acfd2a3bf98bde0bd7b2ae888a804ca2b39664))
* **groups:** lock sibling items in pick-one group after a claim ([26580eb](https://github.com/shawnphoffman/wish-lists/commit/26580ebe931d05a03b03b0d02e91692852451df4))
* **groups:** optional name and priority on item groups ([18e6e7d](https://github.com/shawnphoffman/wish-lists/commit/18e6e7da68d85ac53713c31bf80ff0c6fbccd4c7))
* **groups:** reorder items inside an ordered group from the editor ([b68c980](https://github.com/shawnphoffman/wish-lists/commit/b68c980b4e0b6453e98ecfd0114d9b85703158f9))
* **groups:** show connector pill between items in pick-one and ordered groups ([83dbdc4](https://github.com/shawnphoffman/wish-lists/commit/83dbdc482841d27fbcb282634cc2ee5a7d3fe89c))
* **item-import:** reorganize form, add grouped list picker ([1b391a0](https://github.com/shawnphoffman/wish-lists/commit/1b391a0906fc247194a7e0beb22d8d7aaf4b0cf0))
* **items:** add sortOrder column for manual list-level ordering ([103e1e6](https://github.com/shawnphoffman/wish-lists/commit/103e1e6fc3eca7f09550044ba79d794ff211f3cf))
* **items:** add sortOrder column for manual list-level ordering ([209e5bb](https://github.com/shawnphoffman/wish-lists/commit/209e5bb85c5280cdef017071aa967eb288bae9e9))
* **items:** bulk move/archive/delete/priority/reorder server actions ([7e347df](https://github.com/shawnphoffman/wish-lists/commit/7e347df371f2ba4d9105d4a53bda4d97f3045298))
* **list-addons:** off-list gifts CRUD with archive ([#4](https://github.com/shawnphoffman/wish-lists/issues/4)) ([7e38ed9](https://github.com/shawnphoffman/wish-lists/commit/7e38ed9512bbb7a2271a8c1d002484b822a261fd))
* **list-addons:** support markdown in off-list gift notes ([8af9d87](https://github.com/shawnphoffman/wish-lists/commit/8af9d87e14929b2d2e8cf1873ea2466457859502))
* **list-editors:** grant/revoke + V1 list_type migration ([#5](https://github.com/shawnphoffman/wish-lists/issues/5)) ([8fa6528](https://github.com/shawnphoffman/wish-lists/commit/8fa6528f7abe30853975fbe5b3f39f1485419ef3))
* **lists/edit:** redesign groups layout with inline sub-items ([de5c7fd](https://github.com/shawnphoffman/wish-lists/commit/de5c7fde7fa88228f4dfb10a25a44c1928beabfc))
* **lists:** add Organize page with bulk actions and comment-purge on move ([b5a9763](https://github.com/shawnphoffman/wish-lists/commit/b5a9763acda64e74349dddef76907288a65fc59e))
* **lists:** allow private lists as primary, clarify copy on My Lists ([2179a06](https://github.com/shawnphoffman/wish-lists/commit/2179a0665be6ff400033c88856e9475c08753856))
* **lists:** auto-open create dialog on /me#new hash ([bda6888](https://github.com/shawnphoffman/wish-lists/commit/bda688863098d03cd2e9e650358c497957fb9a83))
* **lists:** drag-and-drop reorder into priority buckets ([c4b608e](https://github.com/shawnphoffman/wish-lists/commit/c4b608e273f123031ab30d001ab85965ff704a88))
* **lists:** inline editor picker in settings sheet ([4fb2eda](https://github.com/shawnphoffman/wish-lists/commit/4fb2eda266976e4852dec2bc417c69a397944d53))
* **lists:** live unclaimed/total badge on home page ([65c0923](https://github.com/shawnphoffman/wish-lists/commit/65c0923ff5e8f7b78b91564bb233cd9436ebb88e))
* **lists:** move list settings + editors into right-side sheet ([c56fd23](https://github.com/shawnphoffman/wish-lists/commit/c56fd2303f8225356b3d21c0c42f2e90c8b5b226))
* **lists:** peeking priority tab on groups + standalone items ([3d127bb](https://github.com/shawnphoffman/wish-lists/commit/3d127bbc4d90930c444a5458ee06907c9ce63cb2))
* **lists:** show partner name on per-user list card ([a1e7a8c](https://github.com/shawnphoffman/wish-lists/commit/a1e7a8c22a0a17076f8d24441afb5280fe355b9c))
* **lists:** type icons in selects, show description, border empty states ([91af086](https://github.com/shawnphoffman/wish-lists/commit/91af086d91b63e58f5bb8223f951411badccef6d))
* **organize:** polish Bulk Actions and Reorder visuals ([97b020b](https://github.com/shawnphoffman/wish-lists/commit/97b020bdc6d68e2645293c46c4e736ad93a045e8))
* **organize:** redesign Reorder panel and add group bulk actions ([409a181](https://github.com/shawnphoffman/wish-lists/commit/409a1811438be78e59b6d372df47a29ae4ef1cd1))
* **organize:** show group type badge after the title ([ecfe3fd](https://github.com/shawnphoffman/wish-lists/commit/ecfe3fd416a317170a4d6627fd84fea5ef656261))
* Phase 1 + 1.5 - tooling, schema, local dev, admin recovery ([#1](https://github.com/shawnphoffman/wish-lists/issues/1)) ([9996c7b](https://github.com/shawnphoffman/wish-lists/commit/9996c7ba2e89b3258402a979176eebb490f8df2d))
* Phase 4 - comments, URL scraping, recent feeds ([#8](https://github.com/shawnphoffman/wish-lists/issues/8)) ([4abe54b](https://github.com/shawnphoffman/wish-lists/commit/4abe54bd55b1cff369cc426853727f701c657646))
* Phase 5 - child accounts, connections page, SSE real-time ([#9](https://github.com/shawnphoffman/wish-lists/issues/9)) ([87a1cfe](https://github.com/shawnphoffman/wish-lists/commit/87a1cfe6582d4c11fec3d844be17183d76aaa5e9))
* Phase 6 - birthday cron, received gifts, item import, polish ([#10](https://github.com/shawnphoffman/wish-lists/issues/10)) ([95456ae](https://github.com/shawnphoffman/wish-lists/commit/95456ae22a10d297d22e15c77b19498312e09486))
* **profile:** transactional partner sync and unlink confirmation ([6bc8463](https://github.com/shawnphoffman/wish-lists/commit/6bc8463ebdcf4fc05856d8f5e4fd141ce175cdbe))
* **purchases:** convert summary breakdown to data table with columns ([a4fe470](https://github.com/shawnphoffman/wish-lists/commit/a4fe4702ca624f54456e5bbc1a49d67eadef11ac))
* **purchases:** expand summary with metrics, timeframe, per-person chips ([2490ec0](https://github.com/shawnphoffman/wish-lists/commit/2490ec055a5e736dfe3d21d4bc21d3ac73c931c6))
* **purchases:** include co-gifter claims at $0 in summary ([dc9a231](https://github.com/shawnphoffman/wish-lists/commit/dc9a2316c42722a1bff8de08169e05b34f315ced))
* **purchases:** inline edit links on summary item rows ([3f04a84](https://github.com/shawnphoffman/wish-lists/commit/3f04a8428362c9f38a6c01369685fd2cd1f5c59f))
* **purchases:** timeframe filter, group-by-person, edit dialog ([45eb2d0](https://github.com/shawnphoffman/wish-lists/commit/45eb2d0ee82ebc4f53b2582181d9f9971fad71e6))
* **received:** credit partners and co-gifters on received gifts ([24a9516](https://github.com/shawnphoffman/wish-lists/commit/24a951681b368eac490d791f2278ce80ebdc5511))
* **sidebar:** keep active nav icon colored on downstream pages ([4996803](https://github.com/shawnphoffman/wish-lists/commit/4996803db08ab7aa7dca36ddc45fa9ddac247fc1))
* **sidebar:** smarter active matching for edit and admin pages ([72144a9](https://github.com/shawnphoffman/wish-lists/commit/72144a93911f60dff5d8c8ef182a3845409a97d6))
* **storybook:** add list item stories for recipient and buyer views ([d731be8](https://github.com/shawnphoffman/wish-lists/commit/d731be83a044022ee73b52a3093f5e48b017b0c9))
* **theme:** add list reference + follow-up card/avatar cleanups ([1ae1559](https://github.com/shawnphoffman/wish-lists/commit/1ae1559fde4897ff02d00bd4894928d5c4bf2a42))
* **theme:** expand Cards section with composition variants ([e74233e](https://github.com/shawnphoffman/wish-lists/commit/e74233e17303639e6a69c234eb3d04c81bcc38b2))
* **theme:** extract ThemeReference component, add Storybook stories ([9e428e7](https://github.com/shawnphoffman/wish-lists/commit/9e428e79a837b7afc162494a83dc9625c7acf2ec))
* **theme:** reset shadcn theme to preset b2oWHw1Hc ([34df63c](https://github.com/shawnphoffman/wish-lists/commit/34df63c7b17a7fd80c56db9cbef71006ffb847e5))
* **ui:** bump card shadow to shadow-sm + document upgrade workflow ([16b00c9](https://github.com/shawnphoffman/wish-lists/commit/16b00c9004774b093032f2c8bf3af9197dad8712))
* **ui:** tri-state Checkbox + match qty side of price badge ([46b2f29](https://github.com/shawnphoffman/wish-lists/commit/46b2f29f37b6b8e2c39f8e1e54e0593e7231a565))


### Bug Fixes

* **auth:** redirect stale cookie-cached sessions to sign-in ([fd632f3](https://github.com/shawnphoffman/wish-lists/commit/fd632f3d05efbc3d4a847f9900ffba7683e7606f))
* **db:** disambiguate users&lt;-&gt;lists relations ([b79f79c](https://github.com/shawnphoffman/wish-lists/commit/b79f79cd6534d7b0e81012929d23ba49fdd39918))
* **deploy:** heal prod Vercel rollout after V2 schema rewrite ([425ec19](https://github.com/shawnphoffman/wish-lists/commit/425ec19e41035e3d2c8b20f1b22b09a511e441e3))
* **docker:** use corepack for pnpm, resolves EACCES on container start ([e9892b6](https://github.com/shawnphoffman/wish-lists/commit/e9892b69e6c2e1dd077f87959ba5c2b8aa37b6a5))
* **items:** sub-items never show their own priority ring ([b4765d0](https://github.com/shawnphoffman/wish-lists/commit/b4765d047d1dd6c388096261e6cb9ae252268a23))
* **lint:** resolve typecheck errors and scope lint to source files ([21c0bfc](https://github.com/shawnphoffman/wish-lists/commit/21c0bfc2b19ebe26285ed12df51485733628a7e1))
* **lists:** restore border-b between grouped sub-items ([ef6c0a5](https://github.com/shawnphoffman/wish-lists/commit/ef6c0a595f54dda5fbcdafff526f80b4003a4a11))
* **lists:** ring overlay element so priority rings stay visible ([acac3f5](https://github.com/shawnphoffman/wish-lists/commit/acac3f5572f6e42c43f3688bf7e023b67b3c7228))
* **organize:** clip reorder bucket header to rounded corners ([b460a34](https://github.com/shawnphoffman/wish-lists/commit/b460a347b09c74c3ba27812bb9c8949933edbc78))
* **organize:** match reorder rows to home-card styling in light mode ([e225b4e](https://github.com/shawnphoffman/wish-lists/commit/e225b4e125dac67d50bd93c786f8c92fb81de6d5))
* **purchases:** exclude self as recipient from purchase summary ([17952f6](https://github.com/shawnphoffman/wish-lists/commit/17952f62e0567b6febc87a2a539efc3d89659e16))
* **router:** reload once on dynamic-import failure ([ebdf685](https://github.com/shawnphoffman/wish-lists/commit/ebdf685a301ff57d7af2f6eca7fa03e1e5f448e4))
* **scraper:** disable URL scraping to unblock /item/import ([48d5b9a](https://github.com/shawnphoffman/wish-lists/commit/48d5b9a9e886e4192dc39d36a4f90e2ce2851c90))
* **sidebar:** highlight My Lists for /lists/:id/organize ([eb0b3a5](https://github.com/shawnphoffman/wish-lists/commit/eb0b3a593eee56a88e2214c4ad7736fdb6999054))
* **theme:** wrap app in TooltipProvider and neutralize --accent ([52a4ece](https://github.com/shawnphoffman/wish-lists/commit/52a4ecefaf688583cbc5dbbb7ccd276f8bff9c89))
* **tooltip:** use theme-aware popover colors ([3142f1a](https://github.com/shawnphoffman/wish-lists/commit/3142f1a53fac0403ab6b524275415df9a63d0ee3))
* **ui:** default Input/Textarea autoComplete to off ([fb029df](https://github.com/shawnphoffman/wish-lists/commit/fb029dfd8e755f2cb9b45e2bcbaae4f50a9eca86))
* **ui:** sidebar theme toggle padding + organize row card styling ([7d34544](https://github.com/shawnphoffman/wish-lists/commit/7d345447cb868a6690ec8ed5d56eb399517818aa))
* **ui:** stop clamping dropdown menu width to trigger width ([f81da9e](https://github.com/shawnphoffman/wish-lists/commit/f81da9e5a75f90932103d7dbf2ab35da4e45e796))

## [0.5.0](https://github.com/shawnphoffman/wish-lists/compare/group-wish-lists-open-v0.4.0...group-wish-lists-open-v0.5.0) (2026-04-20)


### Features

* **admin:** consolidate general settings, move test email to debug ([516869b](https://github.com/shawnphoffman/wish-lists/commit/516869b871b3e16bf29bd1b9a8e03e4661e2ffe8))
* **admin:** restructure settings into General + Scheduling, add comment toggles ([2008cf3](https://github.com/shawnphoffman/wish-lists/commit/2008cf3d63c524f2e026b4cb1f9642b8badb4f98))
* **admin:** show row id label in list/item action menus ([78479f5](https://github.com/shawnphoffman/wish-lists/commit/78479f5dbce805a79fe791d4301400d63b54c6cc))
* **auth:** gate (core) routes behind sign-in ([4a5cdee](https://github.com/shawnphoffman/wish-lists/commit/4a5cdeec84c31b3250245a9f7b2da6a4a2ddddae))
* **common:** MarkdownTextarea with connected toolbar ([dd57988](https://github.com/shawnphoffman/wish-lists/commit/dd57988ba5da8ab58182b64ef91ccc5c7aab329e))
* **docker:** polish self-hosted deployment ([#11](https://github.com/shawnphoffman/wish-lists/issues/11)) ([1ecf879](https://github.com/shawnphoffman/wish-lists/commit/1ecf8796153c425e08a26728429cd6e6c7266ec4))
* **emails:** credit partners and co-gifters in post-birthday summary ([e74eb33](https://github.com/shawnphoffman/wish-lists/commit/e74eb33d25548448bf960929aa3c74e13837228a))
* **gifts:** claim flow - create + read ([#2](https://github.com/shawnphoffman/wish-lists/issues/2)) ([00eb082](https://github.com/shawnphoffman/wish-lists/commit/00eb082f87b415b918ecc4ed915f3167c779e7d1))
* **gifts:** unclaim + edit-claim flow; drop unused isArchived ([#3](https://github.com/shawnphoffman/wish-lists/issues/3)) ([818f338](https://github.com/shawnphoffman/wish-lists/commit/818f338faf187512d5f43c06eb9bc91523e4a240))
* **groups:** add contextual help to group badges ([459376c](https://github.com/shawnphoffman/wish-lists/commit/459376ca3c5d1f11be3aea66d853801123f41d31))
* **groups:** add sortOrder + bulk priority/delete + mixed reorder ([f80a3d9](https://github.com/shawnphoffman/wish-lists/commit/f80a3d9c344f2fd114dc4f01fd8c48ecc39aaa6c))
* **groups:** larger hoverable help icon next to group badge ([336907a](https://github.com/shawnphoffman/wish-lists/commit/336907aed6e470c257eb4f2e41e0185d7d5b3c1d))
* **groups:** lock later items in an ordered group ([d3acfd2](https://github.com/shawnphoffman/wish-lists/commit/d3acfd2a3bf98bde0bd7b2ae888a804ca2b39664))
* **groups:** lock sibling items in pick-one group after a claim ([26580eb](https://github.com/shawnphoffman/wish-lists/commit/26580ebe931d05a03b03b0d02e91692852451df4))
* **groups:** optional name and priority on item groups ([18e6e7d](https://github.com/shawnphoffman/wish-lists/commit/18e6e7da68d85ac53713c31bf80ff0c6fbccd4c7))
* **groups:** reorder items inside an ordered group from the editor ([b68c980](https://github.com/shawnphoffman/wish-lists/commit/b68c980b4e0b6453e98ecfd0114d9b85703158f9))
* **groups:** show connector pill between items in pick-one and ordered groups ([83dbdc4](https://github.com/shawnphoffman/wish-lists/commit/83dbdc482841d27fbcb282634cc2ee5a7d3fe89c))
* **item-import:** reorganize form, add grouped list picker ([1b391a0](https://github.com/shawnphoffman/wish-lists/commit/1b391a0906fc247194a7e0beb22d8d7aaf4b0cf0))
* **items:** add sortOrder column for manual list-level ordering ([103e1e6](https://github.com/shawnphoffman/wish-lists/commit/103e1e6fc3eca7f09550044ba79d794ff211f3cf))
* **items:** add sortOrder column for manual list-level ordering ([209e5bb](https://github.com/shawnphoffman/wish-lists/commit/209e5bb85c5280cdef017071aa967eb288bae9e9))
* **items:** bulk move/archive/delete/priority/reorder server actions ([7e347df](https://github.com/shawnphoffman/wish-lists/commit/7e347df371f2ba4d9105d4a53bda4d97f3045298))
* **list-addons:** off-list gifts CRUD with archive ([#4](https://github.com/shawnphoffman/wish-lists/issues/4)) ([7e38ed9](https://github.com/shawnphoffman/wish-lists/commit/7e38ed9512bbb7a2271a8c1d002484b822a261fd))
* **list-editors:** grant/revoke + V1 list_type migration ([#5](https://github.com/shawnphoffman/wish-lists/issues/5)) ([8fa6528](https://github.com/shawnphoffman/wish-lists/commit/8fa6528f7abe30853975fbe5b3f39f1485419ef3))
* **lists/edit:** redesign groups layout with inline sub-items ([de5c7fd](https://github.com/shawnphoffman/wish-lists/commit/de5c7fde7fa88228f4dfb10a25a44c1928beabfc))
* **lists:** add Organize page with bulk actions and comment-purge on move ([b5a9763](https://github.com/shawnphoffman/wish-lists/commit/b5a9763acda64e74349dddef76907288a65fc59e))
* **lists:** allow private lists as primary, clarify copy on My Lists ([2179a06](https://github.com/shawnphoffman/wish-lists/commit/2179a0665be6ff400033c88856e9475c08753856))
* **lists:** auto-open create dialog on /me#new hash ([bda6888](https://github.com/shawnphoffman/wish-lists/commit/bda688863098d03cd2e9e650358c497957fb9a83))
* **lists:** drag-and-drop reorder into priority buckets ([c4b608e](https://github.com/shawnphoffman/wish-lists/commit/c4b608e273f123031ab30d001ab85965ff704a88))
* **lists:** inline editor picker in settings sheet ([4fb2eda](https://github.com/shawnphoffman/wish-lists/commit/4fb2eda266976e4852dec2bc417c69a397944d53))
* **lists:** live unclaimed/total badge on home page ([65c0923](https://github.com/shawnphoffman/wish-lists/commit/65c0923ff5e8f7b78b91564bb233cd9436ebb88e))
* **lists:** move list settings + editors into right-side sheet ([c56fd23](https://github.com/shawnphoffman/wish-lists/commit/c56fd2303f8225356b3d21c0c42f2e90c8b5b226))
* **lists:** show partner name on per-user list card ([a1e7a8c](https://github.com/shawnphoffman/wish-lists/commit/a1e7a8c22a0a17076f8d24441afb5280fe355b9c))
* **lists:** type icons in selects, show description, border empty states ([91af086](https://github.com/shawnphoffman/wish-lists/commit/91af086d91b63e58f5bb8223f951411badccef6d))
* **organize:** polish Bulk Actions and Reorder visuals ([97b020b](https://github.com/shawnphoffman/wish-lists/commit/97b020bdc6d68e2645293c46c4e736ad93a045e8))
* **organize:** redesign Reorder panel and add group bulk actions ([409a181](https://github.com/shawnphoffman/wish-lists/commit/409a1811438be78e59b6d372df47a29ae4ef1cd1))
* **organize:** show group type badge after the title ([ecfe3fd](https://github.com/shawnphoffman/wish-lists/commit/ecfe3fd416a317170a4d6627fd84fea5ef656261))
* Phase 1 + 1.5 - tooling, schema, local dev, admin recovery ([#1](https://github.com/shawnphoffman/wish-lists/issues/1)) ([9996c7b](https://github.com/shawnphoffman/wish-lists/commit/9996c7ba2e89b3258402a979176eebb490f8df2d))
* Phase 4 - comments, URL scraping, recent feeds ([#8](https://github.com/shawnphoffman/wish-lists/issues/8)) ([4abe54b](https://github.com/shawnphoffman/wish-lists/commit/4abe54bd55b1cff369cc426853727f701c657646))
* Phase 5 - child accounts, connections page, SSE real-time ([#9](https://github.com/shawnphoffman/wish-lists/issues/9)) ([87a1cfe](https://github.com/shawnphoffman/wish-lists/commit/87a1cfe6582d4c11fec3d844be17183d76aaa5e9))
* Phase 6 - birthday cron, received gifts, item import, polish ([#10](https://github.com/shawnphoffman/wish-lists/issues/10)) ([95456ae](https://github.com/shawnphoffman/wish-lists/commit/95456ae22a10d297d22e15c77b19498312e09486))
* **profile:** transactional partner sync and unlink confirmation ([6bc8463](https://github.com/shawnphoffman/wish-lists/commit/6bc8463ebdcf4fc05856d8f5e4fd141ce175cdbe))
* **purchases:** convert summary breakdown to data table with columns ([a4fe470](https://github.com/shawnphoffman/wish-lists/commit/a4fe4702ca624f54456e5bbc1a49d67eadef11ac))
* **purchases:** expand summary with metrics, timeframe, per-person chips ([2490ec0](https://github.com/shawnphoffman/wish-lists/commit/2490ec055a5e736dfe3d21d4bc21d3ac73c931c6))
* **purchases:** include co-gifter claims at $0 in summary ([dc9a231](https://github.com/shawnphoffman/wish-lists/commit/dc9a2316c42722a1bff8de08169e05b34f315ced))
* **purchases:** inline edit links on summary item rows ([3f04a84](https://github.com/shawnphoffman/wish-lists/commit/3f04a8428362c9f38a6c01369685fd2cd1f5c59f))
* **purchases:** timeframe filter, group-by-person, edit dialog ([45eb2d0](https://github.com/shawnphoffman/wish-lists/commit/45eb2d0ee82ebc4f53b2582181d9f9971fad71e6))
* **received:** credit partners and co-gifters on received gifts ([24a9516](https://github.com/shawnphoffman/wish-lists/commit/24a951681b368eac490d791f2278ce80ebdc5511))
* **sidebar:** keep active nav icon colored on downstream pages ([4996803](https://github.com/shawnphoffman/wish-lists/commit/4996803db08ab7aa7dca36ddc45fa9ddac247fc1))
* **sidebar:** smarter active matching for edit and admin pages ([72144a9](https://github.com/shawnphoffman/wish-lists/commit/72144a93911f60dff5d8c8ef182a3845409a97d6))
* **storybook:** add list item stories for recipient and buyer views ([d731be8](https://github.com/shawnphoffman/wish-lists/commit/d731be83a044022ee73b52a3093f5e48b017b0c9))
* **ui:** tri-state Checkbox + match qty side of price badge ([46b2f29](https://github.com/shawnphoffman/wish-lists/commit/46b2f29f37b6b8e2c39f8e1e54e0593e7231a565))


### Bug Fixes

* **auth:** redirect stale cookie-cached sessions to sign-in ([fd632f3](https://github.com/shawnphoffman/wish-lists/commit/fd632f3d05efbc3d4a847f9900ffba7683e7606f))
* **db:** disambiguate users&lt;-&gt;lists relations ([b79f79c](https://github.com/shawnphoffman/wish-lists/commit/b79f79cd6534d7b0e81012929d23ba49fdd39918))
* **deploy:** heal prod Vercel rollout after V2 schema rewrite ([425ec19](https://github.com/shawnphoffman/wish-lists/commit/425ec19e41035e3d2c8b20f1b22b09a511e441e3))
* **lint:** resolve typecheck errors and scope lint to source files ([21c0bfc](https://github.com/shawnphoffman/wish-lists/commit/21c0bfc2b19ebe26285ed12df51485733628a7e1))
* **organize:** clip reorder bucket header to rounded corners ([b460a34](https://github.com/shawnphoffman/wish-lists/commit/b460a347b09c74c3ba27812bb9c8949933edbc78))
* **organize:** match reorder rows to home-card styling in light mode ([e225b4e](https://github.com/shawnphoffman/wish-lists/commit/e225b4e125dac67d50bd93c786f8c92fb81de6d5))
* **purchases:** exclude self as recipient from purchase summary ([17952f6](https://github.com/shawnphoffman/wish-lists/commit/17952f62e0567b6febc87a2a539efc3d89659e16))
* **router:** reload once on dynamic-import failure ([ebdf685](https://github.com/shawnphoffman/wish-lists/commit/ebdf685a301ff57d7af2f6eca7fa03e1e5f448e4))
* **scraper:** disable URL scraping to unblock /item/import ([48d5b9a](https://github.com/shawnphoffman/wish-lists/commit/48d5b9a9e886e4192dc39d36a4f90e2ce2851c90))
* **tooltip:** use theme-aware popover colors ([3142f1a](https://github.com/shawnphoffman/wish-lists/commit/3142f1a53fac0403ab6b524275415df9a63d0ee3))
* **ui:** default Input/Textarea autoComplete to off ([fb029df](https://github.com/shawnphoffman/wish-lists/commit/fb029dfd8e755f2cb9b45e2bcbaae4f50a9eca86))
* **ui:** sidebar theme toggle padding + organize row card styling ([7d34544](https://github.com/shawnphoffman/wish-lists/commit/7d345447cb868a6690ec8ed5d56eb399517818aa))

## [0.4.0](https://github.com/shawnphoffman/wish-lists/compare/group-wish-lists-open-v0.3.0...group-wish-lists-open-v0.4.0) (2026-04-20)


### Features

* **admin:** consolidate general settings, move test email to debug ([516869b](https://github.com/shawnphoffman/wish-lists/commit/516869b871b3e16bf29bd1b9a8e03e4661e2ffe8))
* **admin:** restructure settings into General + Scheduling, add comment toggles ([2008cf3](https://github.com/shawnphoffman/wish-lists/commit/2008cf3d63c524f2e026b4cb1f9642b8badb4f98))
* **auth:** gate (core) routes behind sign-in ([4a5cdee](https://github.com/shawnphoffman/wish-lists/commit/4a5cdeec84c31b3250245a9f7b2da6a4a2ddddae))
* **common:** MarkdownTextarea with connected toolbar ([dd57988](https://github.com/shawnphoffman/wish-lists/commit/dd57988ba5da8ab58182b64ef91ccc5c7aab329e))
* **docker:** polish self-hosted deployment ([#11](https://github.com/shawnphoffman/wish-lists/issues/11)) ([1ecf879](https://github.com/shawnphoffman/wish-lists/commit/1ecf8796153c425e08a26728429cd6e6c7266ec4))
* **emails:** credit partners and co-gifters in post-birthday summary ([e74eb33](https://github.com/shawnphoffman/wish-lists/commit/e74eb33d25548448bf960929aa3c74e13837228a))
* **gifts:** claim flow - create + read ([#2](https://github.com/shawnphoffman/wish-lists/issues/2)) ([00eb082](https://github.com/shawnphoffman/wish-lists/commit/00eb082f87b415b918ecc4ed915f3167c779e7d1))
* **gifts:** unclaim + edit-claim flow; drop unused isArchived ([#3](https://github.com/shawnphoffman/wish-lists/issues/3)) ([818f338](https://github.com/shawnphoffman/wish-lists/commit/818f338faf187512d5f43c06eb9bc91523e4a240))
* **groups:** add contextual help to group badges ([459376c](https://github.com/shawnphoffman/wish-lists/commit/459376ca3c5d1f11be3aea66d853801123f41d31))
* **groups:** add sortOrder + bulk priority/delete + mixed reorder ([f80a3d9](https://github.com/shawnphoffman/wish-lists/commit/f80a3d9c344f2fd114dc4f01fd8c48ecc39aaa6c))
* **groups:** larger hoverable help icon next to group badge ([336907a](https://github.com/shawnphoffman/wish-lists/commit/336907aed6e470c257eb4f2e41e0185d7d5b3c1d))
* **groups:** lock later items in an ordered group ([d3acfd2](https://github.com/shawnphoffman/wish-lists/commit/d3acfd2a3bf98bde0bd7b2ae888a804ca2b39664))
* **groups:** lock sibling items in pick-one group after a claim ([26580eb](https://github.com/shawnphoffman/wish-lists/commit/26580ebe931d05a03b03b0d02e91692852451df4))
* **groups:** optional name and priority on item groups ([18e6e7d](https://github.com/shawnphoffman/wish-lists/commit/18e6e7da68d85ac53713c31bf80ff0c6fbccd4c7))
* **groups:** reorder items inside an ordered group from the editor ([b68c980](https://github.com/shawnphoffman/wish-lists/commit/b68c980b4e0b6453e98ecfd0114d9b85703158f9))
* **groups:** show connector pill between items in pick-one and ordered groups ([83dbdc4](https://github.com/shawnphoffman/wish-lists/commit/83dbdc482841d27fbcb282634cc2ee5a7d3fe89c))
* **item-import:** reorganize form, add grouped list picker ([1b391a0](https://github.com/shawnphoffman/wish-lists/commit/1b391a0906fc247194a7e0beb22d8d7aaf4b0cf0))
* **items:** add sortOrder column for manual list-level ordering ([103e1e6](https://github.com/shawnphoffman/wish-lists/commit/103e1e6fc3eca7f09550044ba79d794ff211f3cf))
* **items:** add sortOrder column for manual list-level ordering ([209e5bb](https://github.com/shawnphoffman/wish-lists/commit/209e5bb85c5280cdef017071aa967eb288bae9e9))
* **items:** bulk move/archive/delete/priority/reorder server actions ([7e347df](https://github.com/shawnphoffman/wish-lists/commit/7e347df371f2ba4d9105d4a53bda4d97f3045298))
* **list-addons:** off-list gifts CRUD with archive ([#4](https://github.com/shawnphoffman/wish-lists/issues/4)) ([7e38ed9](https://github.com/shawnphoffman/wish-lists/commit/7e38ed9512bbb7a2271a8c1d002484b822a261fd))
* **list-editors:** grant/revoke + V1 list_type migration ([#5](https://github.com/shawnphoffman/wish-lists/issues/5)) ([8fa6528](https://github.com/shawnphoffman/wish-lists/commit/8fa6528f7abe30853975fbe5b3f39f1485419ef3))
* **lists/edit:** redesign groups layout with inline sub-items ([de5c7fd](https://github.com/shawnphoffman/wish-lists/commit/de5c7fde7fa88228f4dfb10a25a44c1928beabfc))
* **lists:** add Organize page with bulk actions and comment-purge on move ([b5a9763](https://github.com/shawnphoffman/wish-lists/commit/b5a9763acda64e74349dddef76907288a65fc59e))
* **lists:** allow private lists as primary, clarify copy on My Lists ([2179a06](https://github.com/shawnphoffman/wish-lists/commit/2179a0665be6ff400033c88856e9475c08753856))
* **lists:** auto-open create dialog on /me#new hash ([bda6888](https://github.com/shawnphoffman/wish-lists/commit/bda688863098d03cd2e9e650358c497957fb9a83))
* **lists:** drag-and-drop reorder into priority buckets ([c4b608e](https://github.com/shawnphoffman/wish-lists/commit/c4b608e273f123031ab30d001ab85965ff704a88))
* **lists:** inline editor picker in settings sheet ([4fb2eda](https://github.com/shawnphoffman/wish-lists/commit/4fb2eda266976e4852dec2bc417c69a397944d53))
* **lists:** live unclaimed/total badge on home page ([65c0923](https://github.com/shawnphoffman/wish-lists/commit/65c0923ff5e8f7b78b91564bb233cd9436ebb88e))
* **lists:** move list settings + editors into right-side sheet ([c56fd23](https://github.com/shawnphoffman/wish-lists/commit/c56fd2303f8225356b3d21c0c42f2e90c8b5b226))
* **lists:** show partner name on per-user list card ([a1e7a8c](https://github.com/shawnphoffman/wish-lists/commit/a1e7a8c22a0a17076f8d24441afb5280fe355b9c))
* **lists:** type icons in selects, show description, border empty states ([91af086](https://github.com/shawnphoffman/wish-lists/commit/91af086d91b63e58f5bb8223f951411badccef6d))
* **organize:** polish Bulk Actions and Reorder visuals ([97b020b](https://github.com/shawnphoffman/wish-lists/commit/97b020bdc6d68e2645293c46c4e736ad93a045e8))
* **organize:** redesign Reorder panel and add group bulk actions ([409a181](https://github.com/shawnphoffman/wish-lists/commit/409a1811438be78e59b6d372df47a29ae4ef1cd1))
* **organize:** show group type badge after the title ([ecfe3fd](https://github.com/shawnphoffman/wish-lists/commit/ecfe3fd416a317170a4d6627fd84fea5ef656261))
* Phase 1 + 1.5 - tooling, schema, local dev, admin recovery ([#1](https://github.com/shawnphoffman/wish-lists/issues/1)) ([9996c7b](https://github.com/shawnphoffman/wish-lists/commit/9996c7ba2e89b3258402a979176eebb490f8df2d))
* Phase 4 - comments, URL scraping, recent feeds ([#8](https://github.com/shawnphoffman/wish-lists/issues/8)) ([4abe54b](https://github.com/shawnphoffman/wish-lists/commit/4abe54bd55b1cff369cc426853727f701c657646))
* Phase 5 - child accounts, connections page, SSE real-time ([#9](https://github.com/shawnphoffman/wish-lists/issues/9)) ([87a1cfe](https://github.com/shawnphoffman/wish-lists/commit/87a1cfe6582d4c11fec3d844be17183d76aaa5e9))
* Phase 6 - birthday cron, received gifts, item import, polish ([#10](https://github.com/shawnphoffman/wish-lists/issues/10)) ([95456ae](https://github.com/shawnphoffman/wish-lists/commit/95456ae22a10d297d22e15c77b19498312e09486))
* **profile:** transactional partner sync and unlink confirmation ([6bc8463](https://github.com/shawnphoffman/wish-lists/commit/6bc8463ebdcf4fc05856d8f5e4fd141ce175cdbe))
* **purchases:** convert summary breakdown to data table with columns ([a4fe470](https://github.com/shawnphoffman/wish-lists/commit/a4fe4702ca624f54456e5bbc1a49d67eadef11ac))
* **purchases:** expand summary with metrics, timeframe, per-person chips ([2490ec0](https://github.com/shawnphoffman/wish-lists/commit/2490ec055a5e736dfe3d21d4bc21d3ac73c931c6))
* **purchases:** include co-gifter claims at $0 in summary ([dc9a231](https://github.com/shawnphoffman/wish-lists/commit/dc9a2316c42722a1bff8de08169e05b34f315ced))
* **purchases:** inline edit links on summary item rows ([3f04a84](https://github.com/shawnphoffman/wish-lists/commit/3f04a8428362c9f38a6c01369685fd2cd1f5c59f))
* **purchases:** timeframe filter, group-by-person, edit dialog ([45eb2d0](https://github.com/shawnphoffman/wish-lists/commit/45eb2d0ee82ebc4f53b2582181d9f9971fad71e6))
* **received:** credit partners and co-gifters on received gifts ([24a9516](https://github.com/shawnphoffman/wish-lists/commit/24a951681b368eac490d791f2278ce80ebdc5511))
* **sidebar:** keep active nav icon colored on downstream pages ([4996803](https://github.com/shawnphoffman/wish-lists/commit/4996803db08ab7aa7dca36ddc45fa9ddac247fc1))
* **sidebar:** smarter active matching for edit and admin pages ([72144a9](https://github.com/shawnphoffman/wish-lists/commit/72144a93911f60dff5d8c8ef182a3845409a97d6))
* **storybook:** add list item stories for recipient and buyer views ([d731be8](https://github.com/shawnphoffman/wish-lists/commit/d731be83a044022ee73b52a3093f5e48b017b0c9))
* **ui:** tri-state Checkbox + match qty side of price badge ([46b2f29](https://github.com/shawnphoffman/wish-lists/commit/46b2f29f37b6b8e2c39f8e1e54e0593e7231a565))


### Bug Fixes

* **auth:** redirect stale cookie-cached sessions to sign-in ([fd632f3](https://github.com/shawnphoffman/wish-lists/commit/fd632f3d05efbc3d4a847f9900ffba7683e7606f))
* **db:** disambiguate users&lt;-&gt;lists relations ([b79f79c](https://github.com/shawnphoffman/wish-lists/commit/b79f79cd6534d7b0e81012929d23ba49fdd39918))
* **deploy:** heal prod Vercel rollout after V2 schema rewrite ([425ec19](https://github.com/shawnphoffman/wish-lists/commit/425ec19e41035e3d2c8b20f1b22b09a511e441e3))
* **lint:** resolve typecheck errors and scope lint to source files ([21c0bfc](https://github.com/shawnphoffman/wish-lists/commit/21c0bfc2b19ebe26285ed12df51485733628a7e1))
* **organize:** clip reorder bucket header to rounded corners ([b460a34](https://github.com/shawnphoffman/wish-lists/commit/b460a347b09c74c3ba27812bb9c8949933edbc78))
* **organize:** match reorder rows to home-card styling in light mode ([e225b4e](https://github.com/shawnphoffman/wish-lists/commit/e225b4e125dac67d50bd93c786f8c92fb81de6d5))
* **purchases:** exclude self as recipient from purchase summary ([17952f6](https://github.com/shawnphoffman/wish-lists/commit/17952f62e0567b6febc87a2a539efc3d89659e16))
* **router:** reload once on dynamic-import failure ([ebdf685](https://github.com/shawnphoffman/wish-lists/commit/ebdf685a301ff57d7af2f6eca7fa03e1e5f448e4))
* **scraper:** disable URL scraping to unblock /item/import ([48d5b9a](https://github.com/shawnphoffman/wish-lists/commit/48d5b9a9e886e4192dc39d36a4f90e2ce2851c90))
* **tooltip:** use theme-aware popover colors ([3142f1a](https://github.com/shawnphoffman/wish-lists/commit/3142f1a53fac0403ab6b524275415df9a63d0ee3))
* **ui:** sidebar theme toggle padding + organize row card styling ([7d34544](https://github.com/shawnphoffman/wish-lists/commit/7d345447cb868a6690ec8ed5d56eb399517818aa))

## [0.3.0](https://github.com/shawnphoffman/wish-lists/compare/group-wish-lists-open-v0.2.0...group-wish-lists-open-v0.3.0) (2026-04-18)


### Features

* **admin:** consolidate general settings, move test email to debug ([516869b](https://github.com/shawnphoffman/wish-lists/commit/516869b871b3e16bf29bd1b9a8e03e4661e2ffe8))
* **admin:** restructure settings into General + Scheduling, add comment toggles ([2008cf3](https://github.com/shawnphoffman/wish-lists/commit/2008cf3d63c524f2e026b4cb1f9642b8badb4f98))
* **docker:** polish self-hosted deployment ([#11](https://github.com/shawnphoffman/wish-lists/issues/11)) ([1ecf879](https://github.com/shawnphoffman/wish-lists/commit/1ecf8796153c425e08a26728429cd6e6c7266ec4))
* **gifts:** claim flow - create + read ([#2](https://github.com/shawnphoffman/wish-lists/issues/2)) ([00eb082](https://github.com/shawnphoffman/wish-lists/commit/00eb082f87b415b918ecc4ed915f3167c779e7d1))
* **gifts:** unclaim + edit-claim flow; drop unused isArchived ([#3](https://github.com/shawnphoffman/wish-lists/issues/3)) ([818f338](https://github.com/shawnphoffman/wish-lists/commit/818f338faf187512d5f43c06eb9bc91523e4a240))
* **groups:** add contextual help to group badges ([459376c](https://github.com/shawnphoffman/wish-lists/commit/459376ca3c5d1f11be3aea66d853801123f41d31))
* **groups:** larger hoverable help icon next to group badge ([336907a](https://github.com/shawnphoffman/wish-lists/commit/336907aed6e470c257eb4f2e41e0185d7d5b3c1d))
* **groups:** lock later items in an ordered group ([d3acfd2](https://github.com/shawnphoffman/wish-lists/commit/d3acfd2a3bf98bde0bd7b2ae888a804ca2b39664))
* **groups:** lock sibling items in pick-one group after a claim ([26580eb](https://github.com/shawnphoffman/wish-lists/commit/26580ebe931d05a03b03b0d02e91692852451df4))
* **groups:** optional name and priority on item groups ([18e6e7d](https://github.com/shawnphoffman/wish-lists/commit/18e6e7da68d85ac53713c31bf80ff0c6fbccd4c7))
* **groups:** reorder items inside an ordered group from the editor ([b68c980](https://github.com/shawnphoffman/wish-lists/commit/b68c980b4e0b6453e98ecfd0114d9b85703158f9))
* **groups:** show connector pill between items in pick-one and ordered groups ([83dbdc4](https://github.com/shawnphoffman/wish-lists/commit/83dbdc482841d27fbcb282634cc2ee5a7d3fe89c))
* **list-addons:** off-list gifts CRUD with archive ([#4](https://github.com/shawnphoffman/wish-lists/issues/4)) ([7e38ed9](https://github.com/shawnphoffman/wish-lists/commit/7e38ed9512bbb7a2271a8c1d002484b822a261fd))
* **list-editors:** grant/revoke + V1 list_type migration ([#5](https://github.com/shawnphoffman/wish-lists/issues/5)) ([8fa6528](https://github.com/shawnphoffman/wish-lists/commit/8fa6528f7abe30853975fbe5b3f39f1485419ef3))
* **lists:** auto-open create dialog on /me#new hash ([bda6888](https://github.com/shawnphoffman/wish-lists/commit/bda688863098d03cd2e9e650358c497957fb9a83))
* **lists:** inline editor picker in settings sheet ([4fb2eda](https://github.com/shawnphoffman/wish-lists/commit/4fb2eda266976e4852dec2bc417c69a397944d53))
* **lists:** live unclaimed/total badge on home page ([65c0923](https://github.com/shawnphoffman/wish-lists/commit/65c0923ff5e8f7b78b91564bb233cd9436ebb88e))
* **lists:** move list settings + editors into right-side sheet ([c56fd23](https://github.com/shawnphoffman/wish-lists/commit/c56fd2303f8225356b3d21c0c42f2e90c8b5b226))
* Phase 1 + 1.5 - tooling, schema, local dev, admin recovery ([#1](https://github.com/shawnphoffman/wish-lists/issues/1)) ([9996c7b](https://github.com/shawnphoffman/wish-lists/commit/9996c7ba2e89b3258402a979176eebb490f8df2d))
* Phase 4 - comments, URL scraping, recent feeds ([#8](https://github.com/shawnphoffman/wish-lists/issues/8)) ([4abe54b](https://github.com/shawnphoffman/wish-lists/commit/4abe54bd55b1cff369cc426853727f701c657646))
* Phase 5 - child accounts, connections page, SSE real-time ([#9](https://github.com/shawnphoffman/wish-lists/issues/9)) ([87a1cfe](https://github.com/shawnphoffman/wish-lists/commit/87a1cfe6582d4c11fec3d844be17183d76aaa5e9))
* Phase 6 - birthday cron, received gifts, item import, polish ([#10](https://github.com/shawnphoffman/wish-lists/issues/10)) ([95456ae](https://github.com/shawnphoffman/wish-lists/commit/95456ae22a10d297d22e15c77b19498312e09486))
* **purchases:** timeframe filter, group-by-person, edit dialog ([45eb2d0](https://github.com/shawnphoffman/wish-lists/commit/45eb2d0ee82ebc4f53b2582181d9f9971fad71e6))
* **sidebar:** keep active nav icon colored on downstream pages ([4996803](https://github.com/shawnphoffman/wish-lists/commit/4996803db08ab7aa7dca36ddc45fa9ddac247fc1))
* **storybook:** add list item stories for recipient and buyer views ([d731be8](https://github.com/shawnphoffman/wish-lists/commit/d731be83a044022ee73b52a3093f5e48b017b0c9))


### Bug Fixes

* **db:** disambiguate users&lt;-&gt;lists relations ([b79f79c](https://github.com/shawnphoffman/wish-lists/commit/b79f79cd6534d7b0e81012929d23ba49fdd39918))
* **deploy:** heal prod Vercel rollout after V2 schema rewrite ([425ec19](https://github.com/shawnphoffman/wish-lists/commit/425ec19e41035e3d2c8b20f1b22b09a511e441e3))
* **tooltip:** use theme-aware popover colors ([3142f1a](https://github.com/shawnphoffman/wish-lists/commit/3142f1a53fac0403ab6b524275415df9a63d0ee3))

## [0.2.0](https://github.com/shawnphoffman/wish-lists/compare/group-wish-lists-open-v0.1.0...group-wish-lists-open-v0.2.0) (2026-04-18)


### Features

* **admin:** consolidate general settings, move test email to debug ([516869b](https://github.com/shawnphoffman/wish-lists/commit/516869b871b3e16bf29bd1b9a8e03e4661e2ffe8))
* **admin:** restructure settings into General + Scheduling, add comment toggles ([2008cf3](https://github.com/shawnphoffman/wish-lists/commit/2008cf3d63c524f2e026b4cb1f9642b8badb4f98))
* **docker:** polish self-hosted deployment ([#11](https://github.com/shawnphoffman/wish-lists/issues/11)) ([1ecf879](https://github.com/shawnphoffman/wish-lists/commit/1ecf8796153c425e08a26728429cd6e6c7266ec4))
* **gifts:** claim flow - create + read ([#2](https://github.com/shawnphoffman/wish-lists/issues/2)) ([00eb082](https://github.com/shawnphoffman/wish-lists/commit/00eb082f87b415b918ecc4ed915f3167c779e7d1))
* **gifts:** unclaim + edit-claim flow; drop unused isArchived ([#3](https://github.com/shawnphoffman/wish-lists/issues/3)) ([818f338](https://github.com/shawnphoffman/wish-lists/commit/818f338faf187512d5f43c06eb9bc91523e4a240))
* **groups:** add contextual help to group badges ([459376c](https://github.com/shawnphoffman/wish-lists/commit/459376ca3c5d1f11be3aea66d853801123f41d31))
* **groups:** larger hoverable help icon next to group badge ([336907a](https://github.com/shawnphoffman/wish-lists/commit/336907aed6e470c257eb4f2e41e0185d7d5b3c1d))
* **groups:** lock later items in an ordered group ([d3acfd2](https://github.com/shawnphoffman/wish-lists/commit/d3acfd2a3bf98bde0bd7b2ae888a804ca2b39664))
* **groups:** lock sibling items in pick-one group after a claim ([26580eb](https://github.com/shawnphoffman/wish-lists/commit/26580ebe931d05a03b03b0d02e91692852451df4))
* **groups:** optional name and priority on item groups ([18e6e7d](https://github.com/shawnphoffman/wish-lists/commit/18e6e7da68d85ac53713c31bf80ff0c6fbccd4c7))
* **groups:** reorder items inside an ordered group from the editor ([b68c980](https://github.com/shawnphoffman/wish-lists/commit/b68c980b4e0b6453e98ecfd0114d9b85703158f9))
* **groups:** show connector pill between items in pick-one and ordered groups ([83dbdc4](https://github.com/shawnphoffman/wish-lists/commit/83dbdc482841d27fbcb282634cc2ee5a7d3fe89c))
* **list-addons:** off-list gifts CRUD with archive ([#4](https://github.com/shawnphoffman/wish-lists/issues/4)) ([7e38ed9](https://github.com/shawnphoffman/wish-lists/commit/7e38ed9512bbb7a2271a8c1d002484b822a261fd))
* **list-editors:** grant/revoke + V1 list_type migration ([#5](https://github.com/shawnphoffman/wish-lists/issues/5)) ([8fa6528](https://github.com/shawnphoffman/wish-lists/commit/8fa6528f7abe30853975fbe5b3f39f1485419ef3))
* **lists:** auto-open create dialog on /me#new hash ([bda6888](https://github.com/shawnphoffman/wish-lists/commit/bda688863098d03cd2e9e650358c497957fb9a83))
* **lists:** inline editor picker in settings sheet ([4fb2eda](https://github.com/shawnphoffman/wish-lists/commit/4fb2eda266976e4852dec2bc417c69a397944d53))
* **lists:** live unclaimed/total badge on home page ([65c0923](https://github.com/shawnphoffman/wish-lists/commit/65c0923ff5e8f7b78b91564bb233cd9436ebb88e))
* **lists:** move list settings + editors into right-side sheet ([c56fd23](https://github.com/shawnphoffman/wish-lists/commit/c56fd2303f8225356b3d21c0c42f2e90c8b5b226))
* Phase 1 + 1.5 - tooling, schema, local dev, admin recovery ([#1](https://github.com/shawnphoffman/wish-lists/issues/1)) ([9996c7b](https://github.com/shawnphoffman/wish-lists/commit/9996c7ba2e89b3258402a979176eebb490f8df2d))
* Phase 4 - comments, URL scraping, recent feeds ([#8](https://github.com/shawnphoffman/wish-lists/issues/8)) ([4abe54b](https://github.com/shawnphoffman/wish-lists/commit/4abe54bd55b1cff369cc426853727f701c657646))
* Phase 5 - child accounts, connections page, SSE real-time ([#9](https://github.com/shawnphoffman/wish-lists/issues/9)) ([87a1cfe](https://github.com/shawnphoffman/wish-lists/commit/87a1cfe6582d4c11fec3d844be17183d76aaa5e9))
* Phase 6 - birthday cron, received gifts, item import, polish ([#10](https://github.com/shawnphoffman/wish-lists/issues/10)) ([95456ae](https://github.com/shawnphoffman/wish-lists/commit/95456ae22a10d297d22e15c77b19498312e09486))
* **purchases:** timeframe filter, group-by-person, edit dialog ([45eb2d0](https://github.com/shawnphoffman/wish-lists/commit/45eb2d0ee82ebc4f53b2582181d9f9971fad71e6))
* **sidebar:** keep active nav icon colored on downstream pages ([4996803](https://github.com/shawnphoffman/wish-lists/commit/4996803db08ab7aa7dca36ddc45fa9ddac247fc1))
* **storybook:** add list item stories for recipient and buyer views ([d731be8](https://github.com/shawnphoffman/wish-lists/commit/d731be83a044022ee73b52a3093f5e48b017b0c9))


### Bug Fixes

* **db:** disambiguate users&lt;-&gt;lists relations ([b79f79c](https://github.com/shawnphoffman/wish-lists/commit/b79f79cd6534d7b0e81012929d23ba49fdd39918))
* **deploy:** heal prod Vercel rollout after V2 schema rewrite ([425ec19](https://github.com/shawnphoffman/wish-lists/commit/425ec19e41035e3d2c8b20f1b22b09a511e441e3))
* **tooltip:** use theme-aware popover colors ([3142f1a](https://github.com/shawnphoffman/wish-lists/commit/3142f1a53fac0403ab6b524275415df9a63d0ee3))
