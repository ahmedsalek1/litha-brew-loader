# Litha Brew Loader

> 🇫🇷 Composant de chargement JavaScript : une machine à espresso animée remplit un verre au rythme de votre progression.
> 🇬🇧 JavaScript loading component: an animated espresso machine fills a glass in sync with your progress.

Fenêtre modale accessible, sans dépendance et utilisable avec ou sans framework. Le composant gère deux cas :

- **un chargement de durée inconnue** : le café coule en boucle ;
- **une progression réelle de 0 à 100 %** : le verre se remplit au rythme de vos données.

Projet réalisé pour la Nuit de l'Info 2026, défi « Litha Coffee Loading ».

**[▶ Démo en ligne](https://ahmedsalek1.github.io/litha-brew-loader/)** · [npm](https://www.npmjs.com/package/litha-brew-loader)

---

## Sommaire

- [Installation](#installation)
- [Démarrage rapide](#démarrage-rapide)
- [Exemples](#exemples)
- [Options](#options)
- [API](#api)
- [Personnalisation](#personnalisation)
- [Langues](#langues)
- [Accessibilité](#accessibilité)
- [Avec un framework](#avec-un-framework)
- [Compatibilité](#compatibilité)
- [Développement](#développement--development)

---

## Installation

```bash
npm install litha-brew-loader
```

```js
import { LithaCoffeeLoader } from "litha-brew-loader";
```

Le CSS est injecté automatiquement au premier affichage. Vous n'avez rien d'autre à importer.

**Sans outil de build :** chargez la version UMD (`dist/litha-brew-loader.umd.cjs`) avec une balise `<script>`. Elle expose la variable globale `LithaBrewLoader`.

```html
<script src="litha-brew-loader.umd.cjs"></script>
<script>
  const loader = new LithaBrewLoader.LithaCoffeeLoader();
</script>
```

## Démarrage rapide

```js
import { LithaCoffeeLoader } from "litha-brew-loader";

const loader = new LithaCoffeeLoader();

loader.show(); // ouvre la modale, le café coule
// … votre chargement …
loader.complete(); // verre plein, état « prêt »
await loader.hide(); // ferme la modale (avec animation)
```

Le plus simple est de laisser `track()` gérer l'ouverture et la fin :

```js
const data = await LithaCoffeeLoader.track(fetch("/api/data").then((r) => r.json()));
```

## Exemples

### Chargement de durée inconnue

```js
const loader = new LithaCoffeeLoader({ message: "Connexion au serveur…" });
loader.show();

try {
  await saveDocument();
  loader.complete();
} catch {
  await loader.hide();
}
```

### Progression réelle (0 à 100 %)

```js
const loader = new LithaCoffeeLoader({ mode: "determinate" });
loader.show();

for (const [i, file] of files.entries()) {
  await upload(file);
  loader.setProgress(((i + 1) / files.length) * 100);
}
// À 100 %, complete() est appelé automatiquement (option completeOnFull).
```

### Avec `track()` et une progression

`track()` accepte une promesse, ou une fonction qui reçoit le loader et renvoie une promesse :

```js
const result = await LithaCoffeeLoader.track(
  async (loader) => {
    loader.setProgress(30);
    const a = await step1();
    loader.setProgress(70);
    return step2(a);
  },
  { autoClose: 1500 },
);
```

- Si la tâche réussit, le loader passe à l'état « prêt » puis se ferme. Il se ferme quand l'utilisateur clique, ou automatiquement avec `autoClose`.
- Si la tâche échoue, le loader se ferme et l'erreur est relancée.
- Dans les deux cas, il est détruit à la fermeture.

### Écouter les événements

```js
const off = loader.on("hide", ({ reason }) => console.log("fermé :", reason));
loader.on("progress", ({ value }) => console.log(value + " %"));
off(); // désabonnement
```

## Options

Toutes les options sont facultatives.

| Option | Type | Défaut | Description |
|---|---|---|---|
| `drink` | `"espresso"` | `"espresso"` | Boisson préparée. |
| `theme` | `"espresso"` \| `"espresso-dark"` | `"espresso"` | Thème clair ou sombre (voir [Personnalisation](#personnalisation)). |
| `mode` | `"indeterminate"` \| `"determinate"` | `"indeterminate"` | Mode de départ. `setProgress()` passe en mode déterminé. |
| `message` | `string` | libellé de la langue | Message affiché pendant la préparation. |
| `readyMessage` | `string` | libellé de la langue | Message affiché quand le café est prêt. |
| `locale` | `string` | `<html lang>`, puis navigateur, puis `"fr"` | Langue des libellés (`"fr"`, `"en"`…). |
| `labels` | `Partial<Labels>` | — | Remplace certains libellés (voir [Langues](#langues)). |
| `colors` | `Colors` | — | Remplace certaines couleurs du thème. |
| `duration` | `number` (ms) | `2400` | Durée d'un cycle d'animation (de 300 à 20 000 ms). |
| `closable` | `boolean` \| `{ button, escape, backdrop }` | `true` | Moyens de fermeture. `true` active le bouton × et la touche Échap, mais pas le clic sur le fond. |
| `autoClose` | `false` \| `number` (ms) | `false` | Ferme la modale N ms après `complete()`. |
| `completeOnFull` | `boolean` | `true` | `setProgress(100)` appelle `complete()`. |
| `reducedMotion` | `"auto"` \| `boolean` | `"auto"` | `"auto"` suit `prefers-reduced-motion`. `true` force le mouvement réduit. |
| `container` | `Element` | `document.body` | Élément parent de la modale. |
| `injectStyles` | `boolean` | `true` | Injecte le CSS. Mettez `false` si vous importez le CSS vous-même. |
| `nonce` | `string` | — | Nonce CSP de la balise `<style>` injectée. |

Une option invalide (thème inconnu, durée hors limites…) lève une erreur claire préfixée par `[litha-brew-loader]`.

## API

### Méthodes

| Méthode | Retour | Description |
|---|---|---|
| `show()` | `this` | Ouvre la modale et lance la préparation. Après `hide()`, la préparation repart de zéro. |
| `setProgress(value)` | `this` | Progression réelle, de 0 à 100. Passe en mode déterminé. |
| `setIndeterminate()` | `this` | Repasse en mode de durée inconnue. |
| `setMessage(text)` | `this` | Change le message, qui est aussi annoncé aux lecteurs d'écran. |
| `complete()` | `this` | Remplit le verre et passe à l'état « prêt ». Le focus va sur le bouton « Savourer ». |
| `hide()` | `Promise<void>` | Ferme la modale. La promesse se résout une fois l'animation de fermeture finie. |
| `reset()` | `this` | Remet la progression à zéro. |
| `destroy()` | `void` | Retire tout : DOM, minuteries, écouteurs. C'est définitif. |
| `on(type, fn)` | `() => void` | S'abonne à un événement et renvoie la fonction de désabonnement. |
| `off(type, fn)` | `this` | Se désabonne. |
| `LithaCoffeeLoader.track(task, options?)` | `Promise<T>` | Affiche un loader pendant une tâche asynchrone. |

### Propriétés (lecture seule)

| Propriété | Type | Description |
|---|---|---|
| `state` | `"idle"` \| `"brewing"` \| `"ready"` \| `"hidden"` \| `"destroyed"` | État courant. |
| `progress` | `number \| null` | Progression de 0 à 100, ou `null` en mode indéterminé. |
| `mode` | `"indeterminate"` \| `"determinate"` | Mode courant. |
| `isVisible` | `boolean` | Indique si la modale est ouverte. |
| `element` | `HTMLDialogElement \| null` | Élément `<dialog>`. |
| `locale` | `string` | Langue utilisée. |

### Événements

| Événement | Détail | Moment |
|---|---|---|
| `show` | — | Ouverture de la modale. |
| `progress` | `{ value }` | Chaque appel à `setProgress()`. |
| `complete` | — | Le café est prêt. |
| `hide` | `{ reason }` | Fermeture. `reason` vaut `"api"`, `"button"`, `"action"`, `"escape"`, `"backdrop"`, `"auto"` ou `"destroy"`. |
| `reset` | — | Appel à `reset()`. |
| `destroy` | — | Appel à `destroy()`. |

### Autres exports

```js
import { registerLocale, availableLocales, SUPPORTED_DRINKS, THEMES, VERSION } from "litha-brew-loader";
```

## Personnalisation

### Thèmes

| `theme` | Description |
|---|---|
| `"espresso"` (défaut) | Clair : fond crème, machine brun espresso, accents ambre. |
| `"espresso-dark"` | Sombre : fond espresso, texte crème, accents ambre. |

```js
new LithaCoffeeLoader({ theme: "espresso-dark" });
```

### Couleurs, avec l'option `colors`

Pour une retouche ponctuelle, n'importe quelle couleur CSS valide est acceptée :

```js
new LithaCoffeeLoader({
  colors: { accent: "#c0702a", surface: "#fffaf3", coffee: "#3a1e10" },
});
```

Clés disponibles : `surface`, `text`, `muted`, `track`, `accent`, `accentStrong`, `onAccent`, `focus`, `backdrop`, `machine`, `machineShade`, `chrome`, `handle`, `coffee`, `coffeeLight`, `crema`, `ledReady`.

### Couleurs, avec les variables CSS

La palette est centralisée dans `src/styles/themes.css`. Toutes les autres couleurs dérivent de ces quatre couleurs de base. Les valeurs sont des approximations de design inspirées de l'univers Litha Espresso, pas les codes officiels de la marque.

| Variable | Valeur | Rôle |
|---|---|---|
| `--lcl-color-amber` | `#D98532` | Couleur signature : bouton, voyants, barre, mot « LITHA ». |
| `--lcl-color-espresso` | `#29201C` | Textes, carrosserie. |
| `--lcl-color-cream` | `#F5EFE5` | Fonds et surfaces. |
| `--lcl-color-white` | `#FFFFFF` | Reflets, haut du dégradé de fond. |

Vous pouvez aussi les redéfinir dans votre propre CSS :

```css
.lcl {
  --lcl-color-amber: #c9772a;
}
```

### Messages

```js
const loader = new LithaCoffeeLoader({
  message: "Torréfaction des données…",
  readyMessage: "Servi chaud !",
});
loader.show();
loader.setMessage("Presque prêt…"); // modifiable à tout moment
```

### Vitesse d'animation

```js
new LithaCoffeeLoader({ duration: 3600 }); // animation plus calme
```

### CSS séparé (CSP stricte)

```js
import "litha-brew-loader/style.css";
new LithaCoffeeLoader({ injectStyles: false });
```

Vous pouvez aussi garder l'injection automatique et transmettre un nonce : `new LithaCoffeeLoader({ nonce: "…" })`.

## Langues

Deux langues sont incluses : le français et l'anglais. Une langue inconnue utilise le français, et les codes régionaux sont acceptés (`"fr-CA"` devient `"fr"`).

```js
import { registerLocale } from "litha-brew-loader";

registerLocale("es", {
  titleBrewing: "Tu café se está preparando",
  titleReady: "Tu café está listo",
  message: "Preparando tu café…",
  readyMessage: "¡Disfruta!",
  close: "Cerrar",
  enjoy: "Disfrutar",
  progressLabel: "Progreso de la preparación",
});

new LithaCoffeeLoader({ locale: "es" });
```

Si une clé manque, c'est le libellé anglais qui s'affiche. Pour ne changer qu'un texte, utilisez l'option `labels` : `labels: { enjoy: "Merci !" }`.

## Accessibilité

- **Modale native** `<dialog>` : le focus reste dans la modale, et il revient sur l'élément d'origine à la fermeture.
- **Lecteurs d'écran** : le titre et le message sont reliés à la modale. Une barre `role="progressbar"` indique la valeur, et les changements sont annoncés (« Votre café est prêt »).
- **Clavier** : la touche Échap ferme la modale (désactivable), le focus est visible, et les zones cliquables font au moins 44 px.
- **Mouvement réduit** : si `prefers-reduced-motion` est actif, les animations décoratives s'arrêtent. Le niveau du café et l'état « prêt » restent visibles.
- **Contrastes** : le texte du bouton est en espresso sur fond ambre (environ 5,6:1). Le mode contraste élevé de Windows est pris en charge.
- **Responsive** : la mise en page s'adapte aux petits écrans, et le mobile en paysage place l'illustration à gauche et le texte à droite.
- **Sécurité** : vos messages sont insérés comme du texte, jamais comme du HTML. Il n'y a donc pas de risque d'injection de code (XSS).

## Avec un framework

Le composant ne dépend d'aucun framework : vous l'appelez comme une simple fonction. Pensez seulement à appeler `destroy()` quand le composant est retiré de la page.

**React**

```jsx
import { useEffect } from "react";
import { LithaCoffeeLoader } from "litha-brew-loader";

function Page({ loading }) {
  useEffect(() => {
    if (!loading) return;
    const loader = new LithaCoffeeLoader().show();
    return () => loader.destroy();
  }, [loading]);
  // …
}
```

**Vue 3**

```js
import { onBeforeUnmount } from "vue";
import { LithaCoffeeLoader } from "litha-brew-loader";

const loader = new LithaCoffeeLoader();
onBeforeUnmount(() => loader.destroy());
// loader.show() / loader.complete() selon vos appels
```

## Compatibilité

- Navigateurs récents : Chrome, Edge, Firefox et Safari 15.4 ou plus (élément `<dialog>`).
- Le composant a besoin d'un navigateur. Côté serveur (SSR), créez le loader seulement dans le navigateur.
- Formats livrés : ES module, UMD, types TypeScript (`types/index.d.ts`) et CSS.

## Développement / Development

```bash
npm install
npm run dev          # démo locale / local demo
npm test             # tests (vitest + jsdom)
npm run build        # bibliothèque → dist/
npm run build:demo   # démo → demo-dist/
```

Organisation du code :

```
src/
  core/      LithaCoffeeLoader (API, états, progression, événements)
  config/    options par défaut, thèmes, validation
  i18n/      langues (fr, en)
  ui/        DOM de la modale, scène SVG (machine, verre, effets)
  styles/    thèmes, modale, scène, animations, mouvement réduit
```

## Licence / License

MIT
