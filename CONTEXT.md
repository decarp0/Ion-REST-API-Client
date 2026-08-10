# Standalone REST Client

This context defines the language for a standalone desktop client used by API developers and service integrators to explore and send requests to any permitted HTTP environment. The application is client-neutral and is not bound to any other service repository.

## Language

**Collection**:
A reusable, file-backed set of request definitions and request-facing metadata, independent of runtime environment values. Its manifest and individual Request files form the same tree the client displays.
_Avoid_: Workspace, project, environment bundle

**Environment**:
A named set of non-secret runtime values that supplies variables when a request is sent, independent of any Collection. It may combine a shareable base layer with a user-local override layer whose values take precedence and remain outside the shared file.
_Avoid_: Target, workspace, configuration bundle

**Request**:
An executable definition in a Collection that describes one HTTP operation, including its method, path template, parameters, headers, body, and request-facing metadata.
_Avoid_: Endpoint, call, command

**Service**, **Domain**, and **Resource**:
Classification metadata used to organize Requests in the default tree; these classifications are not required to be user-defined folders and do not determine Request identity.
_Avoid_: Mandatory folder hierarchy

**Secret reference**:
Environment metadata indicating that a runtime value is needed without containing the secret material itself.
_Avoid_: Secret, credential, token

**Unresolved variable**:
A variable referenced by a Request that cannot be supplied by the selected Environment layers; the Request is not sendable until it resolves.
_Avoid_: Missing config, blank value

**Risk classification**:
Explicit Collection metadata describing the potential impact of executing a Request; high-risk Requests require deliberate confirmation before sending.
_Avoid_: HTTP-method safety, warning-only label

**Execution**:
A transient attempt to send a resolved Request to its target and inspect the resulting status, headers, body, and duration; executions are not persisted in Phase 1.
_Avoid_: Request history, run record

**Import**:
A validated loading of a Collection or Environment resource that replaces no active state unless the complete resource is valid.
_Avoid_: Best-effort load, partial import

**Reload**:
A revalidation of an already imported resource after its source changes; a failed Reload preserves the last valid active resource and reports the failure.
_Avoid_: Partial refresh, hot replacement

**Environment stage**:
Metadata identifying an Environment as local, dev, or int; production-marked Environments are outside Phase 1 and cannot be activated.
_Avoid_: Deployment, runtime profile

**JSON body**:
The structured request payload supported by Phase 1 for a Request; Requests may also explicitly have no body, while other body encodings are future extensions.
_Avoid_: Arbitrary payload, form body

**Request ID**:
A stable identifier unique within a Collection that names a Request independently of its display name, folder, HTTP method, or path.
_Avoid_: Method-path key, display-name key

**Active selection**:
The independently chosen Collection and Environment used by the client; only their local source references and selection metadata may persist across launches in Phase 1.
_Avoid_: Workspace snapshot, persisted session

**Authentication requirement**:
Declarative Collection metadata stating which authentication mechanism a Request needs, without storing credentials or implementing request scripts; unsupported or incomplete requirements block sending.
_Avoid_: Auth secret, embedded credential, request script

**Collection edit**:
A user change to a Request held in memory until the user explicitly saves or exports the Collection; it does not alter the active Environment.
_Avoid_: Environment override, auto-save

**Request search**:
Search over Request identity, HTTP metadata, classifications, and documentation, excluding Environment values and other runtime data.
_Avoid_: Global text search, environment search

**Cookie**:
A server-provided piece of HTTP state identified by a name and scoped by origin rules such as domain, path, expiry, and Secure; Cookies may be sent automatically on later matching Requests.
_Avoid_: Header-only value, Environment variable, persisted credential

**Cookie jar**:
The session-owned collection of Cookies associated with one active Collection and Environment context; it is updated by Executions and consulted before sending a Request.
_Avoid_: Global browser cookie store, shared Environment value

**Cookie manager**:
The app-level view used to inspect, reveal, edit, delete, or clear Cookies in the active Cookie jar; values are masked by default.
_Avoid_: Request history, response header viewer

**Secret variable**:
An Environment variable explicitly marked as sensitive whose value is supplied at runtime from secure local storage rather than shared Environment content.
_Avoid_: Production credential, secret reference alone, masked display

**Secret reference**:
The non-sensitive identity of a Secret variable, consisting of its Collection, Environment, and variable name; it can be shared without exposing the value.
_Avoid_: Encrypted secret payload, Environment value

**Secure secret store**:
The operating system-provided protected storage used for Secret variable values; it is local to the user and not portable with a Collection or Environment export.
_Avoid_: Environment file, browser localStorage, plaintext cache
