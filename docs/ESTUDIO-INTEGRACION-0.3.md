# OL Attack 0.3.0 — estudio para integrar la ficha y el monitor

Fecha: 01-12-2026. Base: OL Attack 0.2.1 (igual que `origin/main`), dnd5e 5.3.0, Foundry 13.351.
Objetivo: que tirar desde la ficha de dnd5e dé **exactamente** el mismo resultado que tirar desde la
ventana de OL Attack, sin perder ninguna opción, y rediseñar el monitor de escena.

## 1. Cómo tira hoy OL Attack

La ventana no es un simple lanzador. Es un **panel de configuración por tirada**, y
`_resolveAction` (`scripts/ui/ol-attack-app.js:1283`) lee el formulario en el momento de tirar.

### 1.1 Lo que se decide en cada tirada

| Opción | Dónde | Qué hace |
|---|---|---|
| Normal / Ventaja / Desventaja | botón pulsado (`data-mode`) | tira el daño 2 veces y se queda con el mejor o el peor (`workflow/rolls.js:3`) |
| Nivel de lanzamiento | `spellLevel` / `magicSpellLevel` | potencia el conjuro (`castLevelUp`) |
| Gastar espacio | `consumeSlot` / `magicConsumeSlot` | gasta el espacio elegido salvo que el perfil diga que no |
| Pestaña activa (Combate / Magia / Rasgos) | clase `.active` | decide qué selector de nivel se lee y si se aplican los dados extra de Rasgos |
| Mano débil | botón aparte | daño propio (`offhandFormula`) con el tipo del arma configurada |

### 1.2 Lo que se guarda por objeto (flag del actor, compartido entre clientes)

`_saveFormToPrefs` (`:1093`) → `saveActorPrefs` (`lib/prefs.js:23`) guarda en el actor, **por objeto**:
`systemMode` (casera / normal), `ability`, `dmgMode` (auto / manual), `prof`, `temp`,
`manualFormula`, `useExtraDice` + `extraDiceFormula` + `extraDiceLabel`, `offhandFormula` y las
casillas `useRage`, `useReckless`, `useFrenzy`, `useSneak`, `useSavage`, `useWails` y `useHex`.
Por actor también: `FLAG_RASGOS_EXTRA_DICE` (dado extra por rasgo), `FLAG_OFFHAND_WEAPON` y `FLAG_AUTO_CLOSE`.

### 1.3 Rasgos especiales (`lib/features.js`)

Se detectan por perfil (`specialFeatureKey`) o por nombre en español o inglés:

| Rasgo | Efecto en la tirada | Consumo |
|---|---|---|
| Furia | + `system.scale.barbarian.rage-damage` al daño (solo en casera, no en daño manual) | gasta 1 uso y **desmarca la casilla** |
| Temerario | fuerza ventaja | gasta uso si el rasgo tiene usos; se desmarca |
| Frenesí | +2d6, solo si Furia se aplica | se desmarca; si Furia no tiene usos, avisa y no se aplica |
| Ataque furtivo | `system.scale.rogue.sneak-attack` (o nivel/2 d6) | se desmarca |
| Atacante salvaje | tira el daño del arma 2 veces y se queda el mejor | se desmarca |
| Lamentos desde la tumba | 2.ª tarjeta necrótica (furtivo/2 d6) contra un 2.º objetivo a 30 pies; pide elegirlo si no hay | gasta su uso; exige Furtivo |
| Maleficio | +1d6 necrótico | **no** se desmarca (dura) |

### 1.4 Reglas caseras del motor (`workflow/execute.js`, `lib/damage.js`)

- **No hay tirada de ataque.** Se tira el daño (con ventaja o desventaja si toca) y al aplicarlo se
  resta la **Defensa = CA − 10** del objetivo (`damage.js:562`). La Defensa solo cuenta en la
  primera parte del daño (`disableDefense: index > 0`).
- **RIV 33 %**: resistencia, inmunidad y vulnerabilidad modificadas (texto `Chat.RulesHomebrew`).
- En casera se suman característica, competencia, bonificador temporal, Furia, el penalizador por
  agotamiento y los bonificadores numéricos de los estados (`execute.js:532`).
- Perfiles de acción (`lib/action-profiles.js`): modos `damage`, `heal`, `choice`, `effect`,
  `effectRoll`, `bonusdie`, `hidden` y `workflow` (pasos encadenados con objetivos min/max),
  variantes, consumo propio, y estado o daño automáticos al fallar la salvación.
- La concentración la guarda un flag propio (`FLAG_CONCENTRATION`). No usa el efecto de dnd5e,
  porque OL Attack nunca llama a `Item.use()` (comentario en `:1633`).

### 1.5 Después de tirar

Gasta el uso del objeto (según el perfil), gasta los usos de los rasgos, desmarca casillas, marca la
concentración, lanza Lamentos, restaura los objetivos y cierra o refresca la ventana.

## 2. Riesgo al tirar desde la ficha

