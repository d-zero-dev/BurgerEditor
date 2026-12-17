import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
	GOOGLE_MAPS_STUB_NOTE_CLASS,
	installGoogleMapsStub,
} from './google-maps-stub.js';

describe('installGoogleMapsStub', () => {
	beforeEach(() => {
		document.body.innerHTML = '<div class="bge-gmap"></div>';
	});

	test('window.google に置く', () => {
		const stub = installGoogleMapsStub();
		expect((globalThis as unknown as { google: unknown }).google).toBe(stub);
	});

	test('地図は、中心と拡大率を持ち、ノードに代役の注記を書く', () => {
		const { maps } = installGoogleMapsStub();
		const node = document.querySelector<HTMLElement>('.bge-gmap')!;
		const center = new maps.LatLng(35.68, 139.76);
		const map = new maps.Map(node, { center, zoom: 16 });

		expect(map.getCenter().lat()).toBe(35.68);
		expect(map.getCenter().lng()).toBe(139.76);
		expect(map.getZoom()).toBe(16);
		expect(node.querySelector(`.${GOOGLE_MAPS_STUB_NOTE_CLASS}`)?.textContent).toContain(
			'35.68',
		);

		map.setCenter(new maps.LatLng(1, 2));
		expect(map.getCenter().lat()).toBe(1);
	});

	test('importLibrary("marker") は、位置を持つマーカーを返す', async () => {
		const { maps } = installGoogleMapsStub();
		const { AdvancedMarkerElement } = await maps.importLibrary('marker');
		const position = new maps.LatLng(1, 2);
		expect(new AdvancedMarkerElement({ position }).position).toBe(position);
	});

	test('住所の検索は、いつも見つからない', () => {
		const { maps } = installGoogleMapsStub();
		const callback = vi.fn();
		void new maps.Geocoder().geocode({ address: '東京' }, callback);
		expect(callback).toHaveBeenCalledWith(null, 'ZERO_RESULTS');
		expect('ZERO_RESULTS').not.toBe(maps.GeocoderStatus.OK);
	});
});
