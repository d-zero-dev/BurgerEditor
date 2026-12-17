import dz from '@d-zero/eslint-config';

/**
 * @type {import('eslint').Linter.Config[]}
 */
export default [
	{
		ignores: [
			'**/.*/**/*',
			'**/dist/**',
			// `storybook build` の出力
			'**/storybook-static/**',
			'**/server/**/*',
			'**/node_modules/**',
			'**/*.d.ts',
			// baserCMS のリリースから写した素材と、そこから生成した story（`yarn import-fixtures` が書き出す）
			'packages/@burger-editor/storybook/src/fixtures/**',
		],
	},
	...dz.configs.frontend,
	{
		rules: {
			'@typescript-eslint/no-empty-object-type': 0,
			'@typescript-eslint/no-unused-vars': [
				2,
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
			],
			// v3: 移植元（PHPプロジェクト）の eslint 設定に合わせて緩和
			// admin はクラス1ファイル=PascalCase のため filename-case をオフ
			'unicorn/filename-case': 0,
			'jsdoc/check-param-names': 0,
			'jsdoc/check-tag-names': 0,
			'jsdoc/check-values': 0,
		},
	},
	{
		files: ['packages/@burger-editor/{client,storybook}/src/**/*.ts'],
		rules: {
			'no-restricted-globals': ['error', '$', 'jQuery'],
			'no-restricted-imports': [
				'error',
				{
					patterns: ['jquery', 'jquery/*', 'jquery-ui', 'jquery-ui/*'],
				},
			],
		},
	},
	{
		files: ['*.mjs', '**/*.spec.{js,mjs,ts}', '**/*.config.ts'],
		rules: {
			'import-x/no-extraneous-dependencies': 0,
		},
	},
	{
		files: ['.textlintrc.js'],
		...dz.configs.commonjs,
	},
];
