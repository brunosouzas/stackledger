# northwind-family

A fictitious setup for stackledger's documentation and tests of **named maps**: a family of products (tools, connectors and the skills that go with them) drawn as one map, next to the software map.

- `catalogue/` holds three components, two lines of the software map and the family's two lines, the software map (`MapLayout` `layout`, no `spec.lines`) and one named map (`MapLayout` `family`, with `spec.lines`). Its stations are components (`component:<name>`) and skill items (`skill:<name>`, `agent:<name>`). Its `Settings` reads the skills folder.
- `skills/` is a fictitious Claude Code plugin marketplace with the plugin `loom`: two skills and one agent.

```sh
npx @brunosouzas/stackledger validate examples/northwind-family/catalogue --skills examples/northwind-family/skills
npx @brunosouzas/stackledger build examples/northwind-family/catalogue --out /tmp/northwind-family-site
```

The family map is at `/maps/family/`. This catalogue's `Settings` sets `spec.skills.folders: [../skills]`, so `validate` and `build` read the skills without `--skills` too. A catalogue with neither makes `validate` warn that the skill stops were not checked, and the build draws only the components.
