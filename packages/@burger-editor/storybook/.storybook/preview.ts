import { registerHooks } from '@bge/admin/BgE.js';

import type { Preview } from '@storybook/html-vite';

import { installBackend } from '../src/support/install-backend.js';
import { installGlobals } from '../src/support/globals.js';
import { createSampleBackend } from '../src/support/sample-backend.js';

// 管理画面のページがグローバルに持つもの（CKEditor・Google Maps）と、画像・ファイルの一覧／アップロード／
// 削除の API。story をまたいで 1 つ（アップロードした画像は残る）。CSRF トークンは、ホストとして hooks で渡す
installGlobals();
installBackend(createSampleBackend());
registerHooks({ getCsrfToken: async () => 'fake-csrf-token' });

const preview: Preview = {
	parameters: {
		layout: 'fullscreen',
		controls: { disable: true },
	},
};

export default preview;
