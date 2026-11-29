# Scripts

## `setup-github.sh` – initialiser le suivi de projet

Crée en une fois sur le dépôt GitHub :
- les **labels** (un par microservice + infra, frontend, docker, docs, groupe) ;
- les **milestones** S4 → S10 ;
- **55 issues** réparties par séance et assignées à chaque membre ;
- un tableau **GitHub Projects « FoodGo »** contenant toutes les issues (optionnel).

### Lancer

1. Installer GitHub CLI : https://cli.github.com (sur Windows, utiliser **Git Bash**)
2. Se connecter : `gh auth login`, puis pour le tableau : `gh auth refresh -s project`
3. Les 5 autres membres doivent avoir **accepté l'invitation** au dépôt (sinon ils ne peuvent pas être assignés)
4. Ouvrir le script et remplacer `han7722` … `yasmine-w-pixel` par vos pseudos GitHub
5. Depuis la racine du dépôt :

```bash
DRY_RUN=1 bash scripts/setup-github.sh   # aperçu, ne crée rien
bash scripts/setup-github.sh             # création
```

Le script peut être relancé sans risque : ce qui existe déjà (labels, milestones, issues de même titre) n'est pas recréé.
