import type { AgentAuth } from './agent/auth.js';
import type { AgentDeps } from './agent/env.js';
import type { AppContext } from './app-context.js';
import type { ResolverState } from './model/virtual-path-resolver.js';
import type { LocalServerConfig } from './types.js';

import path from 'node:path';

import { resolveCarouselPatterns } from '@burger-editor/blocks';
import { Hono } from 'hono';

import { hostGuard } from './agent/host-guard.js';
import { createAgentRoutes } from './agent/route.js';
import { HEALTH_CHECK_END_POINT } from './constants.js';
import { defaultConfig } from './model/default-config.js';
import {
	createResolverStateStore,
	type ResolverStateStore,
} from './resolver-state-store.js';
import { createContentApi } from './routes/content-api.js';
import { createFileApi } from './routes/file-api.js';
import { createPageRoutes } from './routes/pages.js';
import { requireAuth } from './routes/require-auth.js';
import { assetsFallback, mountAppAssets, mountMediaDirs } from './routes/static.js';
import { tokenLogin } from './routes/token-login.js';
import { createWsRoutes } from './routes/ws.js';

const defaultClientDir = path.resolve(import.meta.dirname, '..', 'dist');
const defaultStyleDir = path.resolve(import.meta.dirname, '..', 'style');

export interface CreateAppOptions {
	readonly config: LocalServerConfig;
	/** Pre-loaded resolver state. `null`/omitted when `virtualTree.enabled` is `false`. */
	readonly resolverState?: ResolverState | null;
	/**
	 * The store to read and write through, when something outside the app has to
	 * share its lock (the file watcher). `resolverState` is ignored then.
	 */
	readonly store?: ResolverStateStore;
	/** `null`/omitted (agent.enabled: false) mounts the agent/WS sub-apps in a 404-everything state. */
	readonly agent?: AgentDeps | null;
	/**
	 * Credential gate for a non-loopback bind. Independent of `agent` so the
	 * pages and `/api/content` / `/api/file` stay protected even when
	 * `agent.enabled` is `false`. Falls back to `agent.auth` when omitted;
	 * `null` (both omitted) leaves every route open, as on a loopback bind.
	 */
	readonly auth?: AgentAuth | null;
	/**
	 * Where the built client assets are read from. Defaults to the package's
	 * own `dist`/`style` directories; overridable so a spec can point at a
	 * fixture directory instead of requiring a `vite build` first.
	 */
	readonly assetDirs?: { readonly clientDir?: string; readonly styleDir?: string };
}

/**
 * Build the complete local-CMS Hono app without binding a socket. Pass it to
 * {@link import('./create-local-server.js').createLocalServer} for
 * production, or drive it directly with `app.request()` / `testClient(app)`
 * in specs — nothing here starts a server or opens a port.
 *
 * Route registration order matters: media directories are mounted before the
 * page routes (an uploaded `/files/x.html` must be served as a static file,
 * not fall through to the page renderer), `/api/agent` and `/ws` are
 * `.route()`d before the trailing asset catch-all (whose `/:file{.+$}}`-style
 * fallthrough would otherwise shadow them), and the catch-all itself is the
 * very last thing registered.
 *
 * Three app-wide middlewares run before any route, in this order: `hostGuard`
 * (DNS-rebinding defence), `tokenLogin` (`?token=` → cookie), and
 * `requireAuth` (cookie-or-bearer on a non-loopback bind). They cover media
 * directories, static assets, pages, `/api/content` and `/api/file` alike.
 * @param options
 * @example
 * const app = createApp({ config, resolverState: null });
 * const res = await app.request('/api/health');
 */
export function createApp(options: CreateAppOptions) {
	const { config } = options;
	const store = options.store ?? createResolverStateStore(options.resolverState ?? null);
	const agent = options.agent ?? null;
	const ctx: AppContext = { config, store, agent };
	// Resolved once here, so a patterns list that cannot be used fails when the
	// server starts and not on every request for the editor's config
	const browserConfig = toBrowserConfig(config);
	const assetDirs = {
		clientDir: defaultClientDir,
		styleDir: defaultStyleDir,
		...options.assetDirs,
	};

	const auth = options.auth ?? agent?.auth ?? null;
	const app = new Hono()
		.use('*', hostGuard(config.host))
		.use('*', tokenLogin(auth))
		.use('*', requireAuth(auth));
	mountMediaDirs(app, config);
	mountAppAssets(app, assetDirs);

	const routes = app
		.get('/config.json', (c) => c.json(browserConfig))
		.get(HEALTH_CHECK_END_POINT, (c) => c.json({ status: 'ok', timestamp: Date.now() }))
		.route('/api', createContentApi(ctx))
		.route('/api/file', createFileApi(config))
		.route('/api/agent', createAgentRoutes(config, store, agent))
		.route('/ws', createWsRoutes(config, agent))
		.route('/', createPageRoutes(ctx));

	// Statement, not a chain link — GET-only like the handlers it replaces,
	// and keeping it off the chain keeps its string-typed catch-all path out
	// of AppType (nothing calls it through `hc`).
	routes.get('*', assetsFallback(config.assetsRoot));
	routes.notFound((c) => c.text('Not Found', 404));

	return routes;
}

export type AppType = ReturnType<typeof createApp>;

/**
 * The config the browser editor builds its engine from. It is the project config
 * as `resolveConfig()` made it, except `itemOptions.carousel.patterns`, which is
 * sent as the resolved list (`name`, `label`, `useProps`). A pattern's `module`
 * is a server path or a function: neither is the editor's to read, and a path
 * must not leave the server. Only the keys listed here are sent.
 * @param config - The resolved project config
 * @example
 * ```ts
 * const body = toBrowserConfig(config); // JSON for GET /config.json
 * ```
 */
function toBrowserConfig(config: LocalServerConfig) {
	const merged = { ...defaultConfig, ...config };
	const { itemOptions } = config;
	if (!itemOptions) {
		return merged;
	}
	// An allow-list, not a spread: a key added under `itemOptions` later reaches the
	// browser only when it is listed here
	const patterns = itemOptions.carousel?.patterns;
	return {
		...merged,
		itemOptions: {
			...(itemOptions.carousel && {
				carousel:
					patterns === undefined
						? {}
						: { patterns: resolveCarouselPatterns(patterns).patterns },
			}),
		},
	};
}
