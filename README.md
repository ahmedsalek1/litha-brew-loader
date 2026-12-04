# Litha Brew Loader

> 🇫🇷 Composant de chargement JavaScript : une machine à espresso animée remplit un verre au rythme de votre progression.
> 🇬🇧 JavaScript loading component: an animated espresso machine fills a glass in sync with your progress.

Fenêtre modale accessible, sans dépendance et utilisable avec ou sans framework. Le composant gère deux cas :

- **un chargement de durée inconnue** : le café coule en boucle ;
- **une progression réelle de 0 à 100 %** : le verre se remplit au rythme de vos données.

La couleur de la machine se choisit librement. Pour plus de réalisme, une [machine 3D](#machine-3d) facultative (Three.js + Motion) peut remplacer l'illustration SVG.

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
- [Machine 3D](#machine-3d)
- [Langues](#langues)
- [Accessibilité](#accessibilité)
- [Intégrations React, Vue, Angular](#intégrations-react-vue-angular)
- [Poids et performances](#poids-et-performances)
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
| `drink` | `"espresso"` \| `"lungo"` \| `"cappuccino"` | `"espresso"` | Boisson préparée (voir [Boissons](#boissons)). |
| `theme` | `"espresso"` \| `"espresso-dark"` | `"espresso"` | Thème clair ou sombre (voir [Personnalisation](#personnalisation)). |
| `mode` | `"indeterminate"` \| `"determinate"` | `"indeterminate"` | Mode de départ. `setProgress()` passe en mode déterminé. |
| `message` | `string` | libellé de la langue | Message affiché pendant la préparation. |
| `readyMessage` | `string` | libellé de la langue | Message affiché quand le café est prêt. |
| `humor` | `boolean` | `false` | Fait défiler des messages humoristiques pendant la préparation (voir [Messages humoristiques](#messages-humoristiques)). |
| `messages` | `string[]` | — | Votre propre liste de messages à faire défiler (prioritaire sur `humor`). |
| `messageInterval` | `number` (ms) | `3500` | Délai entre deux messages (de 1 000 à 60 000 ms). |
| `sound` | `boolean` \| `{ volume }` | `false` | Ambiance sonore facultative (voir [Son](#son)). `volume` de 0 à 1, `0.4` par défaut. |
| `locale` | `string` | `<html lang>`, puis navigateur, puis `"fr"` | Langue des libellés (`"fr"`, `"en"`…). |
| `labels` | `Partial<Labels>` | — | Remplace certains libellés (voir [Langues](#langues)). |
| `colors` | `Colors` | — | Remplace certaines couleurs du thème, dont celle de la machine (voir [Couleur de la machine](#couleur-de-la-machine)). |
| `duration` | `number` (ms) | `2400` | Durée d'un cycle d'animation (de 300 à 20 000 ms). |
| `closable` | `boolean` \| `{ button, escape, backdrop }` | `true` | Moyens de fermeture. `true` active le bouton × et la touche Échap, mais pas le clic sur le fond. |
| `autoClose` | `false` \| `number` (ms) | `false` | Ferme la modale N ms après `complete()`. |
| `completeOnFull` | `boolean` | `true` | `setProgress(100)` appelle `complete()`. |
| `reducedMotion` | `"auto"` \| `boolean` | `"auto"` | `"auto"` suit `prefers-reduced-motion`. `true` force le mouvement réduit. |
| `container` | `Element` | `document.body` | Élément parent de la modale. |
| `injectStyles` | `boolean` | `true` | Injecte le CSS. Mettez `false` si vous importez le CSS vous-même. |
| `nonce` | `string` | — | Nonce CSP de la balise `<style>` injectée. |
| `plugins` | `LithaPlugin[]` | — | Extensions du loader, comme la [machine 3D](#machine-3d) : `plugins: [machine3D()]`. |

Une option invalide (thème inconnu, durée hors limites…) lève une erreur claire préfixée par `[litha-brew-loader]`.

## API

### Méthodes

| Méthode | Retour | Description |
|---|---|---|
| `show()` | `this` | Ouvre la modale et lance la préparation. Après `hide()`, la préparation repart de zéro. |
| `setProgress(value)` | `this` | Progression réelle, de 0 à 100. Passe en mode déterminé. |
| `setIndeterminate()` | `this` | Repasse en mode de durée inconnue. |
| `setMessage(text)` | `this` | Change le message, qui est aussi annoncé aux lecteurs d'écran. Arrête la rotation des messages. |
| `setMuted(muted)` | `this` | Coupe (`true`) ou rétablit (`false`) le son. Sans effet si `sound` est désactivé. |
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
| `muted` | `boolean` | Son coupé (toujours `true` si `sound` est désactivé). |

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

### Boissons

| `drink` | Récipient |
|---|---|
| `"espresso"` (défaut) | Petit verre double paroi, crème dorée. |
| `"lungo"` | Café long : grand verre droit, niveau plus haut, crème fine. |
| `"cappuccino"` | Tasse en verre avec anse : espresso, lait, mousse ondulante et cacao saupoudré une fois prêt. |

```js
new LithaCoffeeLoader({ drink: "cappuccino" });
```

La touche de la boisson choisie s'allume en ambre sur le panneau de la machine.

### Thèmes

| `theme` | Description |
|---|---|
| `"espresso"` (défaut) | Clair : fond crème, machine brun espresso, accents ambre. |
| `"espresso-dark"` | Sombre : fond espresso, texte crème, accents ambre. |

```js
new LithaCoffeeLoader({ theme: "espresso-dark" });
```

### Couleur de la machine

Deux couleurs suffisent pour habiller la machine : la carrosserie et le métal.

```js
new LithaCoffeeLoader({
  colors: {
    machine: "#8e1b1b", // carrosserie rouge cerise
    chrome: "#c9a45c", // finitions laiton
  },
});
```

- **`machine`** colore la carrosserie. Ses reflets, ses bords sombres et le fond de la niche du verre en sont dérivés automatiquement.
- **`chrome`** colore le métal (chrome, laiton, cuivre, noir mat…). Ses nuances claires et sombres sont dérivées de la même façon.
- Ces couleurs s'appliquent au SVG comme à la [machine 3D](#machine-3d).
- Une nuance que vous fixez vous-même l'emporte sur la nuance dérivée, par exemple `machineShade` pour les bords sombres.

Quelques idées : `#8e1b1b` rouge cerise, `#e9e0d1` crème, `#5d7861` sauge, `#1f2b46` bleu nuit, `#a1a6ab` inox. Pour le métal : `#c9a45c` laiton, `#c27b52` cuivre, `#4a4b50` noir mat.

En CSS, ciblez `dialog.lcl[data-theme]` pour l'emporter sur les thèmes, quel que soit l'ordre de chargement :

```css
dialog.lcl[data-theme] {
  --lcl-machine: #1f2b46;
  --lcl-chrome: #c27b52;
}
```

Les nuances sont calculées avec `color-mix()` (Chrome 111, Firefox 113 et Safari 16.2 ou plus). Dans un navigateur plus ancien, la carrosserie et le métal prennent bien la couleur choisie, mais leurs reflets et leurs ombres gardent les teintes du thème.

### Couleurs, avec l'option `colors`

Pour une retouche ponctuelle, n'importe quelle couleur CSS valide est acceptée :

```js
new LithaCoffeeLoader({
  colors: { accent: "#c0702a", surface: "#fffaf3", coffee: "#3a1e10" },
});
```

Clés disponibles : `surface`, `text`, `muted`, `track`, `accent`, `accentStrong`, `onAccent`, `focus`, `backdrop`, `machine`, `machineShade`, `chrome`, `handle`, `coffee`, `coffeeLight`, `crema`, `milk`, `foam`, `ledReady`.

### Couleurs, avec les variables CSS

La palette est centralisée dans `src/styles/themes.css`. Toutes les autres couleurs dérivent de ces quatre couleurs de base. Les valeurs sont des approximations de design inspirées de l'univers Litha Espresso, pas les codes officiels de la marque.

| Variable | Valeur | Rôle |
|---|---|---|
| `--lcl-color-amber` | `#D98532` | Couleur signature : bouton, voyants, barre, mot « LITHA ». |
| `--lcl-color-espresso` | `#29201C` | Textes, carrosserie. |
| `--lcl-color-cream` | `#F5EFE5` | Fonds et surfaces. |
| `--lcl-color-white` | `#FFFFFF` | Reflets, haut du dégradé de fond. |

Vous pouvez aussi les redéfinir dans votre propre CSS (le sélecteur `dialog.lcl` l'emporte sur le CSS du composant, quel que soit l'ordre de chargement) :

```css
dialog.lcl {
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

### Messages humoristiques

```js
new LithaCoffeeLoader({ humor: true }); // « Mouture des octets en cours… », « Un sucre ou deux kilo-octets ? »…
```

Dix messages sont fournis en français et dix en anglais. Ils s'affichent à tour de rôle toutes les 3,5 secondes, après le message de départ. Pour utiliser les vôtres :

```js
new LithaCoffeeLoader({
  messages: ["Réveil du serveur…", "Réchauffage des octets…", "Dernière gorgée…"],
  messageInterval: 2500,
});
```

La rotation s'arrête quand le café est prêt, à la fermeture ou dès que vous appelez `setMessage()`. Les messages qui défilent ne sont pas annoncés aux lecteurs d'écran, pour ne pas les noyer d'annonces.

### Son

Une ambiance sonore facultative, **désactivée par défaut** : un léger écoulement pendant la préparation, puis un petit carillon quand le café est prêt.

```js
new LithaCoffeeLoader({ sound: true }); // ou { volume: 0.2 }
```

- Les sons sont synthétisés avec Web Audio : il n'y a aucun fichier audio à télécharger.
- Quand `sound` est activé, un bouton « Son » (en haut à gauche) permet de le couper. Vous pouvez aussi utiliser `loader.setMuted(true)`.
- Le son se met en pause quand l'onglet est caché.
- Les navigateurs ne jouent du son qu'après une action de l'utilisateur. Appelez `show()` depuis un clic, sinon le son reste silencieux.
- Sans Web Audio, le loader fonctionne normalement, en silence.

### Effets visuels

Vapeur, crème, bulles, dernières gouttes, mousse et cacao (cappuccino), ainsi que des grains de café qui flottent autour de la machine pendant la préparation. Toutes ces animations s'arrêtent si le mouvement réduit est demandé. Pour masquer les grains :

```css
dialog.lcl .lcl-beans {
  display: none;
}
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

## Machine 3D

Une extension facultative remplace l'illustration SVG par une machine en 3D, rendue avec [Three.js](https://threejs.org) et animée avec [Motion](https://motion.dev) : carrosserie laquée, métal, verre transparent, reflets, ombres et vapeur. Le verre se remplit toujours au rythme de votre progression, et l'on peut faire pivoter la machine en la faisant glisser.

```bash
npm install three motion
```

```js
import { LithaCoffeeLoader } from "litha-brew-loader";
import { machine3D } from "litha-brew-loader/3d";

const loader = new LithaCoffeeLoader({
  drink: "cappuccino",
  colors: { machine: "#8e1b1b", chrome: "#c9a45c" },
  plugins: [machine3D()],
});
loader.show();
```

Le reste ne change pas : `setProgress()`, `complete()`, `hide()`, les événements et les intégrations fonctionnent comme avec le SVG.

- **Seulement la 3D.** Pendant que la 3D se prépare (une fraction de seconde), le décor s'affiche sans la machine SVG, puis la machine 3D apparaît en fondu.
- **Rotation au glissement.** Bouton de la souris ou doigt maintenu, la machine pivote ; au relâchement, elle revient en place. Le simple survol ne la fait pas bouger.
- **Repli automatique.** Sans WebGL, ou si le navigateur perd le contexte WebGL, la machine SVG prend le relais et le loader fonctionne normalement.
- **Couleurs.** La 3D lit les mêmes couleurs que le SVG : thème, option `colors` et variables CSS (voir [Couleur de la machine](#couleur-de-la-machine)).
- **Mouvement réduit.** La machine reste immobile : ni rotation ni animation d'entrée, et le niveau change sans transition. L'image n'est redessinée que lorsqu'elle change.
- **Ressources.** Le rendu se met en pause quand la modale est fermée. `destroy()` libère tout, y compris le contexte WebGL.
- **Accessibilité.** La toile `<canvas>` est décorative (`aria-hidden`). La barre de progression et les annonces restent celles du loader.

### Options de `machine3D()`

Toutes les options sont facultatives.

| Option | Type | Défaut | Description |
|---|---|---|---|
| `drag` | `boolean` | `true` | Faire glisser la machine (bouton ou doigt maintenu) la fait pivoter ; elle revient en place au relâchement. Jamais au survol, ni en mouvement réduit. |
| `shadows` | `boolean` | `true` | Ombres portées en temps réel. `false` allège le rendu. |
| `maxPixelRatio` | `number` | `2` | Densité de pixels maximale de la toile, de 0,5 à 4. Baissez-la pour les appareils modestes. |
| `onReady` | `() => void` | — | Appelée quand la 3D a remplacé le SVG. |
| `onFallback` | `(error) => void` | — | Appelée si WebGL est indisponible ou perdu. La machine SVG s'affiche à la place. |

### Charger la 3D seulement si besoin

L'extension, Three.js et Motion ajoutent ensemble environ 175 Ko gzip. Avec un import dynamique, ils ne sont téléchargés qu'au moment où la 3D est utilisée :

```js
let plugins = [];
try {
  const { machine3D } = await import("litha-brew-loader/3d");
  plugins = [machine3D()];
} catch {
  // Téléchargement impossible : le rendu SVG suffit.
}
const loader = new LithaCoffeeLoader({ plugins });
```

### Avec React, Vue ou Angular

L'extension se passe dans `options`, comme les autres réglages :

```jsx
import { LithaLoader } from "litha-brew-loader/react";
import { machine3D } from "litha-brew-loader/3d";

function Upload({ loading, percent }) {
  return <LithaLoader open={loading} progress={percent} options={{ plugins: [machine3D()] }} />;
}
```

`<LithaLoader>` compare les options par leur contenu : appeler `machine3D()` à chaque rendu ne recrée pas le loader.

### Plusieurs loaders 3D

Chaque loader 3D ouvre son propre contexte WebGL, libéré par `destroy()` (automatiquement avec `track()`). Les navigateurs limitent le nombre de contextes ouverts en même temps (16 environ) : réutilisez le même loader, ou détruisez ceux qui ne servent plus. Si la limite est atteinte, le loader le plus ancien revient au SVG.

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
  sound: "Sonido",
}, [
  // facultatif : messages humoristiques de cette langue (option humor)
  "Moliendo los bytes…",
  "¿Uno o dos kilobytes de azúcar?",
]);

new LithaCoffeeLoader({ locale: "es" });
```

Si une clé manque, c'est le libellé anglais qui s'affiche, et il en va de même pour les messages humoristiques. Pour ne changer qu'un texte, utilisez l'option `labels` : `labels: { enjoy: "Merci !" }`.

## Accessibilité

- **Modale native** `<dialog>` : le focus reste dans la modale, et il revient sur l'élément d'origine à la fermeture.
- **Lecteurs d'écran** : le titre et le message sont reliés à la modale. Une barre `role="progressbar"` indique la valeur, et les changements sont annoncés (« Votre café est prêt »).
- **Clavier** : la touche Échap ferme la modale (désactivable), le focus est visible, et les zones cliquables font au moins 44 px.
- **Mouvement réduit** : si `prefers-reduced-motion` est actif, les animations décoratives s'arrêtent. Le niveau du café et l'état « prêt » restent visibles.
- **Machine 3D** : la toile WebGL est décorative (`aria-hidden`), toutes les informations restent dans la modale. En mouvement réduit, la machine 3D reste immobile.
- **Contrastes** : le texte du bouton est en espresso sur fond ambre (environ 5,6:1). Le mode contraste élevé de Windows est pris en charge.
- **Responsive** : la mise en page s'adapte aux petits écrans, et le mobile en paysage place l'illustration à gauche et le texte à droite.
- **Son** : désactivé par défaut. Quand il est activé, un bouton « Son » (`aria-pressed`) permet de le couper à tout moment, comme le demande le critère WCAG 1.4.2.
- **Messages humoristiques** : ils restent visibles dans la modale mais ne sont pas annoncés un par un aux lecteurs d'écran.
- **Sécurité** : vos messages sont insérés comme du texte, jamais comme du HTML. Il n'y a donc pas de risque d'injection de code (XSS).

## Intégrations React, Vue, Angular

Le cœur ne dépend d'aucun framework. Trois petits sous-modules (moins de 1 Ko chacun) gèrent en plus la création et la destruction du loader avec le cycle de vie de votre framework. Le framework n'est chargé que si vous importez son sous-module.

Chaque intégration propose :
- une forme **impérative** (`useLithaLoader` ou `injectLithaLoader`) : un contrôleur avec `show()`, `setProgress()`, `complete()`, `hide()`… Le loader est créé au premier appel et détruit automatiquement ;
- une forme **déclarative** (`<LithaLoader>`, pour React et Vue) avec les props `open`, `progress`, `done`, `message` et `options`.

### React (16.8 ou plus)

```jsx
import { LithaLoader, useLithaLoader } from "litha-brew-loader/react";

// Déclaratif
function Upload({ loading, percent, finished, onClose }) {
  return (
    <LithaLoader
      open={loading}
      progress={percent}
      done={finished}
      options={{ drink: "lungo", humor: true }}
      onHide={onClose}
    />
  );
}

// Impératif
function SaveButton() {
  const loader = useLithaLoader({ drink: "cappuccino" });
  async function save() {
    loader.show();
    await api.save();
    loader.complete();
  }
  return <button onClick={save}>Enregistrer</button>;
}
```

### Vue 3

```vue
<script setup>
import { LithaLoader, useLithaLoader } from "litha-brew-loader/vue";

const loader = useLithaLoader({ theme: "espresso-dark" }); // impératif
</script>

<template>
  <!-- déclaratif -->
  <LithaLoader :open="loading" :progress="percent" :done="finished" @hide="loading = false" />
</template>
```

### Angular (16 ou plus)

```ts
import { Component } from "@angular/core";
import { injectLithaLoader } from "litha-brew-loader/angular";

@Component({ selector: "app-save", template: `<button (click)="save()">Enregistrer</button>` })
export class SaveComponent {
  loader = injectLithaLoader({ drink: "lungo" }); // détruit avec le composant

  async save() {
    this.loader.show();
    await this.api.save();
    this.loader.complete();
  }
}
```

`injectLithaLoader` s'appelle dans un contexte d'injection, c'est-à-dire un initialiseur de champ ou un constructeur. Il n'y a ni module ni décorateur à importer.

Les options passées à ces intégrations sont lues à la création du loader. Avec `<LithaLoader>`, changer `options` recrée le loader. Les extensions, comme la [machine 3D](#machine-3d), se passent aussi dans `options`.

## Poids et performances

| Fichier | Minifié | gzip |
|---|---|---|
| `litha-brew-loader` (JS + CSS intégré) | ≈ 55 Ko | ≈ 17 Ko |
| `litha-brew-loader/style.css` (si `injectStyles: false`) | ≈ 18 Ko | ≈ 4,8 Ko |
| `litha-brew-loader/react`, `/vue`, `/angular` | < 1,4 Ko | < 0,7 Ko |
| `litha-brew-loader/3d` seul (facultatif) | ≈ 26 Ko | ≈ 11 Ko |
| `litha-brew-loader/3d` avec Three.js et Motion | ≈ 660 Ko | ≈ 175 Ko |

- **Aucune dépendance pour le cœur.** L'illustration est un SVG dessiné en code, sans image ni police à télécharger, et le son est synthétisé. Seule la machine 3D, facultative, demande `three` et `motion`.
- **Animations légères.** Elles n'utilisent que `transform` et `opacity`, que le navigateur anime sans recalculer la mise en page. Elles tournent seulement pendant la préparation.
- **Peu de travail en JavaScript.** Avec le rendu SVG, pas de `requestAnimationFrame` : la progression simulée est recalculée 4 fois par seconde et lissée par une transition CSS.
- **Machine 3D sobre.** Elle dessine une image par rafraîchissement de l'écran tant que la modale est ouverte, et plus rien une fois fermée. En mouvement réduit, elle ne dessine une nouvelle image que lorsque quelque chose change. La densité de pixels est plafonnée (`maxPixelRatio`) et les ombres se désactivent (`shadows: false`). La scène est générée en code : aucune image ni modèle 3D à télécharger.
- **Rien d'inutile.** Le CSS est injecté une seule fois par page. Les minuteries, les écouteurs et le son sont libérés à la fermeture ou avec `destroy()`. Le son se met en pause quand l'onglet est caché.
- **Paquet allégé.** À la construction, le balisage SVG est compacté (commentaires et indentation retirés) et tout est minifié.

## Compatibilité

- Navigateurs récents : Chrome, Edge, Firefox et Safari 15.4 ou plus (élément `<dialog>`).
- Le composant a besoin d'un navigateur. Côté serveur (SSR), créez le loader seulement dans le navigateur.
- Couleur de la machine : les nuances sont calculées avec `color-mix()` (Chrome 111, Firefox 113, Safari 16.2 ou plus). Sinon, les reflets et les ombres gardent les teintes du thème.
- Machine 3D : WebGL 2 et les paquets `three` (0.162 ou plus) et `motion` (12 ou plus). Testée avec three 0.162 et 0.187, Motion 12.0 et 14.14. Sans WebGL, la machine SVG s'affiche à la place.
- Formats livrés : ES module, UMD, CommonJS (intégrations et extension 3D), types TypeScript et CSS.

## Développement / Development

```bash
npm install
npm run dev          # démo locale / local demo
npm test             # tests (vitest + jsdom)
npm run build        # bibliothèque, intégrations et extension 3D → dist/
npm run build:demo   # démo → demo-dist/
```

Organisation du code :

```
src/
  core/      LithaCoffeeLoader (API, états, progression, événements, son)
  adapters/  intégrations React, Vue, Angular
  config/    options par défaut, thèmes, validation
  i18n/      langues (fr, en) et messages humoristiques
  ui/        DOM de la modale, scène SVG (machine, verre, effets)
  three/     extension 3D : scène Three.js, animations Motion
  styles/    thèmes, modale, scène, animations, mouvement réduit
```

## Licence / License

MIT
