PORT ?= 4173
PID_FILE := .kantokucho.pid
LOG_FILE := .kantokucho.log

.PHONY: run stop restart status validate build preview missing unverified import

node_modules: package.json package-lock.json
	npm ci
	@touch node_modules

run: node_modules
	node scripts/build.mjs
	@if [ -f "$(PID_FILE)" ] && kill -0 "$$(cat "$(PID_FILE)")" 2>/dev/null; then \
		echo "Website is already running at http://localhost:$(PORT)/"; \
	else \
		rm -f "$(PID_FILE)"; \
		nohup env PORT="$(PORT)" node scripts/serve.mjs > "$(LOG_FILE)" 2>&1 & \
		echo $$! > "$(PID_FILE)"; \
		sleep 1; \
		if kill -0 "$$(cat "$(PID_FILE)")" 2>/dev/null; then \
			echo "Website started at http://localhost:$(PORT)/"; \
		else \
			cat "$(LOG_FILE)"; \
			rm -f "$(PID_FILE)"; \
			exit 1; \
		fi; \
	fi

stop:
	@if [ -f "$(PID_FILE)" ]; then \
		pid="$$(cat "$(PID_FILE)")"; \
		if kill -0 "$$pid" 2>/dev/null; then \
			kill "$$pid"; \
			for i in 1 2 3 4 5; do \
				kill -0 "$$pid" 2>/dev/null || break; \
				sleep 1; \
			done; \
			if kill -0 "$$pid" 2>/dev/null; then kill -9 "$$pid"; fi; \
			echo "Website stopped."; \
		else \
			echo "Website is not running."; \
		fi; \
		rm -f "$(PID_FILE)"; \
	else \
		echo "Website is not running."; \
	fi

restart: stop run

status:
	@if [ -f "$(PID_FILE)" ] && kill -0 "$$(cat "$(PID_FILE)")" 2>/dev/null; then \
		echo "Website is running at http://localhost:$(PORT)/ (PID $$(cat "$(PID_FILE)"))"; \
	else \
		echo "Website is not running."; \
	fi

# 引数は ARGS で渡す（例：make import ARGS="kurosawa-akira --apply"）
validate: node_modules
	node scripts/validate.mjs

build: node_modules
	node scripts/build.mjs

# Artifact のプレビュー用。監督ページを上位170人に絞って dist-preview/ に出す（511ファイルまで）。人数は ARGS で変える
preview: node_modules
	PREVIEW=$(or $(ARGS),170) node scripts/build.mjs
	@echo "files: $$(find dist-preview -type f | wc -l)"

missing: node_modules
	@node scripts/missing.mjs $(ARGS)

unverified: node_modules
	@node scripts/import-wikidata.mjs --list $(ARGS)

import: node_modules
	node scripts/import-wikidata.mjs $(ARGS)
