# demo

The catalogue of the [public demo](https://stackledger-demo.pages.dev/) ([docs/demo.md](../../docs/demo.md)): fictitious data only, with every feature of the other examples in one site.

- `catalogue/software.yaml`: the Northwind software, licences, groups, journeys and software map, from `examples/northwind/`; three components also follow skill journeys.
- `catalogue/projects.yaml`: the software the journeys' skills declare, from `examples/northwind-journeys/`.
- `catalogue/family.yaml`: the Loomwork product family and its named map, from `examples/northwind-family/`.
- `catalogue/delivery.yaml`: the delivery map, a named map of software and skills.
- `catalogue/stackledger-skills.yaml`: the skills map of journeys and marketplace zones.
- `catalogue/stackledger.yaml`: the settings: home links, the London backdrop and the skill sets to read.

```sh
npx @brunosouzas/stackledger validate examples/demo/catalogue
npx @brunosouzas/stackledger build examples/demo/catalogue --out /tmp/demo-site
```
