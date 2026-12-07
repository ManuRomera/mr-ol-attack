# Cambios

## 0.9.1

- **Todas las maestrías desde la tarjeta, enlazadas:**
  - **Empujar** aleja al objetivo 3 m en línea recta desde el atacante (solo Grande o menor).
  - **Ralentizar** le quita 3 m a todas sus velocidades hasta el inicio del siguiente turno del atacante, y se quita solo.
  - **Hendir** abre el panel del arma para el segundo ataque contra otra criatura; ese ataque no suma la característica al daño.
  - **Mella:** el ataque con la otra mano no gasta la acción adicional.
- **Duración según el reglamento:** Debilitar dura hasta el inicio del siguiente turno del atacante, y Hostigar hasta el final.

---

- **Every mastery from the card, linked:**
  - **Push** moves the target 10 ft straight away from the attacker (Large or smaller).
  - **Slow** takes 10 ft off all its speeds until the start of the attacker's next turn, and wears off by itself.
  - **Cleave** opens the weapon panel for the second attack against another creature; that attack doesn't add the ability modifier to damage.
  - **Nick:** the off-hand attack doesn't spend the bonus action.
- **Duration as in the rules:** Sap lasts until the start of the attacker's next turn, and Vex until the end.

## 0.9.0

Cambios tras una partida de prueba.

- **Reacciones en la tarjeta del ataque.** Cada objetivo con reacciones en su ficha tiene un botón **Reacción**: eliges cuál (Escudo, Esquiva asombrosa, Desviar ataques, Aguante de piedra, Parada…) y la tarjeta cambia su número. Escudo suma +5 a la CA y recalcula el %; Esquiva asombrosa deja la mitad; Desviar ataques y Aguante de piedra tiran su fórmula y la restan. Gasta la reacción, el espacio de conjuro o el uso. El daño pendiente del monitor se actualiza y la ventana de aplicar daño ya trae la reacción marcada.
- **Maestría al conseguir un golpe sólido.** La fila del objetivo muestra **Maestría: …** si el atacante domina el arma, o «sin maestría». Derribar tira la salvación de Constitución (CD 8 + característica + competencia) y tumba al que falla; Debilitar e Hostigar dejan la desventaja o la ventaja para el siguiente ataque y se gastan al usarla; el resto se anota en la tarjeta.
- **Ataque temerario ya no se queda puesto.** Solo vale si se marca al atacar, dura hasta el inicio del siguiente turno del bárbaro y no se repite en el siguiente ataque sin volver a marcarlo. Lo mismo con Frenesí y Ataque furtivo.
- **Fin de combate:** se quitan Temerario, Furia, ataques estudiados, maestrías y acciones preparadas.
- **La Furia gasta la acción adicional** (también los rasgos y objetos usados desde la ficha de dnd5e gastan su acción). Si ya estaba gastada, pregunta antes.
- **Monitor:** las fichas vinculadas salen como **una sola tarjeta y un solo turno**, con un botón ⇄ para ver la otra ficha. Los efectos de OL (Furia, Temerario, acción preparada, Debilitado, Hostigado) se ven en la tarjeta del personaje. Pulsar **Acción, Adicional o Reacción** abre un menú con lo que se puede usar de ese tipo y «marcar como gastada». El jugador tiene las mismas acciones, iconos y consumo que el máster. La reacción se repone al empezar su turno, también en la ficha vinculada. En vertical ya no se cortan botones ni textos.
- **Daño pendiente:** muestra el daño final (tras %, resistencias y reacciones), no el de la tirada. Lo aplicado desde la tarjeta del chat no se vuelve a aplicar con «Aplicar todo». **Curaciones** también quedan pendientes. Al acabar cada ronda, si queda algo por aplicar, sale un aviso con **Aplicar todo / Descartar / Más tarde**.
- **Ventanas que piden atención** (aviso de ronda, panel de ataque) aparecen delante y resaltadas.
- **Áreas:** se marca a todo lo que **toca** el área, no solo a quien tiene el centro dentro; la tirada va contra cada uno.
- **Corregido: tirada doble con ataques de monstruo** (p. ej. Raíz prensil). Las tiradas sueltas de dnd5e (botón de ataque o daño de la ficha de PNJ, de su tarjeta o de un enlace de la descripción) se cortan y abren el panel de OL. Mayús = tirada de dnd5e.

