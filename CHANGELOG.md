# Cambios

## 0.3.2

- **PNJ repetidos:** con dos monstruos iguales en escena (p. ej. dos goblins sin vincular), el panel rápido del segundo reutilizaba el del primero. Ahora cada token abre su propio panel y tira a su nombre.

---

- **Duplicate NPCs:** with two identical monsters on the scene (e.g. two unlinked goblins), the second one's quick panel reused the first one's. Each token now opens its own panel and rolls under its own name.

## 0.3.1

- **Monitor flotante en combate:** la ventana desaparece y solo flotan, como cristal translúcido (estilo «liquid glass»), la barra de control, el daño pendiente y las tarjetas. Se ve la escena detrás y el tamaño se ajusta solo al contenido, sin pasarse de la pantalla.
- **Horizontal o vertical** también para el máster (botón junto a los modos); cada usuario elige la suya. En vertical, acciones y movimiento van en una sola fila con etiquetas cortas.
- **Tarjetas compactas:** ataques y estados solo como icono (nombre al pasar el ratón), y en combate solo los rasgos con usos que importan (sin raciones ni antorchas).
- El movimiento solo cuenta lo que se arrastra o se mueve con el teclado; deshacer lo resta. Ya no suma los tokens que coloca el máster por código.
- Al volver a «General», la ventana recupera su tamaño.
- **Menos altura en horizontal:** acciones y movimiento en una sola fila; último resultado, espacios, estados y recursos comparten línea; la barra de control cabe en una línea (antes la ventana medía 451 px de alto, ahora ~300).
- **Modo fantasma (opcional, por usuario):** el monitor de combate casi transparente y cada pieza opaca al pasar el cursor. Botón 👻 en el monitor o ajuste «Monitor de combate casi transparente».

---

- **Floating monitor in combat:** the window disappears and only the control bar, pending damage and cards float as translucent liquid glass. The scene stays visible behind and the size fits the content without leaving the screen.
- **Horizontal or vertical** for the GM too (button next to the modes); each user picks their own. In vertical, actions and movement sit on one row with short labels.
- **Compact cards:** attacks and statuses as icons only (name on hover), and in combat only the limited-use features that matter (no rations or torches).
- Movement only counts dragging or keyboard moves; undo subtracts it. Tokens placed by the GM via scripts no longer count.
- Switching back to "General" restores the window size.
- **Less height when horizontal:** actions and movement on one row; last result, slots, statuses and resources share lines; the control bar fits on one line (the window went from 451 px tall to about 300).
- **Ghost mode (optional, per user):** the combat monitor becomes nearly transparent and each piece turns opaque on hover. 👻 button in the monitor or the "Nearly transparent combat monitor" setting.

## 0.3.0

**Primera versión de MR- OL Attack, fork de OL Attack que se instala junto al original** (id `mr-ol-attack`).

- **Tirar desde la ficha de dnd5e:** al usar un arma, conjuro o rasgo que OL Attack lista se abre un panel rápido con las reglas de la casa (modo de tirada, nivel de lanzamiento, rasgos, dado extra, ajustes). Comparte la configuración con la ventana. Mayús + clic = tirada normal de dnd5e. Pruebas de herramienta, invocar, transformar y encantar siguen en dnd5e.
- **Un único camino de tirada** para la ventana y la ficha: mismo resultado, mismos gastos (comprobado con los dados fijados).
- **Furia activa hasta quitarla:** ya no gasta un uso ni se desmarca en cada ataque. Usar el rasgo entra o sale de ella; Frenesí la activa si hace falta.
- **Economía de acciones** en el monitor: Acción, Adicional y Reacción se gastan al tirar, el movimiento se cuenta al arrastrar el token y todo se repone al empezar el turno.
- **Monitor renovado:** ataques rápidos (pulsar o arrastrar sobre un objetivo), último resultado, distancia al objetivo, espacios de conjuro como casillas y colores de la hoja de dnd5e en tema claro y oscuro.
- **Fichas vinculadas:** dos fichas de la misma persona comparten espacios de conjuro (por nivel) y objetos con el mismo nombre.
- **Convive con OL Attack:** lee sus datos (perfiles, preferencias, retratos, tarjetas de chat) sin modificarlos; no arranca si los dos están activos.
- Corregido: faltaba `"socket": true` en el manifiesto (los mensajes entre jugador y máster no llegaban); el combate se busca entre todos los combates en curso, no solo el que se está viendo.

---

**First release of MR- OL Attack, a fork of OL Attack that installs next to the original** (id `mr-ol-attack`).

- **Roll from the dnd5e sheet:** using a weapon, spell or feature listed by OL Attack opens a quick panel with your house rules (roll mode, cast level, features, extra die, settings). Shares its settings with the window. Shift + click = regular dnd5e roll. Tool checks, summon, transform and enchant stay with dnd5e.
- **One roll path** for the window and the sheet: same result, same resource spending (checked with fixed dice).
- **Rage stays on until you end it:** it no longer spends a use or unticks itself on every attack. Using the feature enters or ends it; Frenzy turns it on if needed.
- **Action economy** in the monitor: Action, Bonus and Reaction are spent when rolling, movement is counted when dragging the token and everything refreshes at the start of the turn.
- **Renewed monitor:** quick attacks (click or drag onto a target), last result, distance to target, spell slots as pips and dnd5e sheet colours in light and dark themes.
- **Linked sheets:** two sheets of the same person share spell slots (by level) and items with the same name.
- **Coexists with OL Attack:** reads its data (profiles, preferences, portraits, chat cards) without changing it; does not start if both are enabled.
- Fixed: the manifest was missing `"socket": true` (player ↔ GM messages never arrived); combat is looked up among all running combats, not just the viewed one.

## 0.2.1

- Añadido el botón «Créditos» en los ajustes del paquete (Manu Romera · Digital RPG Design). No cambia el juego.

## 0.2.0

- Interfaz rehecha sobre ApplicationV2/DialogV2: compacta, con botones de tirada siempre visibles, secciones plegables con memoria y ventanas que recuerdan posición y tamaño.
- Nuevo icono de accesibilidad en todas las ventanas (tamaño de texto, alto contraste, fuente legible, sin movimiento, ayuda inmediata).
- Encuadre de retrato (clic en el retrato de la ventana principal).
- Corregido: botón de ficha y de HUD de token que no funcionaban en Foundry 13; alcance de «Lamentos desde la tumba»; macros que pisaban la barra rápida; Enter global que lanzaba ataques.
- Seguridad: los usos máximos ya no se evalúan como código.
- Rendimiento: el monitor del GM ya no escribe en el mundo con cada movimiento de token.
- Tarjetas de chat compactas y adaptadas al tema claro/oscuro.
- Idiomas es/en completos. Los flags pasan a `flags.ol-attack` (migración automática del GM).
- Publicación por etiqueta `vX.Y.Z` con GitHub Actions.
