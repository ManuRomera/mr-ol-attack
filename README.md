<p align="center">
  <img src="docs/img/banner.svg" alt="MR- OL Attack — tus reglas de la casa de D&D 5e, desde la ficha · your D&D 5e house rules, from the sheet" width="100%">
</p>

<p align="center">
  <a href="https://github.com/ManuRomera"><img alt="Manu Romera · Digital RPG Design" src="https://raw.githubusercontent.com/ManuRomera/ManuRomera/main/badges/mr-firma.svg" height="28"></a>
  <a href="https://github.com/ManuRomera/mr-ol-attack/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ManuRomera/mr-ol-attack?include_prereleases&style=for-the-badge&color=741b2b&label=release"></a>
  <a href="https://foundryvtt.com"><img alt="Foundry VTT V13" src="https://img.shields.io/badge/Foundry%20VTT-V13-57d8c8?style=for-the-badge"></a>
  <a href="https://github.com/ManuRomera/mr-ol-attack/releases"><img alt="Downloads" src="https://raw.githubusercontent.com/ManuRomera/ManuRomera/main/badges/descargas/mr-ol-attack.svg"></a>
  <img alt="System" src="https://img.shields.io/badge/system-dnd5e-2b3245?style=for-the-badge">
</p>

<p align="center"><sub>🇪🇸 <a href="#-en-español">Español</a> · 🇬🇧 <a href="#-in-english">English</a></sub></p>

---

## 🇪🇸 En español

