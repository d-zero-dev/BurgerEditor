/** Storybook で baserCMS の Addon が参照するグローバルを用意する。 */

import { installCkeditorStub } from './ckeditor-stub.js';
import { installGoogleMapsStub } from './google-maps-stub.js';

let installed = false;

/**
 *
 */
export function installGlobals() {
	if (installed) {
		return;
	}
	installed = true;
	installCkeditorStub();
	installGoogleMapsStub();
}