Interceptar `dnd5e.preUseActivity` (`dnd5e.mjs:16795`, admite `return false`) y llamar
directamente a `runAction` **perdería todo lo de §1.1 y §1.5**. `runAction` recibe las opciones ya
montadas: el gasto de espacios y usos, los rasgos, Lamentos y la concentración viven en la ventana,
no en el motor.

## 3. Diseño propuesto: un único camino de tirada

1. **Separar la lógica del formulario.** Pasar el cuerpo de `_resolveAction` a
   `scripts/workflow/resolve.js` como `resolverTirada({ actor, token, item, estado, ui })`:
   - `estado` es un objeto plano con todo lo de §1.1 y §1.2;
   - `ui` son funciones opcionales para avisos, elegir el 2.º objetivo y refrescar.
   La ventana pasa a hacer `leerEstado(form)` → `resolverTirada(...)`. Con eso, **la ventana y la
   ficha ejecutan exactamente el mismo código**.
2. **Ruta desde la ficha.** En `preUseActivity`:
   - se decide si la tirada pasa por OL Attack (ajuste: siempre / solo objetos con perfil / nunca);
   - si es que sí, devuelve `false`, monta el `estado` con las preferencias guardadas de ese objeto
     y llama a `resolverTirada`;
   - con **Mayús** se deja pasar el uso normal de dnd5e;
   - si `preUseActivity` llega de un uso que ya viene de OL Attack, no se intercepta.
3. **Lo que se elige en el momento**, en un panel rápido que se abre al pulsar el objeto en la ficha:
   - normal, ventaja o desventaja (también con las teclas de dnd5e: Alt = ventaja, Ctrl = desventaja);
   - nivel de lanzamiento y gastar espacio, solo para conjuros que se pueden potenciar;
   - las casillas de rasgos (Furia, Furtivo…) del propio objeto, ya marcadas como se guardaron;
   - un botón «Tirar» (Intro).
   Si el objeto no necesita elegir nada (por ejemplo, un rasgo sin opciones), se tira directamente.
4. **Elecciones y flujos de varios pasos**: los objetos en modo `choice` siguen sacando su tarjeta de
   elección (`postChoiceModeCard`), y los `workflow` siguen igual, porque los gestiona el motor.
5. **Fuera de OL Attack**: pociones, herramientas y cualquier objeto sin perfil (con el ajuste
   «solo con perfil») siguen el flujo normal de dnd5e. Las pruebas de característica, salvaciones y
   habilidades no pasan por `preUseActivity`, así que no cambian.

## 4. Economía de acciones

- Tipo de cada uso: `activity.activation.type` (`action`, `bonus`, `reaction`…).
- Estado por combatiente en un flag del combatiente: `{ action, bonus, reaction, moveUsed }`.
  Se repone al empezar su turno.
- Se gasta solo al terminar `resolverTirada`, así que cancelar no cuesta nada (el truco de
  Lozano). Se puede marcar o desmarcar a mano en el monitor y en la franja de la ficha.
- Movimiento: se cuenta al arrastrar el token (`preMoveToken`) contra `system.attributes.movement`.

## 5. Monitor de escena (según la maqueta)

- Cambiar la paleta `--ol-*` por los colores de dnd5e (`--dnd5e-color-*`), con modo claro y oscuro.
  Hoy solo tiene oscuro.
- Tarjeta compacta en combate:
  - marcadores de acción;
  - botones de ataque y conjuro, que se pueden arrastrar sobre un token y abren el panel rápido;
  - el último resultado con los colores del chat;
  - la distancia al objetivo;
  - los espacios de conjuro como casillas.
- Se mantiene todo lo que ya tiene: registro de daño, salvaciones de muerte, recursos, RIV,
  estados, vista de jugador, modos y fondos.

## 6. Pruebas antes de publicar

Comparar la ventana y la ficha con el mismo objeto y el mismo estado, mismas semillas de dados
donde se pueda. Casos:

- arma normal, casera y normal;
- arma con Furia, con Furia + Frenesí y con Furia sin usos;
- Temerario;
- Furtivo, y Furtivo + Lamentos con 1 y con 2 objetivos;
- Atacante salvaje;
- Maleficio;
- dado extra;
- mano débil;
- daño manual;
- conjuro potenciado, con y sin gastar espacio;
- conjuro de concentración;
- objeto en modo `choice`, objeto `workflow`, objeto `bonusdie` (Bendecir) y rasgo sin tirada con
  dado extra de Rasgos;
- objeto sin perfil con «solo con perfil»;
- Mayús para el flujo normal.

Las pruebas van con dos usuarios (máster y jugador) en un mundo de pruebas separado.

## 7. Preguntas abiertas

1. **Furia**: hoy, marcarla gasta un uso y se desmarca después del ataque. Así solo el primer
   ataque de la Furia lleva el bonificador, o hay que volver a marcarla (y gasta otro uso). ¿Es una
   regla casera o debería quedar activa hasta que la quites, gastando un solo uso?
2. ¿El panel rápido en cada tirada desde la ficha, o tirar directo con las teclas
   (Alt/Ctrl) y abrir el panel solo con un clic secundario?
3. ¿Qué ajuste por defecto: «siempre» o «solo objetos con perfil»?