**MR- OL Attack** es un fork de [OL Attack](https://github.com/ManuRomera/ol-attack) para **Foundry VTT 13** y **D&D 5e**. Conserva todo lo que hace OL Attack (ventana de ataque, reglas de la casa, tarjetas de chat, monitor de escena, perfiles de acción) y lo lleva a la **ficha del personaje** y al **combate**.

### 🔁 Se instala junto al original

Tiene su propio id (`mr-ol-attack`), así que **puedes tener los dos instalados** y elegir en *Gestionar módulos* cuál activas. Si algo no encaja en tu mesa, desactivas MR- OL Attack, activas OL Attack y vuelves a tenerlo todo como estaba.

- Al estrenarlo **lee lo que guardaste con OL Attack**: perfiles de acción, preferencias de cada arma, armas visibles, encuadre de retratos y las tarjetas de chat antiguas.
- **Nunca modifica los datos de OL Attack**: lo nuevo se guarda aparte.
- Si activas los dos a la vez, MR- OL Attack no arranca y avisa.

### ✨ Lo nuevo

| | |
|---|---|
| 🗡️ **Tira desde la ficha** | Pulsa un arma, conjuro o rasgo en la ficha de dnd5e y se abre un **panel rápido** con Impacto automático: atacar, ventaja (+5 a M) o desventaja (−5), nivel de lanzamiento, Furia, Furtivo, dado extra y ajustes de la tirada. Usa la misma configuración que la ventana. **Mayús + clic** = tirada normal de dnd5e. Las pruebas de herramienta, invocaciones y transformaciones siguen siendo de dnd5e. |
| ⚔️ **Economía de acciones** | El monitor de escena marca **Acción, Adicional y Reacción** al tirar (la Furia gasta la adicional), cuenta el **movimiento** al arrastrar el token y lo repone todo al empezar cada turno. Pulsar una acción abre lo que se puede usar de ese tipo o la marca a mano. Jugador y máster ven lo mismo de su personaje. |
| 🛡️ **Reacciones y maestrías en la tarjeta** | Quien recibe el ataque pulsa **Reacción** (Escudo, Esquiva asombrosa, Desviar ataques…) y la tarjeta cambia el número; con golpe sólido, el atacante activa la **maestría** del arma (Derribar con su salvación, Debilitar, Hostigar…). Daño y curaciones sin aplicar quedan pendientes en el monitor, que avisa al acabar la ronda. |
| 🎯 **Ataques rápidos** | Cada tarjeta del monitor lleva sus armas y conjuros: pulsa para tirar o **arrástralos sobre un enemigo** (tarjeta o token) para fijarlo como objetivo. Muestra el **último resultado** y la **distancia** a tu objetivo. |
| 🔥 **Furia hasta que la quites** | Entrar en Furia gasta un uso y se mantiene en cada ataque hasta que la desactivas. Usar el rasgo Furia entra o sale de ella. |
| 🔗 **Fichas vinculadas** | Para un personaje con dos fichas (p. ej. dos personalidades): comparten **espacios de conjuro por nivel**, **objetos con el mismo nombre** y **acciones**. Lo que se gasta o recupera en una se refleja en la otra. En el monitor son una sola tarjeta y un solo turno (⇄ cambia de ficha). |
| 🎨 **Colores de D&D5e** | Monitor y panel con el pergamino y el granate de la hoja de dnd5e, en tema claro y oscuro. |
| 🔘 **Interruptor en la ficha** | En la cabecera de la ficha: encendido, los ataques usan OL Attack; apagado, dnd5e normal. Al lado, el botón de ajustes. |
| 🎯 **Impacto automático (D&D 2024)** | La regla de ataque del módulo (las reglas caseras de OL quedaron obsoletas en la 0.7.0): todo ataque impacta y el daño se multiplica según el bonificador de ataque frente a la CA de cada objetivo, con ventaja, cobertura, críticos automáticos y resistencias ×½. Lo que depende del mapa también se marca a mano en el panel, que avisa si un rasgo no cumple sus requisitos. Furtivo, Temerario y Frenesí se preparan pulsándolos en la ficha. Ver [docs/IMPACTO-AUTOMATICO.md](docs/IMPACTO-AUTOMATICO.md). |
| 🎓 **Tutorial guiado** | Recorrido del máster y del jugador por todo el módulo, y **Reglas paso a paso** de Impacto automático, sobre la propia interfaz. Se ofrece la primera vez; se repite desde *Configurar ajustes → Tours* o con el botón 🎓. |
| 🫧 **Monitor flotante** | Se abre solo al empezar un encuentro (también desde Encuentros de Foundry), con la cara de cada personaje y enemigo, opciones y **reiniciar combate**. En combate la ventana desaparece: las tarjetas flotan como cristal sobre la escena, en **horizontal o vertical** a elección de cada usuario, y se ajustan solas al espacio. Opcional: **modo fantasma** 👻, casi transparente y opaco al pasar el cursor. |

<p align="center">
  <img src="docs/img/panel-es.webp" alt="Panel rápido abierto desde la ficha de dnd5e" width="78%">
</p>
<p align="center">
  <img src="docs/img/monitor-claro-es.webp" alt="Monitor flotante en horizontal, tema claro" width="96%">
</p>
<p align="center">
  <img src="docs/img/monitor-oscuro-es.webp" alt="Monitor flotante en vertical, tema oscuro" width="96%">
</p>
<p align="center">
  <img src="docs/img/vinculo-es.webp" alt="Elegir la ficha vinculada" width="70%">
</p>

### 🚀 Instalación

En Foundry: **Módulos → Instalar módulo** y pega este manifiesto:

```text
https://github.com/ManuRomera/mr-ol-attack/releases/latest/download/module.json
```

Activa **MR- OL Attack** y desactiva **OL Attack** en tu mundo de D&D 5e. Para volver al original, haz lo contrario.

### 🎲 Cómo se usa

0. **Tutorial:** al entrar la primera vez se ofrece un recorrido guiado; luego, en *Configurar ajustes → Tours* o con el botón 🎓.
1. **Desde la ficha:** pulsa un arma o conjuro y elige *Normal · Ventaja · Desventaja* en el panel (o `Intro`, `Mayús+Intro`, `Alt+Intro`).
2. **Ajustes:** botón de ajustes en la cabecera de la ficha o en el HUD del token (armas visibles, perfiles, ajustes por arma). El interruptor de al lado apaga OL Attack en esa ficha.
3. **En combate:** al empezar un encuentro el monitor se abre solo para todos; cada jugador ve y usa las acciones y ataques de sus personajes.
4. **Fichas vinculadas:** el máster usa la macro *OL Vincular fichas* (o, en los ajustes de una ficha, el botón de cadena 🔗). Quien juega con ellas tiene que ser propietario de las dos.

### ⚙️ Compatibilidad

- **Foundry VTT** 13 (verificado en 13.351). **D&D 5e** 5.3.
- Idiomas: español e inglés.
- Mismo autor y licencia que OL Attack. Historial completo en [`CHANGELOG.md`](CHANGELOG.md) · diseño en [`docs/ESTUDIO-INTEGRACION-0.3.md`](docs/ESTUDIO-INTEGRACION-0.3.md).

---

## 🇬🇧 In English

**MR- OL Attack** is a fork of [OL Attack](https://github.com/ManuRomera/ol-attack) for **Foundry VTT 13** and **D&D 5e**. It keeps everything OL Attack does (attack window, house rules, chat cards, scene monitor, action profiles) and brings it to the **character sheet** and to **combat**.

### 🔁 Installs next to the original

It has its own id (`mr-ol-attack`), so **you can keep both installed** and pick which one to enable in *Manage Modules*. If something doesn't fit your table, disable MR- OL Attack, enable OL Attack and everything is back as it was.

- On first use it **reads what you saved with OL Attack**: action profiles, per-weapon preferences, visible items, portrait framing and old chat cards.
- It **never changes OL Attack's data**: everything new is stored separately.
- If both are enabled at once, MR- OL Attack does not start and warns you.

### ✨ What's new

| | |
|---|---|
| 🗡️ **Roll from the sheet** | Click a weapon, spell or feature on the dnd5e sheet and a **quick panel** opens with Automatic Impact: attack, advantage (+5 to M) or disadvantage (−5), cast level, Rage, Sneak Attack, extra die and roll settings. It shares its settings with the window. **Shift + click** = regular dnd5e roll. Tool checks, summons and transformations stay with dnd5e. |
| ⚔️ **Action economy** | The scene monitor marks **Action, Bonus and Reaction** when you roll (Rage spends the bonus action), counts **movement** as you drag the token and refreshes everything at the start of each turn. Clicking an action opens what can be used of that kind or toggles it by hand. Player and GM see the same for their character. |
| 🛡️ **Reactions and masteries on the card** | The target clicks **Reaction** (Shield, Uncanny Dodge, Deflect Attacks…) and the card changes the number; on a solid hit, the attacker triggers the weapon's **mastery** (Topple with its save, Sap, Vex…). Unapplied damage and healing stay pending in the monitor, which prompts at the end of the round. |
| 🎯 **Quick attacks** | Each monitor card lists its weapons and spells: click to roll or **drag them onto an enemy** (card or token) to target it. Shows the **last result** and the **distance** to your target. |
| 🔥 **Rage until you end it** | Entering Rage spends one use and stays on for every attack until you turn it off. Using the Rage feature enters or ends it. |
| 🔗 **Linked sheets** | For a character with two sheets (e.g. two personalities): they share **spell slots by level**, **items with the same name** and **actions**. Whatever is spent or recovered on one is mirrored on the other. In the monitor they are one card and one turn (⇄ switches sheet). |
| 🎨 **D&D5e colours** | Monitor and panel use the parchment and crimson of the dnd5e sheet, in light and dark themes. |
| 🔘 **Sheet switch** | In the sheet header: on, attacks use OL Attack; off, regular dnd5e. Next to it, the settings button. |
| 🎯 **Automatic Impact (D&D 2024)** | The module's attack rule (the old OL house rules became obsolete in 0.7.0): every attack hits and damage is multiplied by the attack bonus against each target's AC, with advantage, cover, auto-crits and ×½ resistance. Anything that depends on the map can also be set by hand in the panel, which warns when a feature misses its requirements. Sneak Attack, Reckless and Frenzy are readied by clicking them on the sheet. See [docs/IMPACTO-AUTOMATICO.md](docs/IMPACTO-AUTOMATICO.md). |
| 🎓 **Guided tutorial** | GM and player tours of the whole module, plus **Rules step by step** for Automatic Impact, on the interface itself. Offered the first time; repeat it from *Configure Settings → Tours* or with the 🎓 button. |
| 🫧 **Floating monitor** | Opens on its own when an encounter starts (also from Foundry's Encounters), with each character's and enemy's face, options and **reset combat**. In combat the window disappears: cards float as glass over the scene, **horizontal or vertical** as each user prefers, and fit the available space on their own. Optional **ghost mode** 👻: nearly transparent, opaque on hover. |

<p align="center">
  <img src="docs/img/panel-en.webp" alt="Quick panel opened from the dnd5e sheet" width="78%">
</p>
<p align="center">
  <img src="docs/img/monitor-claro-en.webp" alt="Floating monitor, horizontal, light theme" width="96%">
</p>
<p align="center">
  <img src="docs/img/monitor-oscuro-en.webp" alt="Floating monitor, vertical, dark theme" width="96%">
</p>
<p align="center">
  <img src="docs/img/vinculo-en.webp" alt="Choosing the linked sheet" width="70%">
</p>

### 🚀 Installation

In Foundry: **Add-on Modules → Install Module** and paste this manifest:

```text
https://github.com/ManuRomera/mr-ol-attack/releases/latest/download/module.json
```

Enable **MR- OL Attack** and disable **OL Attack** in your D&D 5e world. To go back to the original, do the opposite.

### 🎲 How to use it

0. **Tutorial:** a guided tour is offered the first time you enter; afterwards, in *Configure Settings → Tours* or with the 🎓 button.
1. **From the sheet:** click a weapon or spell and choose *Normal · Advantage · Disadvantage* in the panel (or `Enter`, `Shift+Enter`, `Alt+Enter`).
2. **Settings:** settings button in the sheet header or in the token HUD (visible items, profiles, per-weapon settings). The switch next to it turns OL Attack off for that sheet.
3. **In combat:** when an encounter starts the monitor opens on its own for everyone; each player sees and uses the actions and attacks of their own characters.
4. **Linked sheets:** the GM uses the *OL Link sheets* macro (or the chain button 🔗 in a sheet's settings). Whoever plays them must own both.

### ⚙️ Compatibility

- **Foundry VTT** 13 (verified on 13.351). **D&D 5e** 5.3.
- Languages: Spanish and English.
- Same author and licence as OL Attack. Full history in [`CHANGELOG.md`](CHANGELOG.md) · design notes (Spanish) in [`docs/ESTUDIO-INTEGRACION-0.3.md`](docs/ESTUDIO-INTEGRACION-0.3.md).

---

<p align="center">
  <a href="https://github.com/ManuRomera">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ManuRomera/ManuRomera/main/brand/MR_09_Monograma_Marfil_Transparente.png">
      <img src="https://raw.githubusercontent.com/ManuRomera/ManuRomera/main/brand/MR_10_Monograma_Negro_Transparente.png" alt="MR · Manu Romera" height="56">
    </picture>
  </a><br>
  <sub>Hecho por / Made by <a href="https://github.com/ManuRomera"><b>Manu Romera</b></a> · Digital RPG Design</sub>
</p>
