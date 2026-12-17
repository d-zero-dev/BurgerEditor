import { describe, expect, test } from 'vitest';

import { expandPhp, parsePhpArrayAfter, toJsonValue } from './php.mjs';

const renderType = (name: string) => `[type:${name}]`;

describe('expandPhp', () => {
	test('文書コメントだけのヘッダーとその直後の改行を消す', () => {
		const source = '<?php\n/**\n * header\n */\n?>\n<p>a</p>\n';
		expect(expandPhp(source, { renderType })).toBe('<p>a</p>\n');
	});

	test('type() をタイプのテンプレートに展開する', () => {
		const source = "<div>\n\t<?php $this->BurgerEditor->type('image') ?>\n</div>";
		expect(expandPhp(source, { renderType })).toBe('<div>\n\t[type:image]</div>');
	});

	test('require(init.js) を init.js の中身にする', () => {
		const source = "<script>\n<?php require('init.js'); ?>\n</script>";
		expect(expandPhp(source, { renderType, initJs: 'BgE.x();' })).toBe(
			'<script>\nBgE.x();</script>',
		);
	});

	test('BcUtil::baseUrl() を baseUrl にする', () => {
		const source =
			'<img src="<?php echo \\BaserCore\\Utility\\BcUtil::baseUrl(); ?>files/a.png">';
		expect(expandPhp(source, { renderType, baseUrl: '/sub/' })).toBe(
			'<img src="/sub/files/a.png">',
		);
	});

	test.each([
		[true, '<a href="/a.png">'],
		[false, '<a >'],
	])('defaultImagePopup=%s のときの分岐', (defaultImagePopup, expected) => {
		const source =
			'<a <?php if (\\Cake\\Core\\Configure::read("Bge.defaultImagePopup")): ?>href="/a.png"<?php endif; ?>>';
		expect(expandPhp(source, { renderType, defaultImagePopup })).toBe(expected);
	});

	test.each([
		[true, '1'],
		[false, '0'],
	])('defaultImagePopup=%s のときの echo の三項演算子', (defaultImagePopup, expected) => {
		const source =
			'<a data-p="<?php echo \\Cake\\Core\\Configure::read("Bge.defaultImagePopup") ? \'1\' : \'0\' ?>">';
		expect(expandPhp(source, { renderType, defaultImagePopup })).toBe(
			`<a data-p="${expected}">`,
		);
	});

	test('echo の三項演算子は、末尾の ; があっても読める', () => {
		const source =
			"<?php echo \\Cake\\Core\\Configure::read(\"Bge.defaultImagePopup\") ? '1' : '0'; ?>";
		expect(expandPhp(source, { renderType, defaultImagePopup: true })).toBe('1');
	});

	test('Google Maps の API キーは、与えなければ付かない', () => {
		const source =
			'<img src="a<?php if ($googleMapsApiKey) { echo \'&amp;key=\' . $googleMapsApiKey; } ?>">';
		expect(expandPhp(source, { renderType })).toBe('<img src="a">');
		expect(expandPhp(source, { renderType, googleMapsApiKey: 'K' })).toBe(
			'<img src="a&amp;key=K">',
		);
	});

	test('use と $googleMapsApiKey の代入だけのブロックは消す', () => {
		const source =
			'<?php\n// c\nuse BcBurgerEditor\\Lib\\BurgerEditorUtil;\n\n$googleMapsApiKey = BurgerEditorUtil::getGoogleMapApiKey();\n?>\n<p></p>';
		expect(expandPhp(source, { renderType })).toBe('<p></p>');
	});

	test('ヘルパーの出力は差し込み位置にする', () => {
		const source = '<div><?php $this->BurgerEditor->panelArea(); ?></div>';
		expect(
			expandPhp(source, { renderType, renderSlot: (slot) => `<!--${slot}-->` }),
		).toBe('<div><!--panelArea--></div>');
		expect(() => expandPhp(source, { renderType })).toThrow(/renderSlot is not given/);
	});

	describe('free-setting の分岐', () => {
		const open =
			"<?php $bgeConfig = $this->BurgerEditor->getBgeConfig(); ?><?php if (isset($bgeConfig['blockClassOption']['free-setting'])): ?>";

		test('無ければ、中の PHP を解釈せずに読み飛ばす', () => {
			const source = `${open}<select><?php foreach($x as $c => $n): ?><?php endforeach; ?></select><?php endif; ?>a`;
			expect(expandPhp(source, { renderType, hasFreeSetting: false })).toBe('a');
		});

		test('あって、中が HTML だけなら出力する', () => {
			const source = `${open}<select></select><?php endif; ?>`;
			expect(expandPhp(source, { renderType, hasFreeSetting: true })).toBe(
				'<select></select>',
			);
		});

		test('あって、中に foreach があれば、解釈できないので例外', () => {
			const source = `${open}<select><?php foreach($x as $c => $n): ?><?php endforeach; ?></select><?php endif; ?>`;
			expect(() => expandPhp(source, { renderType, hasFreeSetting: true })).toThrow(
				/unknown PHP/,
			);
		});
	});

	test('読み飛ばしている中の未知の if も、endif と対にして数える', () => {
		const source =
			'<?php if (\\Cake\\Core\\Configure::read("Bge.defaultImagePopup")): ?>a<?php if ($x): ?>b<?php endif; ?>c<?php endif; ?>d';
		expect(expandPhp(source, { renderType, defaultImagePopup: false })).toBe('d');
	});

	test('if の無い endif は例外', () => {
		expect(() => expandPhp('<?php endif; ?>', { renderType })).toThrow(
			/endif without if/,
		);
	});

	test('require(init.js) で init.js が無ければ例外', () => {
		expect(() => expandPhp("<?php require('init.js'); ?>", { renderType })).toThrow(
			/init\.js is not given/,
		);
	});

	test('閉じタグ直後の改行は、\\r\\n でも 1 つ読み飛ばす', () => {
		expect(expandPhp('<?php /* c */ ?>\r\n<p>a</p>', { renderType })).toBe('<p>a</p>');
	});

	test('use と use ... as ... は読み飛ばす', () => {
		const source = '<?php use Foo\\Bar; use Foo\\Baz as Qux; ?>x';
		expect(expandPhp(source, { renderType })).toBe('x');
	});

	test('ignoredBlocks に一致するブロックだけ読み飛ばす', () => {
		const source = '<?php $a = array(); closedir($dh); ?>x';
		expect(expandPhp(source, { renderType, ignoredBlocks: [/^\$a = array\(\);/] })).toBe(
			'x',
		);
		expect(() => expandPhp(source, { renderType })).toThrow(/unknown PHP/);
	});

	test('知らない PHP は例外にする', () => {
		expect(() =>
			expandPhp('<?php echo time(); ?>', { renderType, file: 'a.php' }),
		).toThrow(/a\.php: unknown PHP/);
	});

	test('if の閉じ忘れは例外にする', () => {
		const source =
			'<?php if (\\Cake\\Core\\Configure::read("Bge.defaultImagePopup")): ?>x';
		expect(() => expandPhp(source, { renderType })).toThrow(/without endif/);
	});

	test('<?= は残さない', () => {
		expect(() => expandPhp('<?= 1 ?>', { renderType })).toThrow(/PHP tag remains/);
	});
});

