import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { paraglideVitePlugin } from '@inlang/paraglide-js'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

import { paraglideOptions } from './paraglide.config'

// Unit tests run in node; storybook interaction tests run against the stories
// in a real browser via playwright. They live in the same config via vitest
// projects so `pnpm test` runs both.
const here = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
	plugins: [
		paraglideVitePlugin(paraglideOptions),
		viteTsConfigPaths({
			projects: ['./tsconfig.json'],
		}),
	],
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'unit',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{ts,tsx}'],
					exclude: [
						'**/node_modules/**',
						'**/dist/**',
						'.claude/**',
						'src/**/*.integration.test.ts',
						'src/**/*.pg.test.ts',
						'src/**/*oracle*.test.ts',
					],
					// @t3-oss/env-core validates env at module load. Some unit tests
					// transitively import modules that touch `@/env`; supplying
					// synthetic values here keeps validation from blowing up
					// without giving tests anything real to talk to.
					env: {
						DATABASE_URL: 'postgres://test/test',
						BETTER_AUTH_SECRET: 'unit-test-secret',
						LOG_LEVEL: 'silent',
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'integration',
					environment: 'node',
					include: ['src/**/__tests__/**/*.integration.test.ts'],
					setupFiles: ['./test/integration/setup.ts'],
					// Per-worker pglite migration runs on the first test in a
					// worker; the default 5s timeout is tight when the suite
					// is fanned out under heavy parallelism (test:all).
					testTimeout: 15_000,
					// Required env vars for the @t3-oss/env-core validator at module load.
					// Real values aren't used: @/db is mocked to pglite, no auth flows run.
					env: {
						DATABASE_URL: 'postgres://test/test',
						BETTER_AUTH_SECRET: 'integration-test-secret',
						// CRON_SECRET requires >=32 chars per env.ts validator.
						CRON_SECRET: 'integration-test-cron-secret-padding-x',
						LOG_LEVEL: 'silent',
					},
				},
			},
			{
				// Oracles: generated sequences of actions run against the real
				// impls on pglite and compared with an independent model. Same
				// harness as `integration`; its own project (`pnpm test:oracle`)
				// because one file runs hundreds of histories.
				extends: true,
				test: {
					name: 'oracle',
					environment: 'node',
					include: ['src/**/__tests__/**/*oracle*.test.ts'],
					setupFiles: ['./test/integration/setup.ts'],
					testTimeout: 300_000,
					env: {
						DATABASE_URL: 'postgres://test/test',
						BETTER_AUTH_SECRET: 'oracle-test-secret',
						CRON_SECRET: 'oracle-test-cron-secret-padding-xxxxx',
						LOG_LEVEL: 'silent',
					},
				},
			},
			{
				// Real-Postgres tests for behavior PGlite cannot stage: two
				// transactions contending on row locks need two connections.
				// Local-only (`pnpm test:pg`), not part of `pnpm test`,
				// `test:integration`, or CI. Each file skips itself unless
				// TEST_PG_URL points at a server it may create throwaway
				// databases on (the docker-compose postgres works).
				extends: true,
				test: {
					name: 'pg',
					environment: 'node',
					include: ['src/**/__tests__/**/*.pg.test.ts'],
					testTimeout: 60_000,
					hookTimeout: 120_000,
					env: {
						DATABASE_URL: 'postgres://test/test',
						BETTER_AUTH_SECRET: 'pg-test-secret',
						LOG_LEVEL: 'silent',
					},
				},
			},
			{
				extends: true,
				plugins: [
					storybookTest({
						configDir: path.join(here, '.storybook'),
					}),
				],
				// playwright-core ships a lazily-loaded bidiOverCdp module with a
				// top-level `require("chromium-bidi/...")`. chromium-bidi isn't
				// installed (Playwright only loads that file for the BiDi
				// transport), so on a cold cache Vite's dep optimizer tries to
				// pre-bundle playwright-core and esbuild aborts the whole run on
				// the unresolved require. CI always has a cold optimizer cache,
				// so it failed there while a warm local .vite cache hid it.
				// playwright-core is a Node-side browser-provider dep and never
				// belongs in the browser bundle, so exclude it from optimization.
				optimizeDeps: {
					exclude: ['playwright-core'],
				},
				test: {
					name: 'storybook',
					browser: {
						enabled: true,
						provider: playwright(),
						headless: true,
						instances: [{ browser: 'chromium' }],
					},
					setupFiles: ['.storybook/vitest.setup.ts'],
				},
			},
		],
	},
})
