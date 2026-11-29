# Règles de contribution – FoodGo

## Branches

| Branche | Rôle |
|---|---|
| `main` | Version stable, protégée. Merge uniquement depuis `develop` en fin de séance (tag `s5`, `s6`, …) |
| `develop` | Intégration de l'équipe |
| `feature/<service>-<fonctionnalité>` | Une branche par tâche, ex. `feature/order-create-order`, `feature/infra-gateway` |

## Workflow

1. Prendre une issue sur le tableau GitHub Projects et la passer en *In progress*
2. `git checkout develop && git pull`
3. `git checkout -b feature/<service>-<fonctionnalité>`
4. Commits petits et réguliers
5. Pull Request vers `develop`, liée à l'issue (`Closes #12`), relue par au moins un autre membre
6. Après merge, l'issue passe en *Done*

## Messages de commit (Conventional Commits)

```
<type>(<scope>): <description>
```

- **type** : `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `build`
- **scope** : `restaurant`, `order`, `delivery`, `payment`, `review`, `notification`, `tracking`, `gateway`, `eureka`, `config`, `front`, `docker`

Exemples :
```
feat(order): create order with OpenFeign dish check
fix(payment): handle missing order in summary call
docs(readme): add API description
```

## Règles

- Chaque membre travaille dans le dossier de **son** microservice : la contribution doit être visible dans l'historique Git
- Pas de commit direct sur `main` ni `develop`
- Ne jamais committer de secrets (mots de passe, client secrets Keycloak) : utiliser des variables d'environnement
