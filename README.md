# n8n-nodes-renderspace

![Renderspace](https://www.renderspace.ai)

Turn a job-site photo into a photorealistic design concept in about 30 seconds — inside your n8n workflows.

[Renderspace](https://renderspace.ai) is an AI rendering platform and API for the trades that sell design: pool builders, landscape and outdoor-living contractors, remodelers and home builders, and interior designers. Clients struggle to picture a finished project from plans and samples, and that hesitation loses bids. This community node lets you send a photo of the actual job site plus a plain-language brief to the Renderspace API from any n8n workflow, and get back a finished-looking design concept.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

In n8n, go to **Settings → Community Nodes → Install** and enter:

```
n8n-nodes-renderspace
```

Verified community nodes can also be installed directly from the node panel in n8n Cloud once this package completes verification.

## Credentials

The node talks to the Renderspace API (`https://www.renderspace.ai/api/v1`) with an API key.

1. Sign in to a Renderspace **Professional** or **Business** account (API access is included on those plans).
2. Go to **Profile → API Keys** and create a key. Keys look like `rs_live_…`.
3. In n8n, create a **Renderspace API** credential and paste the key. It is sent as an `Authorization: Bearer <key>` header.
4. Use **Test** on the credential — it calls `GET /credits` and succeeds when the key is valid.

Rate limit: 60 requests/minute per API key. Each successful render costs **2 credits**; failed validation or auth errors do not charge.

Full API documentation: https://www.renderspace.ai/developers · OpenAPI spec: https://www.renderspace.ai/openapi/v1.yaml

## Operations

### Render

- **Create** — Create a render from a job-site photo.
  - *Space Type* (required): `landscape`, `exterior`, or `interior`.
  - *Image URL* (required): a publicly reachable URL of the site photo.
  - *Instruction*: a natural-language design brief, e.g. "Modern backyard with a linear pool, warm evening lighting, and tropical planting".
  - *Additional Fields*: a full *Prompt* override, *Realism* (0–100), *Options (JSON)* for structured options, and an *Idempotency Key* so a retried create returns the prior render instead of charging again.
  - Returns the render object: `id`, `status` (`completed` on success), `image_url` with the finished concept, `credits.charged`, timestamps.
- **Get** — Fetch one render by its ID (UUID). Returns the render object, including `status` (`queued` | `running` | `completed` | `failed`) and `image_url` when completed.
- **List** — List recent renders. *Limit* sets how many to return (1–100, default 50). Each render is returned as its own output item.

### Credit

- **Get** — Return the connected account's `plan_id` (`professional` | `business`), `credits_remaining`, `monthly_limit`, `period_start`, and `near_limit`. Does not consume credits — useful as a pre-flight check before a batch of renders.

## Example usage

**Show a client the finished backyard before quoting:**

1. A **Form Trigger** (or webhook) receives the job-site photo URL and the client's design brief.
2. A **Renderspace** node (Render → Create) runs with Space Type `landscape`, the photo URL, and the brief as the Instruction.
3. The output's `image_url` is the photorealistic concept — pass it to a **Gmail**/**Slack** node to send it to the client, or write the render `id` and `image_url` to a **Google Sheet** for follow-up.
4. Add a **Renderspace** node (Credit → Get) at the start of the workflow to check `credits_remaining` and `near_limit` before a large batch.

Renderspace produces concept renders for visualisation and sales. It does **not** produce construction documents, permit plans, or build-ready drawings.

## Compatibility

Requires n8n 1.x (nodes API version 1) and Node.js ≥ 20 for self-hosted installs. Tested against the Renderspace API v1 (`/api/v1`).

## Resources

- [Renderspace developer docs](https://www.renderspace.ai/developers)
- [Renderspace OpenAPI spec](https://www.renderspace.ai/openapi/v1.yaml)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/)
- Support: frank@renderspace.ai

## Publishing (maintainers)

Releases are published to npm from GitHub Actions **with provenance** — laptop publishes are not accepted for n8n verification (mandatory since May 1, 2026). The workflow (`.github/workflows/publish.yml`) uses npm **trusted publishing** (OIDC), so it needs no `NPM_TOKEN` secret.

One-time setup, in order:

1. Create the public GitHub repo **`guju9898/n8n-nodes-renderspace`** and push this package.
2. On npmjs.com, configure the **trusted publisher** for the `n8n-nodes-renderspace` package: package settings → Trusted Publisher → GitHub Actions → organization/user `guju9898`, repository `n8n-nodes-renderspace`, workflow filename `publish.yml`. (For the very first publish, create the package placeholder / configure trusted publishing from the npm "create package" flow as npm directs.)
3. Cut a release: bump the version, tag it, and publish a GitHub Release (or run `npm run release`, which wraps the `@n8n/node-cli` release flow). The `publish.yml` workflow builds, lints, and runs `npm publish --provenance --access public`.
4. Submit the published package for verification at [creators.n8n.io/nodes](https://creators.n8n.io/nodes) (n8n Creator Portal account required).

## License

[MIT](LICENSE)
