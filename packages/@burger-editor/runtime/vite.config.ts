import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
	build: {
		target: 'esnext',
		outDir: 'dist',
		lib: {
			// Each built-in carousel pattern is an entry of its own, so a page that
			// imports one bundles only that one
			entry: {
				runtime: 'src/index.ts',
				'carousel/native': 'src/carousel/native.ts',
			},
			formats: ['es'],
			fileName: (_format, name) => `${name}.js`,
		},
		sourcemap: true,
		minify: 'esbuild',
	},
	plugins: [
		dts({
			outDir: 'dist',
			entryRoot: 'src',
			tsconfigPath: 'tsconfig.build.json',
		}),
	],
});
