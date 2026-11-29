# Diagrammes FoodGo

| # | Diagramme | Image | Source |
|---|---|---|---|
| 1 | Architecture globale | [PNG](01-architecture-globale.png) · [SVG](01-architecture-globale.svg) | `src/architecture.py` |
| 2 | Cas d'utilisation | [PNG](02-cas-utilisation.png) · [SVG](02-cas-utilisation.svg) | `src/02-cas-utilisation.dot` (Graphviz) |
| 3 | Classes (une base par MS) | [PNG](03-diagramme-classes.png) · [SVG](03-diagramme-classes.svg) | `src/03-diagramme-classes.mmd` (Mermaid) |
| 4 | Séquence « passer et payer une commande » | [PNG](04-sequence-commande.png) · [SVG](04-sequence-commande.svg) | `src/04-sequence-commande.mmd` (Mermaid) |
| 5 | États d'une commande | [PNG](05-etats-commande.png) · [SVG](05-etats-commande.svg) | `src/05-etats-commande.mmd` (Mermaid) |

## Régénérer

```bash
python3 src/architecture.py                               # pip install cairosvg
dot -Tpng -Gdpi=160 src/02-cas-utilisation.dot -o 02-cas-utilisation.png
npx @mermaid-js/mermaid-cli -i src/03-diagramme-classes.mmd -o 03-diagramme-classes.png -s 2.5 -b white
```
