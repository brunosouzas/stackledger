# northwind-journeys

A fictitious setup for stackledger's documentation, tests and demo of the skills map as **journeys** (lines) and **marketplaces** (zones):

- `studio/`, `foundry/` and `integration/` are three fictitious Claude Code plugin marketplaces; `loose/` holds a skill that comes from none.
- `catalogue/` is a tiny catalogue. Its `Settings` reads the four folders and names its own skills map file, `catalogue/stackledger-skills.yaml`, with three journeys and one zone for each marketplace and for the loose skills. Its three components follow journeys with the annotation `stackledger/journeys` (`publish`; `integration, change`; `change, publish`), so each component page shows the skills and marketplaces it passes through, computed from the journeys.
- Four skills declare the software they use in `metadata.stackledger-software`, so skill pages and component pages link to each other. `northwind-orders` depends on `northwind-gateway`, and `northwind-build-runner` has a licence: their pages show which skills a change would affect.

```sh
npx @brunosouzas/stackledger build examples/northwind-journeys/catalogue --out /tmp/northwind-site
stackledger skills validate examples/northwind-journeys/studio examples/northwind-journeys/foundry examples/northwind-journeys/integration examples/northwind-journeys/loose --map examples/northwind-journeys/catalogue/stackledger-skills.yaml
```
