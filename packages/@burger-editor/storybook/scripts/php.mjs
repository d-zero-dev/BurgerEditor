/**
 * baserCMS プラグインの PHP ファイルを、このパッケージが知っている形だけ解釈する。
 *
 * PHP を実行する環境は無いので、プラグインが実際に使っている書き方（`type()` の呼び出し・
 * `require('init.js')`・`BcUtil::baseUrl()`・`Configure::read('Bge.defaultImagePopup')` の
 * 分岐・設定ファイルの配列リテラル）だけを置き換える。知らない書き方が現れたら、
 * 黙って出力を壊さず例外にする。プラグインが新しい書き方を使い始めたら、ここに足す。
 * @module
 */

/**
 * PHP の配列リテラルを解釈した値。
 * 連想配列は挿入順を保つ `Map`、添字配列は `Array`、定数（`IMAGETYPE_JPEG` など）は `{ constant }`。
 * @typedef {string | number | boolean | null | PhpConstant | PhpList | PhpMap} PhpValue
 */

/**
 * @typedef {{ constant: string }} PhpConstant
 */

/**
 * @typedef {PhpValue[]} PhpList
 */

/**
 * @typedef {Map<string, PhpValue>} PhpMap
 */

/**
 * 解釈できる `<?php ... ?>` の中身を、コメントを除いた文の並びにする。
 * @param {string} code
 * @returns {string[]}
 */
