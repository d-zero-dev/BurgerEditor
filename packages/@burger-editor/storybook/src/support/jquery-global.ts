/**
 * jQuery をグローバルに置く。管理画面の client は `$` をグローバルから読み、jQuery UI の UMD も
 * グローバルの jQuery に拡張を足すので、jQuery UI より先に評価されるよう別のモジュールに分けてある。
 */
import jQuery from 'jquery';

const target = globalThis as unknown as { $: JQueryStatic; jQuery: JQueryStatic };
target.$ = jQuery;
target.jQuery = jQuery;