## 8. Decisiones y estado (01-12-2026)

Decisiones de Manu:
1. La Furia queda activa hasta quitarla.
2. Desde la ficha se abre un panel rápido con más opciones de OL Attack.
3. Pasa por OL Attack todo lo que la ventana lista.

**Hecho (sin commitear):**
- `scripts/workflow/resolve.js`: `resolverTirada`, el camino único de tirada. La ventana ya lo usa:
  su `_resolveAction` solo lee el formulario.
- Furia como estado del actor (`flags.ol-attack.ol-attack-rage-active`):
  - marcarla gasta 1 uso y no se desmarca al atacar;
  - quitarla no gasta;
  - usar el rasgo Furia entra (con su tarjeta) o sale;
  - marcar Frenesí sin Furia la activa;
  - salir de la Furia apaga Frenesí.
- `scripts/ui/panel-rapido.js` + `templates/panel-rapido.hbs`: ruta desde la ficha
  (`dnd5e.preUseActivity`) y panel con:
  - modo de tirada y nivel de lanzamiento;
  - rasgos y dado extra;
  - ajustes de tirada, dado extra de Rasgos y mano débil;
  - botón «Abrir OL Attack».

  Comparte las preferencias por objeto con la ventana. Ajuste de mundo «Tirar desde la ficha con
  OL Attack» (activo por defecto). Mayús = flujo normal de dnd5e.
- Pasan por dnd5e, para no perderlas, las actividades `check` (herramientas), `summon`, `transform`
  y `enchant`. Con varias actividades, dnd5e pregunta primero cuál y luego sale el panel.

**Probado** en una copia del mundo `dandd` (Foundry 13.351, dnd5e 5.3.0), con los dados fijados,
ventana frente a panel:

- tarjetas idénticas y mismos gastos en:
  - Espada larga con Furia, con Furia + Temerario + Frenesí;
  - Daga con Furtivo + Salvaje;
  - Heroísmo (espacio + concentración), Proyectil mágico, Burla cruel, Inspiración bárdica
    (uso), Risa horrible (concentración), Estoque;
  - Gran hacha de PNJ;
- entrar y salir de la Furia;
- Mayús;
- el laúd hace su prueba de dnd5e;
- un jugador con su personaje;
- un clic real en la ficha.

**Falta por probar:** Lamentos con elección del 2.º objetivo, objetos de modo `choice` y `workflow`,
mano débil desde el panel, y Foundry v14.

**Economía de acciones y monitor (hecho, sin commitear):**
- `scripts/lib/acciones.js`: flag del combatiente `{ action, bonus, reaction, move, ultimo }`.
  - Gasta al terminar `resolverTirada` según el tipo de activación de dnd5e (la mano débil gasta
    la adicional).
  - El movimiento se suma en `moveToken`.
  - Todo se repone en `combatTurnChange` (lo hace el GM activo).
  - Busca en **todos** los combates en curso: `game.combat` es el combate que se ve, y puede ser
    otro sin escena.
- Tarjeta del monitor en combate:
  - acciones marcables y movimiento usado/máximo (pulsar lo repone);
  - ataques rápidos: pulsar abre el panel; arrastrar sobre una tarjeta o un token fija el objetivo;
  - el último resultado;
  - la distancia al objetivo del usuario;
  - los espacios de conjuro como casillas, también en el monitor del GM.
- El jugador solo ve y usa los de sus personajes.
- Colores de dnd5e en las ventanas del monitor: pergamino y granate en claro, dorado en oscuro
  (sigue el tema de la interfaz).

**Probado:**
- ataque rápido → Acción gastada + último resultado;
- marcar Adicional a mano;
- mover 3 casillas → 15/30 ft y distancia recalculada;
- cambio de turno → se repone y conserva el último;
- soltar el ataque sobre una tarjeta y sobre el token;
- modo claro y oscuro;
- un jugador (navegador aparte) con su personaje.

## 9. Fichas vinculadas y fork (01-12-2026)

- `scripts/lib/vinculo.js`: dos fichas (Théodhore bardo / Katsky brujo) comparten **espacios por
  nivel** (se refleja el cambio, así que un espacio de pacto de nivel 2 casa con un nivel 2 normal)
  y **objetos físicos con el mismo nombre y tipo** (cantidad y usos). Los descansos también se
  reflejan. Un objeto borrado queda a 0 en la otra ficha, no se borra.
  - Trampa vista: una ficha copiada guarda restos de espacios con máximo 0. Al descansar, dnd5e los
    pone a 0, y eso se leía como un gasto. Ahora solo cuentan los niveles con máximo mayor que 0.
- **Fork MR- OL Attack** (`mr-ol-attack`):
  - lee como respaldo los flags y las tarjetas de `ol-attack` sin escribirlos nunca;
  - copia una vez los ajustes de mundo (perfiles de acción y adaptador del sistema);
  - declara el conflicto con `ol-attack` y no arranca si los dos están activos;
  - el OL Attack original sigue en 0.2.1 (este trabajo vive también en su rama local
    `mr-ol-attack-0.3`).
