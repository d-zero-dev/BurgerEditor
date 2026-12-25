#!/usr/bin/env bash
# Wraps a yarn command in the bge-vr Docker container so VR tests render
# pixel-identically to CI. Skips Docker when already inside a container.
#
# Usage: scripts/docker-yarn.sh test:unit
#        scripts/docker-yarn.sh test:vr --update
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if [ -f /.dockerenv ] || [ -n "${CI:-}" ] || [ -n "${SKIP_DOCKER:-}" ]; then
	exec yarn "$@"
fi

NODE_VERSION=$(node -p "require('./package.json').volta.node")

# The base image's Playwright version is part of the tag. The test runner looks
# for the browser build that matches the installed `playwright` package, and
# Renovate moves both together; a tag of the Node version alone keeps serving the
# old image after an update, and every browser project then fails to launch.
PLAYWRIGHT_VERSION=$(sed -n 's#^FROM mcr\.microsoft\.com/playwright:v\([0-9][0-9.]*\)-.*#\1#p' Dockerfile.vr)
if [ -z "$PLAYWRIGHT_VERSION" ]; then
	echo "Could not read the Playwright version from the FROM line of Dockerfile.vr" >&2
	exit 1
fi
IMAGE_TAG="bge-vr:node-${NODE_VERSION}-playwright-${PLAYWRIGHT_VERSION}"

if ! docker image inspect "$IMAGE_TAG" >/dev/null 2>&1; then
	echo "Building $IMAGE_TAG (NODE_VERSION=${NODE_VERSION})..." >&2
	docker build \
		--platform=linux/amd64 \
		--build-arg "NODE_VERSION=${NODE_VERSION}" \
		-f Dockerfile.vr \
		-t "$IMAGE_TAG" \
		.
fi

quoted_args=$(printf '%q ' "$@")

# -e BGE_NO_COMPILERはReact Compilerを無効化してこのスクリプト経由の
# Docker実行（yarn test:vr:docker等）を手元で試す場合のための転送。CI自体は
# この関数より前、12行目でCI環境変数を検知して素のyarnにexecするため、
# GitHub Actions上のtest-no-compilerジョブはここを経由しない
docker run --rm \
	-v "$REPO_ROOT":/work \
	-v bge-vr-node-modules:/work/node_modules \
	-v bge-vr-yarn-cache:/root/.yarn/berry/cache \
	-w /work \
	-e BGE_NO_COMPILER \
	"$IMAGE_TAG" \
	bash -lc "yarn install --immutable && yarn $quoted_args"
