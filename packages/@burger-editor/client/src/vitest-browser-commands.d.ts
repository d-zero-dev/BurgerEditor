// scripts/vitest-media-commands.ts と src/__tests__/front-matter-commands.ts のコマンドの型
// （vitest.config.ts が client プロジェクトに登録する）
import 'vitest/browser';

declare module 'vitest/browser' {
	interface BrowserCommands {
		emulateMedia(features: {
			readonly forcedColors?: 'active' | 'none' | null;
			readonly reducedMotion?: 'reduce' | 'no-preference' | null;
		}): Promise<void>;
		parseFrontMatterAsJson(source: string): Promise<string>;
	}
}
