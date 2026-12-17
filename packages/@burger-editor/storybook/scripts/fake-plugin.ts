/**
 * 小さな偽の baserCMS プラグインの Addon・設定・テンプレート（`plugins/bc-burger-editor/` の中身の相対パス）
 */

const header = '<?php\n/**\n * header\n */\n';

/**
 * @returns {Record<string, string>}
 */
export function fakePluginFiles(): Record<string, string> {
	return {
		'config/setting.php':
			"<?php\n$config = [\n\t'Bge' => [\n\t\t'defaultImagePopup' => true,\n\t\t'uploadImageSize' => ['imgSizeWidthMax' => 2400],\n\t\t'quality' => [IMAGETYPE_JPEG => 90],\n\t],\n];",
		'Addon/type/image/version.php': `${header}?>\n<?php\n$version = "2.24.0";`,
		'Addon/type/image/value.php':
			'<a <?php if (\\Cake\\Core\\Configure::read("Bge.defaultImagePopup")): ?>href="<?php echo \\BaserCore\\Utility\\BcUtil::baseUrl(); ?>files/a.png"<?php endif; ?>></a>',
		'Addon/type/image/input.php': `${header}?>\n<input name="bge-path">\n`,
		'Addon/type/image/init.php': `${header}?>\n<script>\n<?php require('init.js'); ?>\n</script>\n`,
		'Addon/type/image/init.js': "BgE.registerTypeModule('Image', {});\n",
		'Addon/type/ckeditor/value.php': '<div data-bge="ckeditor"></div>',
		'Addon/type/ckeditor/input.php': '<textarea name="bge-ckeditor"></textarea>',
		'Addon/block/image-text2/index.php': `${header}?>\n<div class="bgt-grid">\n\t<?php $this->BurgerEditor->type('image') ?>\n\t<?php $this->BurgerEditor->type('ckeditor') ?>\n</div>\n`,
		'Addon/block/image-text2/panel.svg': '<svg></svg>',
		'Addon/block/hr/index.php': '<hr>',
		'Addon/block/hr/panel.svg': '<svg id="hr"></svg>',
		'templates/cell/BurgerEditor/display.php':
			'<?php\n/**\n * @var array $addonDir\n */\n\n// c\n$blockList = array();\nforeach($addonDir as $path) {\n\t$x = 1;\n\tclosedir($dh);\n\t}\n}\n?>\n<div id="DefaultBlock" hidden><?php $this->BurgerEditor->defaultBlock($blockList); ?></div>\n<?php $bgeConfig = $this->BurgerEditor->getBgeConfig(); ?>\n<?php if (isset($bgeConfig[\'blockClassOption\'][\'free-setting\'])): ?>\n<select></select>\n<?php endif; ?>\n<div id="PanelArea"><?php $this->BurgerEditor->panelArea(); ?></div>\n',
		'Addon/block/category.php':
			"<?php\n$bgCategory = [\n\t'画像+テキスト' => [\n\t\t'image-text2' => '画像2列<small>テキスト付</small>',\n\t],\n\t'その他' => [\n\t\t'hr' => '区切り線'\n\t]\n];",
		'Addon/block/option.php':
			'<?php\n$bgBlockConfig = [\n\t// c\n\t\'margin-bottom\' => [\n\t\t"bgb-opt--mb-large" => "広い",\n\t\t"" => "標準",\n\t],\n];',
	};
}
