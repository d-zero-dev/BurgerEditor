/**
 * Google Maps JavaScript API の代役。
 *
 * `google-maps` タイプの `init.js` は、ダイアログを開くたびに `google.maps` で地図・マーカー・
 * ジオコーダーを作る。本物は API キーと外部への通信が要るので、`init.js` が触る API の形だけを持つ
 * 代役にする。地図は描かず、中心と拡大率だけを持つ。住所の検索は、いつも「見つからない」を返す。
 * @module
 */

/** 代役であることを伝える注記の class */
export const GOOGLE_MAPS_STUB_NOTE_CLASS = 'bge-storybook-google-maps-stub-note';

class StubLatLng {
	readonly #lat: number;
	readonly #lng: number;
	constructor(lat: number, lng: number) {
		this.#lat = lat;
		this.#lng = lng;
	}
	lat() {
		return this.#lat;
	}
	lng() {
		return this.#lng;
	}
}

class StubMap {
	#center: StubLatLng;
	#zoom: number;
	constructor(node: HTMLElement, options: { center: StubLatLng; zoom: number }) {
		this.#center = options.center;
		this.#zoom = options.zoom;
		node.textContent = '';
		const note = document.createElement('p');
		note.className = GOOGLE_MAPS_STUB_NOTE_CLASS;
		note.style.cssText = 'margin: 0; padding: 1em; font-size: 12px; color: #666;';
		note.textContent = `Google Maps はこの Storybook では代役です（緯度 ${options.center.lat()}、経度 ${options.center.lng()}、拡大率 ${options.zoom}）。`;
		node.append(note);
	}
	getCenter() {
		return this.#center;
	}
	getZoom() {
		return this.#zoom;
	}
	setCenter(center: StubLatLng) {
		this.#center = center;
	}
}

class StubMarker {
	position: StubLatLng | undefined;
	constructor(options: { position?: StubLatLng }) {
		this.position = options.position;
	}
}

class StubGeocoder {
	geocode(_request: unknown, callback: (results: null, status: string) => void) {
		callback(null, 'ZERO_RESULTS');
		return Promise.resolve({ results: [] });
	}
}

/** `window.google` の形のうち、`init.js` が触る部分 */
export interface GoogleMapsStub {
	maps: {
		LatLng: typeof StubLatLng;
		Map: typeof StubMap;
		Geocoder: typeof StubGeocoder;
		MapTypeId: { ROADMAP: string };
		GeocoderStatus: { OK: string };
		event: { addListener(target: unknown, name: string, handler: () => void): void };
		importLibrary(name: string): Promise<{ AdvancedMarkerElement: typeof StubMarker }>;
		marker?: { AdvancedMarkerElement: typeof StubMarker };
	};
}

/**
 * `window.google` に代役を置く
 */
export function installGoogleMapsStub() {
	const stub: GoogleMapsStub = {
		maps: {
			LatLng: StubLatLng,
			Map: StubMap,
			Geocoder: StubGeocoder,
			MapTypeId: { ROADMAP: 'roadmap' },
			GeocoderStatus: { OK: 'OK' },
			// 代役の地図は動かないので、イベントは起きない
			event: { addListener() {} },
			importLibrary: () => Promise.resolve({ AdvancedMarkerElement: StubMarker }),
		},
	};
	(globalThis as unknown as { google: GoogleMapsStub }).google = stub;
	return stub;
}
