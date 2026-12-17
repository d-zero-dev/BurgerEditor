/**
 * baserCMS の BurgerEditor コントローラー（画像・ファイルの一覧／アップロード／削除）の代役。
 *
 * 管理画面の client は、一覧と削除を `$.ajax`、アップロードを `XMLHttpRequest` で呼ぶ。
 * ここでは、その URL に来た要求だけにメモリ上の一覧で答える。応答の形と、一覧の並び（`fileId` の降順、
 * 画像は先頭に「画像無し」）、ページ分割、検索、選択済みファイルのページへの移動は
 * `BurgerEditorController`（`img_list`・`img_upload`・`img_delete`・`file_list`・`file_upload`）と
 * `BurgerEditorService::getFileListWithPagination` に合わせてある。
 * @module
 */

/** client が呼ぶ API の URL。`#bge-config` の `api` にそのまま渡す */
export const API_URLS = {
	imgList: '/__bge-fake/img_list',
	imgUpload: '/__bge-fake/img_upload',
	imgDelete: '/__bge-fake/img_delete',
	fileList: '/__bge-fake/file_list',
	fileUpload: '/__bge-fake/file_upload',
	fileDelete: '/__bge-fake/file_delete',
} as const;

/** CSRF トークンの取得先（`FileUploader` が `$.bcUtil.baseUrl` に続けて呼ぶ） */
export const TOKEN_URL = '/baser-core/bc_form/get_token';

/** 画像一覧と他のファイル一覧の 1 ページの件数 */
const PER_PAGE = 10;

/** 「画像無し」の画像 */
const NO_IMAGE_URL = '/files/bgeditor/bg-noimage.gif';

/** 一覧の 1 件（`IUploadFileInfo` と同じ形） */
export interface FakeFile {
	url: string;
	fileId: string;
	fileid: string;
	name: string;
	filetime: string;
	size: number;
	original: number;
	thumb: number;
}

interface Pagination {
	pageMaxNumber: number;
	currentPageNumber: number;
	selectedFileId: string | null;
}

/** 一覧 API の応答 */
export interface ListResponse {
	error: boolean;
	data: FakeFile[];
	pagination: Pagination;
}

/** 要求を表す最小の形 */
export interface FakeRequest {
	method: string;
	/** クエリ文字列を含みうる URL */
	url: string;
	/** `POST` の本文のうち、削除で使う `file` */
	data?: { file?: string };
	/** アップロードされたファイル */
	file?: File;
}

/** 応答を表す最小の形 */
export interface FakeResponse {
	status: number;
	body: string;
}

/**
 * ID の降順に並べて、1 ページ分を切り出す（`getFileListWithPagination`）。
 * @param fileList 並べ済みの一覧
 * @param targetPage ページ番号。`null` なら選択済みのページ（初期表示）
 * @param selectedFileId 選択済みのファイル ID
 */
function paginate(
	fileList: FakeFile[],
	targetPage: number | null,
	selectedFileId: string | null,
): ListResponse {
	let startIndex = 0;
	let currentPage = 1;

	if (targetPage === null && selectedFileId) {
		for (const [index, file] of fileList.entries()) {
			if (file.fileId === selectedFileId) {
				currentPage = Math.floor(index / PER_PAGE) + 1;
				startIndex = (currentPage - 1) * PER_PAGE;
			}
		}
	} else if (targetPage !== null && targetPage >= 1) {
		startIndex = (targetPage - 1) * PER_PAGE;
		if (fileList.length <= startIndex) {
			startIndex = 0;
			currentPage = 1;
		} else {
			currentPage = targetPage;
		}
	}

	return {
		error: false,
		data: fileList.slice(startIndex, startIndex + PER_PAGE),
		pagination: {
			// PHP の `intdiv(count - 1, 10) + 1`（0 件でも 1 ページ。切り捨ては 0 方向なので `Math.trunc`）
			pageMaxNumber: Math.trunc((fileList.length - 1) / PER_PAGE) + 1,
			currentPageNumber: currentPage,
			selectedFileId,
		},
	};
}

/**
 *
 * @param path
 */
function basename(path: string) {
	return path.split('/').pop() ?? '';
}

/**
 *
 * @param date
 */
