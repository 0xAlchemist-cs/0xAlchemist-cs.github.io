---
slug: typescript-boundaries
title: Make TypeScript Types Trustworthy at the Boundary
description: An example about validating external values at API and cache
  boundaries, where compile-time types cannot check the payload.
references:
  - title: TypeScript narrowing
    url: https://www.typescriptlang.org/docs/handbook/2/narrowing.html
---

> **Example:** This post is used to check code styling, related articles, and topic pages locally. It is excluded from production.

## Where data enters the system

TypeScript checks code at compile time; the HTTP response only arrives at runtime. Casting JSON to an interface does not establish that the fields meet its contract.

```ts
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
```

## Give failures a defined outcome

For a static blog, a project API outage should not make articles inaccessible. Validate fresh data before caching it. If the request fails, keep the validated snapshot and report when it was retrieved.

## Write down contracts you can check

Types, runtime validation, and recovery solve distinct problems. Give them each a job at the system boundary so it is easier to diagnose where a failure came from.
