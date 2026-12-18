/** Storybook で baserCMS の Addon が参照するグローバルを用意する。 */

import { installCkeditorStub } from './ckeditor-stub.js';
import { installGoogleMapsStub } from './google-maps-stub.js';

let installed = false;

/**
 * Addon が参照する CKEditor 4 と Google Maps の代役を `window` に入れる。2 回目からは何もしない。
 * client は jQuery を使わないので、jQuery は入れない
 */
export function installGlobals() {
	if (installed) {
		return;
	}
	installed = true;
	installCkeditorStub();
	installGoogleMapsStub();
}
