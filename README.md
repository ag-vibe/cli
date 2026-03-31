# @ag-vibe/cli

CLI for the ag-vibe platform. Play with your memos, todos, and more right from the terminal!

## Usage

- Run via `npx`:

```bash
npx @ag-vibe/cli --help
```

- Common commands:

```bash
# Auth
npx @ag-vibe/cli auth login --token <token>

# Status
npx @ag-vibe/cli status

# Memo list
npx @ag-vibe/cli memo list --limit 20

# Create memo
npx @ag-vibe/cli memo create --content '{"text":"hello"}' --plain-text "hello" --tag demo

# Todo add
npx @ag-vibe/cli todo add "buy milk"

# Raw API
npx @ag-vibe/cli api /memos -X GET -i
```

## Configuration

Environment variables:

- `AGV_API_URL`: Base API URL (default `https://allinone.wibus.ren/api/v1`, use `http://localhost:2910/api/v1` for dev)
- `AGV_TIMEOUT_MS`: Request timeout in ms (default `15000`)
- `AGV_TOKEN`: Auth token override
- `AGV_OPENAPI_PATH`: Override OpenAPI spec path for command validation (default `specs/v1.yaml`)

Config file:

- `agv config set api-url <url>`
- `agv config set timeout <ms>`
- `agv config set token <token>`

## Completion

```bash
npx @ag-vibe/cli completion bash
npx @ag-vibe/cli completion zsh
npx @ag-vibe/cli completion fish
```

## Development

- Install dependencies:

```bash
vp install
```

- Run unit tests:

```bash
vp test
```

- Build the library:

```bash
vp pack
```
