# markdown-link-audit

Find missing local Markdown link targets and paths escaping a documentation root.

Check links in a documentation bundle before publishing it.

## Run

Requires Node.js 22 or newer. No dependencies, installation, account, or network access required.

```sh
node cli.mjs example.json
# Or pipe a JSON request to stdin:
node cli.mjs < example.json
node --test
```

## Input

files maps relative POSIX file paths to text. Markdown files ending .md are checked. Other file entries establish available targets.

```json
{
  "files": {
    "README.md": "[ok](docs/a.md) [bad](missing.md)",
    "docs/a.md": "[escape](../../x)"
  }
}
```

## Output

```json
[
  {
    "file": "README.md",
    "target": "missing.md",
    "reason": "missing file"
  },
  {
    "file": "docs/a.md",
    "target": "../../x",
    "reason": "outside root"
  }
]
```

List of {file, target, reason} issues for missing files, invalid URL encoding, or root escape.

## Library

```js
import { run } from "./index.mjs";
const result = await run({
  files: {
    "README.md": "[ok](docs/a.md) [bad](missing.md)",
    "docs/a.md": "[escape](../../x)",
  },
});
```

The CLI accepts a UTF-8 JSON file path as its only argument, or reads JSON from standard input. It writes JSON to stdout. Invalid input produces an error on stderr and exit code 1. It does not modify input files.

## Scope and limits

Checks inline links and images, including angle-bracket destinations. Skips fenced code, external schemes, and same-page anchors. Reference-style links and heading anchors are outside scope.

Version 0.1.0 is an initial implementation. Review results before using them in a production workflow.

## Development

Run `node --test` after changes. Tests cover examples, edge cases, invalid input, and the CLI protocol. Contributions should include a reproducible example and a regression test.

## License

MIT. See [LICENSE](LICENSE).
