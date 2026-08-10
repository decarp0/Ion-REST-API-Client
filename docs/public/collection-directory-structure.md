# Collection directory structure

A Collection is a portable directory containing one manifest, one JSON file
per Request, and zero or more Environment files:

```text
payments/
├── collection.json
├── requests/
│   └── payments/
│       └── orders/
│           └── list-orders.json
└── environments/
    └── local.json
```

The directory name is not significant. Collections can also be imported as a
ZIP archive. In the Tauri desktop application, opening a native Collection
folder enables edits to be written back to these files. Browser imports are
read-only until the Collection is exported.

## Complete small example

`collection.json` stores Collection metadata, the Section tree, Request file
paths, and the Environment data associated with the Collection:

```json
{
  "schemaVersion": "1.0",
  "id": "payments",
  "name": "Payments",
  "requests": [
    {
      "id": "list-orders",
      "file": "requests/payments/orders/list-orders.json"
    }
  ],
  "sections": [
    {
      "name": "Orders",
      "service": "payments",
      "domain": "orders"
    }
  ],
  "environments": [
    {
      "schemaVersion": "1.0",
      "name": "local",
      "stage": "local",
      "variables": {
        "baseUrl": "http://localhost:8080"
      }
    }
  ]
}
```

`requests/payments/orders/list-orders.json` contains the complete Request
definition:

```json
{
  "id": "list-orders",
  "name": "List orders",
  "service": "payments",
  "domain": "orders",
  "method": "GET",
  "path": "{{baseUrl}}/orders/{customerId}",
  "pathParameters": [
    {
      "name": "customerId",
      "required": false,
      "active": true,
      "value": "customer-123"
    }
  ],
  "body": {
    "type": "none"
  },
  "authentication": {
    "mode": "none"
  }
}
```

`environments/local.json` contains the same Environment as a standalone file
so it can be selected, edited, and shared independently:

```json
{
  "schemaVersion": "1.0",
  "name": "local",
  "stage": "local",
  "variables": {
    "baseUrl": "http://localhost:8080"
  }
}
```

Environment variables are persisted as nested JSON objects. For example,
`evra.baseUrl` is stored as `{ "evra": { "baseUrl": "..." } }`. The client
flattens that structure only in memory for dotted-path lookup such as
`{{evra.baseUrl}}`; it writes the nested structure back when saving.

Request filenames are based on the Request name after filesystem-safe
normalization. The stable Request `id` remains the identity used by the
manifest and by the application. Sections are represented in
`collection.json`; empty Sections may also have an empty directory under
`requests/` when saved by the desktop application.

## Directory rules

- `collection.json` is required. It is the manifest and is authoritative for
  which Request files belong to the Collection.
- The manifest `schemaVersion`, `id`, `name`, and `requests` fields are
  required. Schema versions must use the supported `1.x` format.
- Every manifest Request entry requires a unique `id` and a safe relative
  `file` path. Absolute paths, empty path segments, and `..` path segments are
  rejected.
- Each Request file must be valid JSON, and its `id` must exactly match the
  manifest entry that points to it. Missing or malformed files reject the
  import instead of partially loading the Collection.
- Request files are stored below `requests/`. Their normal path is
  `requests/<service>/<domain>/<resource>/<folder>/<name>.json`; optional
  classification segments and `folder` are omitted when absent.
- Path segments are trimmed and characters outside `A-Z`, `a-z`, `0-9`, `.`,
  `_`, and `-` are replaced with `-`. Empty segments use a safe fallback.
  Duplicate generated paths receive an ID-based suffix.
- Sections are metadata in the manifest. Their optional `service`, `domain`,
  and `resource` values describe their tree location; a Section does not
  define Request identity.
- Environment files are stored below `environments/` and use normalized
  Environment names as filenames. Environment files contain variables and
  metadata only, never Request definitions.
- Environment stages are limited to `local`, `dev`, and `int`. Do not store
  production credentials or secret values in a shared Collection.
- JSON Request bodies must remain valid JSON. Runtime substitution in bodies
  uses explicit `{{variable}}` references; ordinary JSON braces are literal.
  URL path templates may additionally use single-brace path parameters such as
  `{customerId}`.
- Authentication metadata is declarative. The current client executes
  `none` and bearer authentication; unsupported modes remain in the schema so
  they can be reported without silently changing the Request.
- Native desktop saves update the individual Request or Environment file and
  then the manifest. Browser imports are in-memory until the Collection is
  exported.

Changes should preserve stable Request IDs and update the manifest whenever a
Request path, Section, or Environment file changes.

## Converting a Bruno collection

The repository includes a standard-library Python converter:

```bash
python3 scripts/bruno_to_collection.py /path/to/bruno /path/to/output-collection
```

The converter:

- maps Bruno directory levels to `service`, `domain`, `resource`, and `folder`
- converts HTTP method blocks, URLs, headers, JSON bodies, assertions, and docs
- converts `environments/*.bru` files into standalone Environment JSON files
- stores dotted Bruno variables as nested JSON objects
- resolves references between Bruno environment variables where possible
- skips non-HTTP Bruno resources such as collection metadata

Bruno pre-request scripts and other executable scripts are not copied. Review
those Requests after conversion if their behavior affects authentication,
headers, or safety checks.