function statementsOf(code) {
	const withoutComments = code
		.replaceAll(/\/\*[\s\S]*?\*\//g, '')
		.replaceAll(/^\s*\/\/.*$/gm, '');
	return withoutComments
		.split(';')
		.map((statement) => statement.trim())
		.filter((statement) => statement !== '');
}

/**
 * @typedef {object} ExpandContext
 * @property {(typeName: string) => string} renderType `$this->BurgerEditor->type('x')` の出力
 * @property {string} [initJs] `require('init.js')` の中身
 * @property {string} [baseUrl] `BcUtil::baseUrl()` の値
 * @property {boolean} [defaultImagePopup] `Configure::read('Bge.defaultImagePopup')` の値
 * @property {string} [googleMapsApiKey] `BurgerEditorUtil::getGoogleMapApiKey()` の値
 * @property {string} [file] エラーメッセージに出すファイル名
 * @property {(slot: string) => string} [renderSlot] `$this->BurgerEditor->defaultBlock()` などヘルパーの出力の差し込み先
 * @property {boolean} [hasFreeSetting] `$bgeConfig['blockClassOption']['free-setting']` があるか
 * @property {RegExp[]} [ignoredBlocks] 出力に影響しない既知の `<?php ... ?>` の中身（コメントを除いたもの全体に一致させる）
 */

/**
 * PHP テンプレートを、既知の書き方だけ解釈して HTML にする。
 * @param {string} source
 * @param {ExpandContext} context
 * @returns {string}
 */
export function expandPhp(source, context) {
	const {
		baseUrl = '/',
		defaultImagePopup = true,
		file = '(template)',
		googleMapsApiKey = '',
		hasFreeSetting = false,
		ignoredBlocks = [],
		initJs,
		renderSlot,
		renderType,
	} = context;

	/** @type {boolean[]} if の真偽のスタック */
	const conditions = [];
	const active = () => conditions.every(Boolean);
	let output = '';
	let cursor = 0;

	const pattern = /<\?php([\s\S]*?)\?>(\r?\n)?/g;
	for (const match of source.matchAll(pattern)) {
		const [whole, code = ''] = match;
		const index = match.index ?? 0;
		if (active()) {
			output += source.slice(cursor, index);
		}
		cursor = index + whole.length;

		// PHP は閉じタグの直後の改行 1 つを出力しない（正規表現の第 2 グループで読み飛ばしている）
		const trimmed = code.trim();
		const stripped = trimmed
			.replaceAll(/\/\*[\s\S]*?\*\//g, '')
			.replaceAll(/^\s*\/\/.*$/gm, '')
			.trim();

		// if / endif（閉じタグ前のセミコロンまで含めて 1 つの文）
		if (
			/^if \(\\Cake\\Core\\Configure::read\("Bge\.defaultImagePopup"\)\):$/.test(stripped)
		) {
			conditions.push(defaultImagePopup);
			continue;
		}
		if (
			/^if \(isset\(\$bgeConfig\['blockClassOption'\]\['free-setting'\]\)\):$/.test(
				stripped,
			)
		) {
			conditions.push(hasFreeSetting);
			continue;
		}
		if (/^endif;?$/.test(stripped)) {
			if (conditions.length === 0) {
				throw new Error(`${file}: endif without if`);
			}
			conditions.pop();
			continue;
		}

		if (!active()) {
			// 読み飛ばしている中の `if` も `endif` と対にして数える（数えないと、対応する `endif` が外側の条件を閉じる）
			if (/^if\b.*:$/.test(stripped)) {
				conditions.push(false);
			}
			continue;
		}

		const slotMatch =
			/^\$this->BurgerEditor->(defaultBlock|inputArea|initArea|panelArea)\([^)]*\);?$/.exec(
				stripped,
			);
		if (slotMatch) {
			if (!renderSlot) {
				throw new Error(`${file}: ${slotMatch[1]}() but renderSlot is not given`);
			}
			output += renderSlot(slotMatch[1] ?? '');
			continue;
		}

		if (ignoredBlocks.some((block) => block.test(stripped))) {
			continue;
		}

		const typeMatch = /^\$this->BurgerEditor->type\('([\w-]+)'\);?$/.exec(stripped);
		if (typeMatch) {
			output += renderType(typeMatch[1] ?? '');
			continue;
		}

		if (/^require\('init\.js'\);?$/.test(stripped)) {
			if (initJs === undefined) {
				throw new Error(`${file}: require('init.js') but init.js is not given`);
			}
			output += initJs;
			continue;
		}

		const ternary =
			/^echo \\Cake\\Core\\Configure::read\("Bge\.defaultImagePopup"\) \? '([^']*)' : '([^']*)';?$/.exec(
				stripped,
			);
		if (ternary) {
			output += (defaultImagePopup ? ternary[1] : ternary[2]) ?? '';
			continue;
		}

		if (/^echo \\BaserCore\\Utility\\BcUtil::baseUrl\(\);?$/.test(stripped)) {
			output += baseUrl;
			continue;
		}

		if (
			/^if \(\$googleMapsApiKey\) \{ echo '&amp;key=' \. \$googleMapsApiKey; \}$/.test(
				stripped,
			)
		) {
			if (googleMapsApiKey) {
				output += `&amp;key=${googleMapsApiKey}`;
			}
			continue;
		}

		// コメント、`use`、`$googleMapsApiKey = ...` だけの文
		const statements = statementsOf(stripped);
		const known = statements.every(
			(statement) =>
				/^use [\w\\]+(?: as \w+)?$/.test(statement) ||
				statement === '$bgeConfig = $this->BurgerEditor->getBgeConfig()' ||
				/^\$googleMapsApiKey = (?:\\?BcBurgerEditor\\Lib\\)?BurgerEditorUtil::getGoogleMapApiKey\(\)$/.test(
					statement,
				),
		);
		if (known) {
			continue;
		}

		throw new Error(`${file}: unknown PHP: ${trimmed.slice(0, 120)}`);
	}

	if (conditions.length > 0) {
		throw new Error(`${file}: if without endif`);
	}
	if (active()) {
		output += source.slice(cursor);
	}
	if (/<\?(?:php|=)/.test(output)) {
		throw new Error(`${file}: PHP tag remains after expansion`);
	}
	return output;
}

/**
 * 設定ファイルの配列リテラル（`$name = [ ... ];` または `'key' => [ ... ]`）を値にする。
 * @param {string} source 配列リテラルを含む PHP のソース
 * @param {string} startMarker 配列の直前の文字列（`$bgCategory = ` や `'Bge' => `）
 * @returns {PhpValue}
 */
export function parsePhpArrayAfter(source, startMarker) {
	const start = source.indexOf(startMarker);
	if (start === -1) {
		throw new Error(`"${startMarker}" is not found`);
	}
	let position = start + startMarker.length;

	const skip = () => {
		for (;;) {
			const rest = source.slice(position);
			const space = /^\s+/.exec(rest);
			if (space) {
				position += space[0].length;
				continue;
			}
			const comment = /^(?:\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)/.exec(rest);
			if (comment) {
				position += comment[0].length;
				continue;
			}
			return;
		}
	};

	/** @returns {PhpValue} */
	const parseValue = () => {
		skip();
		const rest = source.slice(position);
		if (rest.startsWith('[')) {
			return parseArray();
		}
		const string = /^'((?:[^'\\]|\\.)*)'|^"((?:[^"\\]|\\.)*)"/.exec(rest);
		if (string) {
			position += string[0].length;
			return unquote(string[1], string[2]);
		}
		const number = /^-?\d+(?:\.\d+)?(?![\w.])/.exec(rest);
		if (number) {
			position += number[0].length;
			return Number(number[0]);
		}
		const word = /^[A-Z_]\w*/i.exec(rest);
		if (word) {
			// `Foo::class . '...'` のような式は解釈しない
			const after = rest.slice(word[0].length).trimStart();
			if (/^(?:::|\.|\()/.test(after)) {
				throw new Error(`unsupported PHP expression at: ${rest.slice(0, 60)}`);
			}
			position += word[0].length;
			switch (word[0].toLowerCase()) {
				case 'true': {
					return true;
				}
				case 'false': {
					return false;
				}
				case 'null': {
					return null;
				}
				default: {
					return { constant: word[0] };
				}
			}
		}
		throw new Error(`unexpected token at: ${rest.slice(0, 60)}`);
	};

	/** @returns {PhpValue} */
	const parseArray = () => {
		position += 1; // [
		/** @type {Array<[PhpValue | undefined, PhpValue]>} */
		const entries = [];
		for (;;) {
			skip();
			if (source[position] === ']') {
				position += 1;
				break;
			}
			const first = parseValue();
			skip();
			if (source.startsWith('=>', position)) {
				position += 2;
				entries.push([first, parseValue()]);
			} else {
				entries.push([undefined, first]);
			}
			skip();
			if (source[position] === ',') {
				position += 1;
			}
		}
		if (entries.every(([key]) => key === undefined)) {
			return entries.map(([, value]) => value);
		}
		/** @type {Map<string, PhpValue>} */
		const map = new Map();
		let nextIndex = 0;
		for (const [key, value] of entries) {
			if (key === undefined) {
				map.set(String(nextIndex++), value);
			} else if (typeof key === 'string' || typeof key === 'number') {
				map.set(String(key), value);
			} else if (typeof key === 'object' && key !== null && 'constant' in key) {
				map.set(key.constant, value);
			} else {
				throw new Error('unsupported array key');
			}
		}
		return map;
	};

	return parseValue();
}