---

Changes after a playtest.

- **Reactions on the attack card.** Each target with reactions on its sheet gets a **Reaction** button: pick one (Shield, Uncanny Dodge, Deflect Attacks, Stone's Endurance, Parry…) and the card changes its number. Shield adds +5 AC and recalculates the %; Uncanny Dodge halves; Deflect Attacks and Stone's Endurance roll their formula and subtract it. It spends the reaction, the spell slot or the use. The monitor's pending damage updates and the apply-damage window comes with the reaction already set.
- **Mastery on a solid hit.** The target's row shows **Mastery: …** if the attacker has mastery of the weapon, or "no mastery". Topple rolls the Constitution save (DC 8 + ability + proficiency) and knocks prone on a failure; Sap and Vex leave the disadvantage or advantage for the next attack and are spent when used; the rest is noted on the card.
- **Reckless Attack no longer sticks.** It only counts when ticked for that attack, lasts until the start of the barbarian's next turn and isn't repeated on the next attack unless ticked again. Same for Frenzy and Sneak Attack.
- **End of combat:** Reckless, Rage, studied attacks, masteries and readied actions are cleared.
- **Rage spends the bonus action** (features and items used from the dnd5e sheet also spend theirs). If it was already spent, it asks first.
- **Monitor:** linked sheets show as **one card and one turn**, with a ⇄ button to see the other sheet. OL effects (Rage, Reckless, readied action, Sapped, Vexed) show on the character's card. Clicking **Action, Bonus or Reaction** opens a menu with what can be used of that kind and "mark as spent". Players get the same actions, icons and tracking as the GM. The reaction refreshes at the start of their turn, also on the linked sheet. In vertical mode buttons and text are no longer cut off.
- **Pending damage:** shows the final damage (after %, resistances and reactions), not the rolled amount. What was applied from the chat card is not applied again with "Apply all". **Healing** is tracked too. At the end of each round, if something is left, a prompt offers **Apply all / Discard / Later**.
- **Windows that need attention** (round prompt, attack panel) come to the front, highlighted.
- **Areas:** everything the area **touches** is targeted, not only tokens whose centre is inside; the roll goes against each one.
- **Fixed: double roll with monster attacks** (e.g. Grasping Root). Stray dnd5e rolls (attack or damage button on the NPC sheet, its chat card or a link in the description) are stopped and open the OL panel. Shift = dnd5e roll.

## 0.8.1

- **Corregido: algunas armas no hacían daño con tokens en el mapa.** La distancia se medía de centro a centro, así que contra una criatura grande pegada a ti (un ogro de 2×2) el arma cuerpo a cuerpo salía «fuera de alcance». Ahora se mide de borde a borde, como en la mesa.
- **Armas arrojadizas** (daga, jabalina, hacha de mano): cuerpo a cuerpo pegadas, y lanzadas con su alcance normal y largo (desventaja), con la desventaja por enemigo a 1,5 m al lanzar. Antes, más allá de 1,5 m salían «fuera de alcance».
- **Áreas de conjuros y rasgos:** botón **Colocar área** en el panel (Bola de fuego, Ola atronadora…). Al soltar el área, quien queda dentro pasa a ser objetivo, también con las áreas que coloca dnd5e. Así la tarjeta del módulo pide las salvaciones y aplica el daño (mitad a quien la supera).

---

- **Fixed: some weapons dealt no damage with tokens on the map.** Distance was measured centre to centre, so against a large creature next to you (a 2×2 ogre) a melee weapon came out "out of range". It is now measured edge to edge, as at the table.
- **Thrown weapons** (dagger, javelin, handaxe): melee when adjacent, and thrown with their normal and long range (disadvantage), including the enemy-within-5-ft disadvantage when throwing. Before, beyond 5 ft they came out "out of range".
- **Spell and feature areas:** **Place area** button in the panel (Fireball, Thunderwave…). When you drop the area, whoever is inside becomes a target, also with areas placed by dnd5e. The module's card then calls for saves and applies damage (half to those who succeed).

## 0.8.0

- **Situación del ataque, por mapa o por casilla.** El panel del arma enseña antes de tirar el golpe medio contra la CA de cada objetivo y el % con Atacar, Ventaja y Desventaja, y lo que lee del mapa; se actualiza al marcar objetivos o mover tokens. Todo lo que depende del mapa se puede decidir a mano (Automático / Sí / No): distancia, el objetivo no te ve, no lo ves, enemigo a 1,5 m, aliado junto al objetivo, asustado, crítico automático; y casillas de Ayuda, agarrado, Golpe brutal, Puntería sin par, repetir el d20 y fallo automático. **CA sin token** para calcular el % sin objetivo en el mapa.
- **Avisos de requisitos** en el panel y la tarjeta: Temerario sin Fuerza, Frenesí sin Furia, Golpe brutal sin Temerario o con desventaja, Furtivo sin arma sutil/a distancia o sin ventaja ni aliado, ataques que no hacen daño (fuera de alcance, cobertura total, fallo automático).
- **Reglas que faltaban:** Golpe brutal (renuncia a la ventaja, su dado se multiplica), Ataques estudiados (ventaja sola tras un golpe flojo), Puntería sin par (golpe flojo → 110 %), repetir el d20 = repetir el daño y quedarse el mejor, cobertura total, crítico automático = CA 0 + ventaja.
- **Aplicar daño en el orden del informe:** % → reacción (*Mitad*: Esquiva asombrosa; *Restar*: Desviar ataques…, elegible por objetivo) → resistencia ½ → vulnerabilidad ×2 → redondeo una vez; reducción fija de la ficha y **umbral de daño**.
- **Corregido:** resistencia y vulnerabilidad a la vez se anulaban mal; el daño de salvación de un objeto con ataque (p. ej. Cuchillo de hielo) se multiplicaba; un objeto con varias actividades de ataque sumaba el daño de todas; la ventana principal no pasaba cobertura ni dado al ataque (ahora los ataques se tiran desde el panel).
- **Tutorial:** nuevo recorrido **Reglas paso a paso** (17 pasos sobre el panel y el chat); el botón 🎓 pregunta cuál quieres. Los recorridos del máster y del jugador estrenan el paso «Situación del ataque».

---

- **Attack situation, from the map or a checkbox.** The weapon panel shows, before rolling, the average hit vs each target's AC and the % with Attack, Advantage and Disadvantage, plus its map reading; it updates when you target tokens or move them. Everything that depends on the map can be set by hand (Auto / Yes / No): distance, target can't see you, you can't see it, enemy within 5 ft, ally next to the target, frightened, automatic crit; and checkboxes for Help, grappled, Brutal Strike, Peerless Aim, d20 reroll and automatic miss. **AC without a token** to get the % with no target on the map.
- **Requirement warnings** in the panel and card: Reckless without Strength, Frenzy without Rage, Brutal Strike without Reckless or with disadvantage, Sneak Attack without a finesse/ranged weapon or without advantage or an ally, attacks that deal no damage (out of range, total cover, automatic miss).
- **Missing rules added:** Brutal Strike (forgoes advantage, its die is multiplied), Studied Attacks (automatic advantage after a weak hit), Peerless Aim (weak hit → 110 %), d20 reroll = reroll damage and keep the best, total cover, automatic crit = AC 0 + advantage.
- **Damage applied in the report's order:** % → reaction (*Half*: Uncanny Dodge; *Reduce*: Deflect Attacks…, per target) → resistance ½ → vulnerability ×2 → round once; the sheet's flat reduction and the **damage threshold**.
- **Fixed:** resistance plus vulnerability combined wrongly; save damage on an item with an attack (e.g. Ice Knife) was multiplied; an item with several attack activities added all of their damage; the main window didn't pass cover or the attack die (attacks are now rolled from the panel).
- **Tutorial:** new **Rules step by step** tour (17 steps over the panel and chat); the 🎓 button asks which one you want. The GM and player tours get an "Attack situation" step.

## 0.7.1

- **Más fuentes de ventaja y desventaja automáticas** (sección «Ventaja y desventaja» del informe):
  - atacante **escondido** → ventaja;
  - **ataque a distancia** con un enemigo consciente a 1,5 m → desventaja;
  - **más allá del alcance normal** del arma → desventaja;
  - **arma pesada** sin FUE 13 (cuerpo a cuerpo) o DES 13 (a distancia) → desventaja.
- **Ataque temerario** da ventaja solo en los ataques de Fuerza (con un arma sutil usada con DES, no).
- **Escudo y otras reacciones que suben la CA:** si la CA del objetivo cambia entre la tirada y la aplicación del daño, F se recalcula (también en el daño pendiente del monitor). Ejemplo del informe: +6 contra CA 13 = 140 %; con Escudo (CA 18), 90 %.

---

- **More automatic advantage and disadvantage sources** (report's "Advantage and disadvantage" section):
  - **hiding** attacker → advantage;
  - **ranged attack** with a conscious enemy within 5 ft → disadvantage;
  - **beyond the weapon's normal range** → disadvantage;
  - **heavy weapon** without STR 13 (melee) or DEX 13 (ranged) → disadvantage.
- **Reckless Attack** only gives advantage on Strength attacks (not with a finesse weapon used with DEX).
- **Shield and other AC-raising reactions:** if the target's AC changes between the roll and applying damage, F is worked out again (also for the monitor's pending damage). Report example: +6 against AC 13 = 140%; with Shield (AC 18), 90%.

## 0.7.0

- **Impacto automático es ya la única regla.** Fuera las reglas caseras de OL: el ajuste *Reglas de ataque*, el selector Homebrew/Normal, sumar la competencia al daño, la ventaja que tiraba el daño dos veces, la defensa CA − 10 y la resistencia −33 %. La ventaja es **+5 a M** (desventaja −5), la resistencia **×½** y la vulnerabilidad **×2** en todo, también al aplicar daño desde el monitor.
- **Tarjeta del chat rehecha:** el número grande es el **daño final** contra el objetivo (p. ej. 33, no los 26 de la tirada); con varios objetivos, uno por objetivo. Cada tipo de daño sale con su cuenta (`1d12 [12] + 3 (FUE) + 2 (Furia) = 17`; Frenesí `2d6 [9]`), luego la **tirada completa** y, por objetivo, `26 × F 1,3`, CA · M · F y golpe sólido o flojo. **Ver detalles** desglosa M (A + 10 − CA ± ventaja + dado − agotamiento − cobertura). Fuera los campos viejos (Mod, Prof, Temp, Cansancio, Defensa, Total de ajustes).
- Botones **Atacar**, **Ventaja (+5 a M)** y **Desventaja (−5 a M)**; «Bonificador al daño».
- Corregido: algunas armas (las ocultas en la lista de la ventana de ajustes) tiraban como dnd5e en vez de abrir el panel; ahora todo lo que pide tirada de ataque abre el panel.
- **Tutorial reescrito** sin las reglas viejas: cómo se resuelve un ataque con Impacto, qué hace la ventaja y cómo leer la tarjeta (19 pasos del máster, 11 del jugador).

---

- **Automatic Impact is now the only rule.** The old OL house rules are gone: the *Attack rules* setting, the Homebrew/Normal selector, proficiency added to damage, advantage rolling damage twice, AC − 10 defense and −33% resistance. Advantage is **+5 to M** (disadvantage −5), resistance **×½** and vulnerability **×2** everywhere, also when applying damage from the monitor.
- **Chat card rebuilt:** the big number is the **final damage** against the target (e.g. 33, not the 26 rolled); with several targets, one per target. Each damage type shows its sum (`1d12 [12] + 3 (STR) + 2 (Rage) = 17`; Frenzy `2d6 [9]`), then the **full roll** and, per target, `26 × F 1.3`, AC · M · F and solid or weak hit. **Show details** breaks M down (A + 10 − AC ± advantage + die − exhaustion − cover). The old fields (Mod, Prof, Temp, Exhaustion, Defense, Total adjustments) are gone.
- **Attack**, **Advantage (+5 to M)** and **Disadvantage (−5 to M)** buttons; "Damage bonus".
- Fixed: some weapons (those hidden in the settings window list) rolled as plain dnd5e instead of opening the panel; anything with an attack roll now opens the panel.
- **Tutorial rewritten** without the old rules: how an attack is resolved with Impact, what advantage does and how to read the card (19 GM steps, 11 player steps).

## 0.6.0

- **Tutorial guiado** con los tours de Foundry, en español e inglés. **Recorrido del máster** (21 pasos): interruptor y ajustes de la ficha, ventana de ajustes, panel rápido, rasgos, Furtivo/Temerario/Frenesí preparados desde la ficha, ajustes de la tirada, tirar, tarjeta del chat, las dos formas de jugar (reglas de OL e Impacto automático), dónde se eligen, monitor de escena, tarjetas, economía de acciones, ataques rápidos, daño pendiente, combate y macros con fichas vinculadas. **Recorrido del jugador** (11 pasos) con lo que usa quien lleva un personaje. Abre ventanas de ejemplo sin tirar ni cambiar nada.
- Se ofrece la primera vez que se entra al mundo y se repite desde **Configurar ajustes → Tours** o con el botón 🎓 del panel rápido y del monitor.

---

- **Guided tutorial** using Foundry tours, in Spanish and English. **GM tour** (21 steps): sheet switch and settings, settings window, quick panel, features, Sneak Attack/Reckless/Frenzy readied from the sheet, roll settings, rolling, the chat card, both ways to play (OL rules and Automatic Impact), where to choose them, scene monitor, cards, action economy, quick attacks, pending damage, combat, and macros with linked sheets. **Player tour** (11 steps) with what someone running a character uses. It opens sample windows without rolling or changing anything.
- It is offered the first time you enter the world and can be repeated from **Configure Settings → Tours** or with the 🎓 button in the quick panel and the monitor.

## 0.5.0

- **Impacto automático (D&D 2024), una forma alternativa de jugar:** ajuste del mundo *Reglas de ataque*. Todo ataque impacta y el daño se multiplica por **F = (11 + M) / 10**, con **M = bonificador de ataque + 10 − CA**. Ventaja +5 y desventaja −5 a M (leídas también de los estados de dnd5e), cobertura, Agotamiento, dados al ataque (Bendición, Palabras cortantes), crítico automático (CA 0), Rozar (F mínimo 1) y golpe sólido (F ≥ 1) para maestrías. Resistencia **×½** y vulnerabilidad **×2**, redondeo una sola vez al final. La tarjeta muestra CA · M · F y el daño final de cada objetivo. Todo explicado en `docs/IMPACTO-AUTOMATICO.md`.
- **Ataque furtivo, Ataque temerario y Frenesí desde la ficha:** pulsarlos los prepara para el siguiente ataque (antes solo mostraban la descripción). Frenesí exige Furia y activa el temerario; en Impacto hace d6 × bonificador de Furia, y el temerario da ventaja a quien te ataque hasta tu siguiente turno.
- Corregido: las armas sutiles (daga, estoque…) sumaban la FUE aunque la DES fuese mejor.

---

- **Automatic Impact (D&D 2024), an alternative way to play:** world setting *Attack rules*. Every attack hits and damage is multiplied by **F = (11 + M) / 10**, with **M = attack bonus + 10 − AC**. Advantage +5 and disadvantage −5 to M (also read from dnd5e conditions), cover, exhaustion, attack dice (Bless, Cutting Words), auto-crit (AC 0), Graze (F at least 1) and solid hit (F ≥ 1) for masteries. Resistance **×½** and vulnerability **×2**, rounded down once at the end. The card shows AC · M · F and the final damage for each target. Fully explained in `docs/IMPACTO-AUTOMATICO.md`.
- **Sneak Attack, Reckless Attack and Frenzy from the sheet:** clicking them readies them for the next attack (before, they only showed the description). Frenzy requires Rage and turns on Reckless; in Impact it deals d6 × Rage bonus, and Reckless gives attackers advantage against you until your next turn.
- Fixed: finesse weapons (dagger, rapier…) added STR even when DEX was higher.

## 0.4.0

- **Interruptor en la cabecera de la ficha:** encendido (de serie), los ataques de la ficha abren el panel rápido; apagado, esa ficha tira como dnd5e. Al lado, el botón de **ajustes de OL Attack** (la ventana de antes, ya solo para configurar). El HUD del token también abre los ajustes, y el doble clic en una tarjeta del monitor abre la ficha.
- **El monitor de combate se abre solo** al empezar un encuentro (desde el monitor o desde Encuentros de Foundry) y vuelve a «General» al terminarlo; los jugadores lo reciben a la vez. Ya no hace falta la macro.
- **Nadie desaparece del monitor:** salen todos los de la escena (o los que elija el máster) más cualquiera que esté en el encuentro de Foundry. Tirar la iniciativa de uno ya no saca a los demás del combate; «Ini todos» solo tira a quien aún no la tiene.
- **Reiniciar combate** (borra iniciativas, ronda 0, repone acciones) y menú **⋮ de opciones** con nombre: participantes, iniciativas, repetir iniciativa de todos, reiniciar, abrir Encuentros de Foundry y finalizar.
- **Caras en las tarjetas de combate:** retrato de cada personaje y enemigo, con el encuadre del módulo, y fondo más visible. Si una imagen no carga se usa la otra del personaje o se oculta.
- **Macro «OL Vincular fichas» para el máster:** elige dos fichas cualesquiera del mundo (PJ o PNJ) para vincularlas, y quita vínculos desde la misma lista.
- Corregido: una iniciativa sin tirar aparecía como «0».

---

- **Switch in the sheet header:** on (default), the sheet's attacks open the quick panel; off, that sheet rolls as dnd5e. Next to it, the **OL Attack settings** button (the old window, now only for configuration). The token HUD also opens the settings, and double-clicking a monitor card opens the sheet.
- **The combat monitor opens on its own** when an encounter starts (from the monitor or from Foundry's Encounters) and returns to "General" when it ends; players get it at the same time. The macro is no longer needed.
- **Nobody disappears from the monitor:** it shows everyone on the scene (or the GM's pick) plus anyone in the Foundry encounter. Rolling one combatant's initiative no longer removes the others; "Init all" only rolls for those without initiative.
- **Reset combat** (clears initiative, round 0, refreshes actions) and a labelled **⋮ options menu**: participants, initiative, reroll everyone, reset, open Foundry Encounters and end.
- **Faces on combat cards:** each character's and enemy's portrait, with the module's framing, and a more visible background. If an image fails to load, the other one is used or it is hidden.
- **"OL Link sheets" macro for the GM:** pick any two sheets in the world (PC or NPC) to link them, and remove links from the same list.
- Fixed: an unrolled initiative showed as "0".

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