function formatTime(date: Date) {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface FakeBackendOptions {
	/** 初期の画像（`fileId` は昇順に振る） */
	images: ReadonlyArray<{ name: string; url: string; size: number }>;
	/** 初期のファイル */
	files: ReadonlyArray<{ name: string; url: string; size: number }>;
	/** アップロードされたファイルの URL を作る（既定は `URL.createObjectURL`） */
	createUrl?: (file: File) => string;
	/** 現在時刻 */
	now?: () => Date;
}

/**
 * 画像とファイルの一覧を持つ偽のバックエンドを作る。
 * @param options
 */
export function createFakeBackend(options: FakeBackendOptions) {
	const createUrl = options.createUrl ?? ((file: File) => URL.createObjectURL(file));
	const now = options.now ?? (() => new Date());
	/** 画像とファイルで別々に振る（実物は時刻から作るが、ここでは連番） */
	const nextIds = { image: 1, file: 1 };

	const toFile = (
		kind: 'image' | 'file',
		item: { name: string; url: string; size: number },
	): FakeFile => {
		const fileId = String(nextIds[kind]++);
		return {
			url: item.url,
			fileId,
			fileid: fileId,
			name: item.name,
			filetime: formatTime(now()),
			size: item.size,
			original: 0,
			thumb: 0,
		};
	};

	let images = options.images.map((item) => toFile('image', item));
	let files = options.files.map((item) => toFile('file', item));

	const noImage = (): FakeFile => ({
		url: NO_IMAGE_URL,
		fileId: '',
		fileid: '',
		name: '画像無し',
		filetime: '',
		size: 0,
		original: 0,
		thumb: 0,
	});

	const sorted = (list: FakeFile[]) =>
		list.toSorted((a, b) => Number(b.fileId) - Number(a.fileId));

	const list = (kind: 'image' | 'file', url: URL): ListResponse => {
		const source = kind === 'image' ? images : files;
		const word = url.searchParams.get('word') || null;
		const page = Number(url.searchParams.get('page')) || null;
		const selected = url.searchParams.get('selected') || null;

		const matched = source.filter(
			(file) => word === null || file.fileId.includes(word) || file.name.includes(word),
		);
		const selectedFileId = selected
			? (matched.find((file) => basename(file.url) === basename(selected))?.fileId ??
				null)
			: null;

		const ordered = sorted(matched);
		return paginate(
			kind === 'image' ? [noImage(), ...ordered] : ordered,
			page,
			selectedFileId,
		);
	};

	const upload = (kind: 'image' | 'file', file: File | undefined): ListResponse => {
		if (!file) {
			return { error: true, data: [], pagination: paginate([], null, null).pagination };
		}
		const item = toFile(kind, { name: file.name, url: createUrl(file), size: file.size });
		if (kind === 'image') {
			images = [...images, item];
			// アップロード後は、アップロードされたファイルを選択済みとする（先頭は画像無し）
			return paginate([noImage(), ...sorted(images)], null, item.fileId);
		}
		files = [...files, item];
		return paginate(sorted(files), null, item.fileId);
	};

	const remove = (kind: 'image' | 'file', path: string | undefined) => {
		const source = kind === 'image' ? images : files;
		const target =
			path === undefined || path === ''
				? undefined
				: source.find((file) => basename(file.url) === basename(path));
		if (!target) {
			return '0';
		}
		if (kind === 'image') {
			images = images.filter((file) => file !== target);
		} else {
			files = files.filter((file) => file !== target);
		}
		return '1';
	};

	const json = (value: unknown): FakeResponse => ({
		status: 200,
		body: JSON.stringify(value),
	});

	const origin = 'http://localhost';
	const parse = (href: string) => {
		let url: URL;
		try {
			url = new URL(href, origin);
		} catch {
			// URL として読めないものは、このバックエンドの対象ではない
			return;
		}
		// 絶対 URL（他のオリジン）は対象外。client は相対 URL でしか呼ばない
		if (url.origin !== origin || /^[a-z][\d+.a-z-]*:|^\/\//i.test(href)) {
			return;
		}
		return url;
	};
	const paths = new Set<string>([TOKEN_URL, ...Object.values(API_URLS)]);

	return {
		/**
		 * このバックエンドが答える URL か
		 * @param href
		 */
		handles(href: string) {
			const url = parse(href);
			return url !== undefined && paths.has(url.pathname);
		},

		/**
		 * 要求に答える。このバックエンドの URL でなければ `undefined`
		 * @param request
		 */
		handle(request: FakeRequest): FakeResponse | undefined {
			const url = parse(request.url);
			if (!url) {
				return undefined;
			}
			switch (url.pathname) {
				case TOKEN_URL: {
					return { status: 200, body: 'fake-csrf-token' };
				}
				case API_URLS.imgList: {
					return json(list('image', url));
				}
				case API_URLS.fileList: {
					return json(list('file', url));
				}
				case API_URLS.imgUpload: {
					return json(upload('image', request.file));
				}
				case API_URLS.fileUpload: {
					return json(upload('file', request.file));
				}
				case API_URLS.imgDelete: {
					return { status: 200, body: remove('image', request.data?.file) };
				}
				case API_URLS.fileDelete: {
					return { status: 200, body: remove('file', request.data?.file) };
				}
				default: {
					return undefined;
				}
			}
		},
	};
}

export type FakeBackend = ReturnType<typeof createFakeBackend>;
