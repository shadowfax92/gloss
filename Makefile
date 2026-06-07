PREFIX  ?= $(HOME)/bin
VERSION ?= 0.1.0

.PHONY: build install web web-deps web-dev completions clean fmt vet test test-go test-web

# web-deps installs node modules; web builds the Vite SPA into web/dist.
web-deps:
	cd web && npm install

web: web-deps
	cd web && npm run build
	touch web/dist/.gitkeep

web-dev: web-deps
	cd web && npm run dev

build: web
	go build -ldflags "-X gloss/cmd.Version=$(VERSION)" -o gloss .

install: build
	mkdir -p $(PREFIX)
	cp gloss $(PREFIX)/gloss
	codesign --force --sign - $(PREFIX)/gloss
	@echo "Installed gloss to $(PREFIX)/gloss"

completions: install
	mkdir -p $(HOME)/.config/fish/completions
	$(PREFIX)/gloss completion fish > $(HOME)/.config/fish/completions/gloss.fish

test-go:
	go test ./...

test-web: web-deps
	cd web && npm test

test: test-go test-web

fmt:
	gofmt -w .

vet:
	go vet ./...

clean:
	rm -f gloss