describe('parsePhpArrayAfter', () => {
	test('true・false・null・数値（負数・小数）と、添字と連想の混在', () => {
		const value = parsePhpArrayAfter(
			"$a = [true, false, null, -1, 1.5, 'k' => 'v', 'w']",
			'$a = ',
		);
		expect(value).toBeInstanceOf(Map);
		expect([...(value as Map<string, unknown>)]).toEqual([
			['0', true],
			['1', false],
			['2', null],
			['3', -1],
			['4', 1.5],
			['k', 'v'],
			['5', 'w'],
		]);
	});

	test('対応しないキー（式）は例外', () => {
		expect(() => parsePhpArrayAfter("$a = [1 + 1 => 'x']", '$a = ')).toThrow();
	});

	test.each([
		[String.raw`'a\'b'`, "a'b"],
		[String.raw`'a\\b'`, String.raw`a\b`],
		// 単一引用符では、`\n` や `\"` はそのまま（PHP の仕様）
		[String.raw`'a\nb'`, String.raw`a\nb`],
		[String.raw`'a\"b'`, String.raw`a\"b`],
		[String.raw`"a\"b"`, 'a"b'],
	])('文字列リテラル %s の値', (literal, expected) => {
		expect(parsePhpArrayAfter(`$a = [${literal}]`, '$a = ')).toEqual([expected]);
	});

	test.each([[String.raw`"line\n"`], ['"hello $name"']])(
		'二重引用符の文字列で解釈できない記述は例外: %s',
		(literal) => {
			expect(() => parsePhpArrayAfter(`$a = [${literal}]`, '$a = ')).toThrow(
				/unsupported PHP double-quoted string/,
			);
		},
	);

	test('連想配列は挿入順を保つ', () => {
		const value = parsePhpArrayAfter(
			"$a = [\n\t'z' => 'Z', // c\n\t'a' => \"A<small>x</small>\",\n\t'' => 'empty',\n];",
			'$a = ',
		);
		expect(value).toBeInstanceOf(Map);
		expect([...(value as Map<string, string>)]).toEqual([
			['z', 'Z'],
			['a', 'A<small>x</small>'],
			['', 'empty'],
		]);
	});

	test('入れ子・真偽値・数値・定数・添字配列', () => {
		const value = parsePhpArrayAfter(
			"'Bge' => ['a' => true, 'n' => 2400, 'list' => ['gif'], 'q' => [IMAGETYPE_JPEG => 90]]",
			"'Bge' => ",
		);
		expect(toJsonValue(value)).toEqual({
			a: true,
			n: 2400,
			list: ['gif'],
			q: { IMAGETYPE_JPEG: 90 },
		});
	});

	test('Foo::class . ... のような式は例外にする', () => {
		expect(() => parsePhpArrayAfter("$a = ['x' => Foo::class . '::y']", '$a = ')).toThrow(
			/unsupported PHP expression/,
		);
	});

	test('開始位置が無ければ例外にする', () => {
		expect(() => parsePhpArrayAfter('$b = []', '$a = ')).toThrow(/is not found/);
	});
});
