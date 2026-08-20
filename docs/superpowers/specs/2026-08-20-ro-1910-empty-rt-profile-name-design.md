# RO-1910: Empty RT Profile Name

## Problem

The share login accepts an RT profile whose `nama` is empty, but the subsequent
slug lookup still rejects the same profile. The login mapper also substitutes a
demo RT identity, which can make production data look valid but incorrect.

## Design

- Keep `id` as the only required identity field for both login and slug lookup.
- Normalize an empty `nama` to the explicit product fallback `Bug App` in both
  mappers through one shared constant.
- Preserve all other response fields and existing demo-mode behavior.

## Verification

- Prettier and ESLint pass for the changed API file.
- The production build passes.
- The final diff contains only the intended fallback and task documentation.