/**
 * `parsePhpArrayAfter` の結果を JSON にできる値にする（`Map` はオブジェクトに、定数は名前の文字列に）。
 * キーが数字に見える連想配列でも、挿入順を保つため `Map` を `Object.fromEntries` しない箇所は
 * 呼び出し側で `Map` のまま扱う。
 * @param {PhpValue} value
 * @returns {unknown}
 */
export function toJsonValue(value) {
	if (value instanceof Map) {
		return Object.fromEntries([...value].map(([key, v]) => [key, toJsonValue(v)]));
	}
	if (Array.isArray(value)) {
		return value.map((v) => toJsonValue(v));
	}
	if (value !== null && typeof value === 'object') {
		return value.constant;
	}
	return value;
}

/**
 * PHP の文字列リテラルの中身を値にする。
 * 単一引用符は `\\` と `\'` だけをエスケープとして解釈する（それ以外の `\` はそのまま）。
 * 二重引用符は変数の展開（`$`）と `\n` などの解釈があるので、`\\` と `\"` 以外は解釈せず例外にする。
 * @param {string | undefined} single 単一引用符の中身
 * @param {string | undefined} double 二重引用符の中身
 * @returns {string}
 */
function unquote(single, double) {
	if (single !== undefined) {
		return single.replaceAll(/\\(['\\])/g, '$1');
	}
	const body = double ?? '';
	if (/\$|\\[^"\\]/.test(body)) {
		throw new Error(`unsupported PHP double-quoted string: "${body.slice(0, 40)}"`);
	}
	return body.replaceAll(/\\(["\\])/g, '$1');
}
