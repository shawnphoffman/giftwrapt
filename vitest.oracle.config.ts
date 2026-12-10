import { paraglideVitePlugin } from '@inlang/paraglide-js'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

import { paraglideOptions } from './paraglide.config'

// Oracles: generated sequences of actions run against the real impls on
// pglite and compared with an independent model. Same harness as the
// `integration` project in vitest.config.ts. It is its own config, not a
// project there, because the gap check (`oracle-gaps`, from
// @tanstack/oracles) refuses a config that defines `test.projects`.
//
//   pnpm test:oracle
//   pnpm exec oracle-gaps --package . --config vitest.oracle.config.ts --source <src/file.ts> --seed <n>
export default defineConfig({
	plugins: [
		paraglideVitePlugin(paraglideOptions),
		viteTsConfigPaths({
			projects: ['./tsconfig.json'],
		}),
	],
	test: {
		name: 'oracle',
		environment: 'node',
		include: ['src/**/__tests__/**/*oracle*.test.ts'],
		setupFiles: ['./test/integration/setup.ts'],
		testTimeout: 300_000,
		// Required env vars for the @t3-oss/env-core validator at module load.
		env: {
			DATABASE_URL: 'postgres://test/test',
			BETTER_AUTH_SECRET: 'oracle-test-secret',
			CRON_SECRET: 'oracle-test-cron-secret-padding-xxxxx',
			LOG_LEVEL: 'silent',
		},
	},
})
