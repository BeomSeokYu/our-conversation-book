# SweetBook Source Of Truth

## Scope

- Verified on: 2026-04-07
- SweetBook docs version: `v1.0.2 (2026-04-03)`
- Primary docs root: [SweetBook Docs](https://api.sweetbook.com/docs/)

Covered pages:

- Guides
  - [workflow](https://api.sweetbook.com/docs/guides/workflow/)
  - [book-specs](https://api.sweetbook.com/docs/guides/book-specs/)
  - [templates](https://api.sweetbook.com/docs/guides/templates/)
  - [books](https://api.sweetbook.com/docs/guides/books/)
  - [images](https://api.sweetbook.com/docs/guides/images/)
  - [orders](https://api.sweetbook.com/docs/guides/orders/)
  - [webhooks](https://api.sweetbook.com/docs/guides/webhooks/)
  - [go-live](https://api.sweetbook.com/docs/guides/go-live/)
  - [credits](https://api.sweetbook.com/docs/guides/credits/)
- API
  - [common](https://api.sweetbook.com/docs/api/common/)
  - [books](https://api.sweetbook.com/docs/api/books/)
  - [orders](https://api.sweetbook.com/docs/api/orders/)
  - [templates](https://api.sweetbook.com/docs/api/templates/)
  - [book-specs](https://api.sweetbook.com/docs/api/book-specs/)
  - [credits](https://api.sweetbook.com/docs/api/credits/)
  - [webhooks](https://api.sweetbook.com/docs/api/webhooks/)
  - [webhook-events](https://api.sweetbook.com/docs/api/webhook-events/)
  - [errors](https://api.sweetbook.com/docs/api/errors/)

## Decision Rule

- Workflow intent, sequencing, and operational advice come from `guides/*`.
- HTTP contract, request fields, response fields, status codes, and headers come from `api/*`.
- When `guides/*` and `api/*` disagree, use `api/*` plus sandbox-confirmed behavior.
- When `api/*` is incomplete, prefer sandbox-confirmed behavior and mark the gap explicitly in code comments or task docs.

## Implementation Checklist

- Use server-side Bearer auth only. Never expose SweetBook API keys to the browser.
- Treat `bookSpecUid` as the root production constraint. Template choice, page rules, and spine behavior all hang off it.
- Filter templates by both `bookSpecUid` and `templateKind` before presenting them.
- Read `GET /templates/{templateUid}` before building parameter forms. `parameters.definitions` is the source of truth for required fields and binding types.
- Model book assembly as explicit steps:
  - `POST /books`
  - `POST /books/{bookUid}/photos` when gallery or uploaded image reuse is needed
  - `POST /books/{bookUid}/cover`
  - `POST /books/{bookUid}/contents` repeated
  - `POST /books/{bookUid}/finalization`
  - `POST /orders/estimate`
  - `POST /orders`
- Validate finalization against `pageMin`, `pageMax`, and `pageIncrement` from BookSpecs before sending the request whenever possible.
- Use `Idempotency-Key` for `POST /books`, `POST /orders`, and sandbox credit mutations.
- Expect file/image endpoints to use `multipart/form-data`; expect most other endpoints to use JSON.
- Handle `402 Payment Required` as a first-class branch in ordering UX.
- Use webhooks for order lifecycle sync in production instead of polling-only designs.

## Core Workflow

SweetBook’s documented happy path is:

1. `GET /book-specs`
2. `GET /templates`
3. `POST /books`
4. `POST /books/{bookUid}/photos`
5. `POST /books/{bookUid}/cover`
6. `POST /books/{bookUid}/contents` repeated
7. `POST /books/{bookUid}/finalization`
8. `POST /orders/estimate`
9. `POST /orders`
10. Webhook receipt and downstream order-state sync

## API Surface Summary

### Common

- Base URLs:
  - Sandbox: `https://api-sandbox.sweetbook.com/v1`
  - Live: `https://api.sweetbook.com/v1`
- Standard envelope:
  - success response: `success`, `message`, `data`
  - error response: `success=false`, `message`, `data=null`, optional `errors`, optional `fieldErrors`
- Pagination: `limit`, `offset`, `total`, `hasNext`
- Rate limits:
  - auth: `10 req/min`
  - general: `300 req/min`
  - upload: `200 req/min`

### BookSpecs

- Canonical list endpoint: `GET /book-specs`
- Canonical detail endpoint: `GET /book-specs/{bookSpecUid}`
- Primary documented public specs:
  - `PHOTOBOOK_A4_SC`
  - `PHOTOBOOK_A5_SC`
  - `SQUAREBOOK_HC`
- Fields used by implementation:
  - `bookSpecUid`
  - `name`
  - `coverType`
  - `bindingType`
  - `pageMin`
  - `pageMax`
  - `pageIncrement`
  - `layoutSize`
  - `spineRules`

### Templates

- Category list: `GET /template-categories`
- List: `GET /templates`
- Detail: `GET /templates/{templateUid}`
- Required implementation fields:
  - `templateUid`
  - `templateKind`
  - `theme`
  - `bookSpecUid`
  - `parameters.definitions`
  - `layout`
  - `layoutRules`
  - `thumbnails`
- Important binding categories:
  - `text`
  - `file`
  - gallery variants such as `rowGallery` / `collageGallery`

### Books

- List/filter: `GET /books`
- Create: `POST /books`
- Cover: `POST /books/{bookUid}/cover`
- Photo upload/list/delete:
  - `POST /books/{bookUid}/photos`
  - `GET /books/{bookUid}/photos`
  - `DELETE /books/{bookUid}/photos/{fileName}`
- Content add/reset:
  - `POST /books/{bookUid}/contents`
  - `DELETE /books/{bookUid}/contents`
- Finalization: `POST /books/{bookUid}/finalization`
- Delete: `DELETE /books/{bookUid}`
- Important request mechanics:
  - `cover` and `contents` use `templateUid` plus JSON-stringified `parameters`
  - uploaded images can be direct multipart files, URLs, or previously uploaded `fileName`s
  - `contents` supports `breakBefore=page|column|none`

### Orders

- Estimate: `POST /orders/estimate`
- Create: `POST /orders`
- List: `GET /orders`
- Detail: `GET /orders/{orderUid}`
- Cancel: `POST /orders/{orderUid}/cancel`
- Shipping patch: `PATCH /orders/{orderUid}/shipping`
- Important order state codes:
  - `20 PAID`
  - `25 PDF_READY`
  - `30 CONFIRMED`
  - `40 IN_PRODUCTION`
  - `50 PRODUCTION_COMPLETE`
  - `60 SHIPPED`
  - `70 DELIVERED`
  - `80 CANCELLED`
  - `81 CANCELLED_REFUND`
  - `90 ERROR`

### Credits

- Balance: `GET /credits`
- Transactions: `GET /credits/transactions`
- Sandbox-only mutations:
  - `POST /credits/sandbox/charge`
  - `POST /credits/sandbox/deduct`
- Important returned fields:
  - `balance`
  - `currency`
  - `env`
  - transaction `reasonCode`, `direction`, `amount`, `balanceAfter`

### Webhooks

- Config create/update: `PUT /webhooks/config`
- Config read: `GET /webhooks/config`
- Config delete: `DELETE /webhooks/config`
- Test send: `POST /webhooks/test`
- Delivery history: `GET /webhooks/deliveries`
- Validation:
  - `X-Webhook-Signature`
  - `X-Webhook-Timestamp`
  - `X-Webhook-Event`
  - `X-Webhook-Delivery`
- Signature formula:
  - `sha256=` + `HMAC-SHA256(secretKey, "{timestamp}.{payload}")`

## Diary B Mapping

Sandbox-confirmed `일기장B` bundle currently includes:

- A4 softcover
  - cover: `4QNiQs0CmBNZ`
  - divider: `6Kl8dkYEWUe5`
  - publish: `f9Z3RYjgfGed`
  - content:
    - `58edh76I0rYa` (`내지a_cover`)
    - `2NnpiJDM5Dar` (`내지b`)
    - `bclIBHO30JTf` (`내지_gallery`)
    - `4Bew6giLhZp6` (`내지a_contain`)
- A5 softcover
  - cover: `71f3baDvjGkQ`
  - divider: `1Uisr15RNxoS`
  - publish: `54gFTMRPNze9`
  - content:
    - `2qld1DLewXv9` (`내지a_cover`)
    - `3DGPZzdQwVKE` (`내지b`)
    - `79onaaAr56X7` (`내지_gallery`)
    - `33b8MVBTO3Pg` (`내지a_contain`)

## Doc Drift Watchlist

These are documented mismatches that should be treated carefully in implementation:

- Webhook event naming differs between guide and API reference.
  - Guide uses `order.paid`, `order.confirmed`, `order.status_changed`, `order.shipped`
  - API reference uses `order.created`, `production.confirmed`, `production.started`, `shipping.departed`, `shipping.delivered`
- Credits balance naming differs.
  - Guide mentions `GET /credits/balance`
  - API reference documents `GET /credits`
- Book detail differs.
  - Guide documents `GET /books/{bookUid}`
  - API reference centers `GET /books` with `bookUid` filter
- Order estimate visibility differs.
  - Overview and guide document `POST /orders/estimate`
  - Orders API page includes it in overview but under-documents the full section
- Books guide mentions fields like `bookAuthor` and status strings like `EDITING`
  - API page emphasizes `title`, `bookSpecUid`, `externalRef`, and numeric status values
- Credits guide uses older response naming such as `paidCreditAmount/freeCreditAmount/totalCreditAmount`
  - Credits API reference uses `balance`, transaction `reasonCode`, and sandbox mutation endpoints

## Repo Implications

- Treat the current `apps/api/src/bookprint/bookprint.types.ts` contract as our service-layer abstraction, not the raw SweetBook HTTP contract.
- Keep a separate raw-contract reference for future adapter expansion, webhook support, and verifier coverage.
- Any new APP-015 work touching `/upload`, `/drafts`, or order tracking should check this document first and then confirm unstable areas against sandbox.
