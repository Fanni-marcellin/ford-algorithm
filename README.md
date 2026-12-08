# Algorithme de FORD — Recherche opérationnelle

Application web pour construire un graphe orienté valué, calculer le chemin de **valeur minimale** ou
**maximale** avec l'algorithme de FORD (valeurs λ), afficher le détail des calculs et mettre en évidence
le ou les **chemins optimaux**.

Stack : **Vite + React 18 + Tailwind CSS 3.4**, `vis-network` (graphe), `lucide-react` (icônes),
`canvas-confetti`. Aucun backend, aucune base de données.

## Démarrer

```bash
npm install        # installe les dépendances (Node 20.19+ ou 22.12+)
npm run dev        # serveur de développement → http://localhost:5173
npm run build      # build de production → dossier dist/
npm run preview    # prévisualiser le build
npm test           # tests automatiques (Vitest)
```

## Déployer sur Vercel

1. Poussez le dossier sur GitHub (le `.gitignore` exclut `node_modules` et `dist`).
2. Sur vercel.com : **Add New → Project**, choisissez le dépôt.
3. Vercel détecte Vite tout seul (`vercel.json` fournit déjà : build `npm run build`, sortie `dist`). Cliquez sur **Deploy**.

L'application est une page unique : aucune règle de redirection n'est nécessaire.

## Utiliser l'application

- **Ajouter un sommet** : bouton, puis nom (les sommets sont numérotés 1, 2, 3… : x1 = départ, le dernier = arrivée).
- **Ajouter un chemin** : bouton, puis glisser d'un sommet vers un autre et saisir la valeur (entier, négatif possible).
- **Modifier** : double-clic / double-toucher, ou sélection puis bouton « Modifier ». **Supprimer la sélection** supprime aussi les chemins rattachés.
- **Minimisation / Maximisation** : calcule les λ et remplit le tableau. **Trouver le chemin optimal** remonte les λ.
- **Paramètres** : thème clair / sombre / système, forme, couleurs, taille, bordure et ombre des sommets (mémorisés dans le navigateur).

## Réglages (tout est dans `src/config.js`)

| Réglage | Où | Valeur par défaut |
|---|---|---|
| Durée de l'écran de chargement | `LOADING.durationSeconds` | **90** (1 min 30). Mettez 40, 30 ou 15 : les 9 scènes se partagent le temps proportionnellement |
| Bouton « Passer l'introduction » | `LOADING.allowSkip` | `true` |
| Machine à écrire (boucle) | `TYPEWRITER_TIMING` | écriture, **pause de 3 s** texte complet, effacement, recommence |
| Confettis | `CONFETTI` | ≈ 2 s, 3 salves, dans le panneau du graphe |

Sans toucher au code : copiez `.env.example` en `.env` et réglez `VITE_LOADING_SECONDS=30` (sur Vercel : *Settings → Environment Variables*).
Le contenu des scènes (textes, icônes, poids) est dans `src/components/loading/scenes.jsx`.

## Sauvegarde, historique et graphes enregistrés

- Le graphe (sommets, positions, chemins), le mode et les résultats sont **sauvegardés automatiquement** dans le navigateur : un rafraîchissement ne fait plus rien perdre.
- **Historique** (bouton du panneau du graphe) : chaque ajout, modification ou suppression est un point de restauration (« Étapes appliquées »). « Revenir ici » rétablit le graphe de cette étape ; le retour est lui-même ajouté à la liste, donc rien n'est jamais perdu. 60 étapes sont conservées.
- **Nouveau graphe** : l'ancien est conservé dans « Graphes enregistrés » (corbeille : restaurer ou supprimer définitivement, 20 graphes maximum).
- Les données restent dans le navigateur de l'utilisateur (aucun serveur).

## Comment l'algorithme a été préservé

`src/core/ford.js` reprend **à l'identique** le code de l'ancien `FordAlgorithm.js` (`startFord`, `findOptimalPath`) :
mêmes formules, mêmes structures, même ordre de parcours. Seuls les appels aux setters React ont été retirés
(les fonctions retournent leurs résultats) et un sommet d'arrivée optionnel a été ajouté (par défaut : `nodes.length`, comme avant).

Vérification : `tests/ford.differential.test.js` compare ce noyau au code d'origine (`tests/oracle.original.js`, copie figée)
sur 600 graphes aléatoires — λ, lignes du tableau et chemins identiques, y compris les cas où l'ancien code échoue —
et sur l'exemple du cours (λ16 = 51 en minimisation).

Les contrôles d'erreurs vivent **autour** de l'algorithme (`src/core/diagnose.js`), jamais dedans.

## Problèmes déjà présents dans l'ancienne version (signalés)

| Problème d'origine | Traitement dans cette version |
|---|---|
| Un circuit « absorbant » (négatif en minimisation, positif en maximisation) faisait tourner la boucle à l'infini et figeait la page | Détecté **avant** le calcul sur une copie ; un dialogue explique le circuit. L'algorithme n'est pas modifié et ne calcule pas à travers un tel circuit |
| `parseInt` : « 2.5 » devenait 2 sans avertissement ; une valeur non numérique donnait `NaN` silencieux | Avertissement pour les décimales (comportement conservé) ; valeur non numérique = erreur de saisie qui nomme le chemin |
| Id d'un nouveau sommet = `nodes.length + 1` : doublon possible après une suppression | Nouvel id = plus grand id + 1 (identique à avant tant qu'aucun sommet n'est supprimé) ; le sommet d'arrivée est le plus grand id |
| Supprimer un sommet laissait ses chemins dans le graphe (ils faussaient le calcul) | Les chemins rattachés sont supprimés avec le sommet |
| Annuler le `prompt` d'ajout créait un sommet de nom `null` | Annuler ne crée plus rien |
| Après modification d'un chemin, le recalcul prévu (`reapplyAlgorithm`) ne s'exécutait jamais (état périmé) | Le calcul est refait ; un bandeau signale les résultats obsolètes après toute autre modification |
| Étiquettes λ : « Infinity » affiché au changement de mode (état périmé) | Corrigé (le mode est passé explicitement) |
| Un sommet supprimé faisait planter l'affichage de la liste des chemins | Protégé |
| Les nouveaux sommets s'empilaient les uns sur les autres | Placés sur une grille dans la zone visible |
| Barre d'outils anglaise de vis-network (ajout de sommets avec des identifiants non numériques) | Remplacée par les boutons de l'application |
| Fichiers inutiles (`App.test.js` modèle CRA, `reportWebVitals`, `App.css`, `logo.svg`) | Non repris |

Limite connue (inchangée) : la remontée du chemin optimal peut boucler si le graphe contient un circuit de valeur **nulle** sur des chemins « tendus » ;
l'application affiche alors un message d'erreur technique au lieu de planter.

## Notes

- **Police du titre** : *Algerian* (Microsoft) ne peut pas être livrée avec le site ; elle s'affiche si elle est installée sur l'appareil,
  sinon *Cinzel Decorative* (fournie) prend le relais.
- **Lien pédagogique** : modifiable dans `src/config.js` (`LEARN_URL`).
- **Téléphone** : pour faire défiler la page, touchez en dehors du graphe (le graphe capte le glisser du doigt).
