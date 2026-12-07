# Impacto automático (D&D 2024) en MR- OL Attack

*English below.*

Desde la 0.7.0 es **la única regla de ataque** del módulo (las reglas caseras de OL —competencia al daño, ventaja que tira el daño dos veces, defensa CA − 10, resistencia −33 %— quedaron obsoletas). **Todo ataque impacta** y el daño se multiplica por un factor **F** que sale de comparar el bonificador de ataque con la CA del objetivo.

## Cómo calcula

| Paso | Regla |
|---|---|
| Margen | **M = A + 10 − CA**. A es el bonificador de ataque que muestra la ficha de dnd5e (PJ y monstruos: el del bloque de estadísticas). |
| Factor | **F = (11 + M) / 10**, nunca negativo, sin tope. M −1 → F 1; M 0 → 1,1; M +5 → 1,6; M −11 → 0. |
| Ventaja / desventaja | **+5 / −5 a M**. No se acumulan y se anulan entre sí, como en 5e. |
| Dados al ataque | Bendición, Inspiración bárdica…: campo **Dado al ataque** del panel (`1d4`). Palabras cortantes: con signo menos (`-1d6`). Se tiran y se suman a M. |
| Cobertura | Media −2, tres cuartos −5 a M (selector **Cobertura** del panel). |
| Agotamiento | −2 × nivel a M (se lee de la ficha). Ya no resta al daño. |
| Daño | Tirada completa **+ extras del ataque** (Ataque furtivo, Furia, Frenesí, Maldición, dados extra, bonificador de característica) **× F** → resistencia **×½** → vulnerabilidad **×2** → inmunidad ×0 → **redondeo hacia abajo una sola vez**, al final. |
| Competencia | No se suma al daño: ya está dentro de A. |
| Críticos | No hay 20 ni 1 naturales. **Crítico automático**: objetivo Paralizado o Inconsciente a 5 pies con un ataque cuerpo a cuerpo = **CA 0** + la ventaja que ya da ese estado (F 3,1 con +5). |
| Golpe sólido | **F ≥ 1**. Las maestrías y los efectos gratuitos solo se aplican con golpe sólido (la tarjeta lo indica por objetivo). Los efectos con coste o con salvación se aplican siempre. |
| Rozar (Graze) | Si el arma tiene la maestría Rozar y el personaje la domina, **F mínimo 1**. |
| Sin ataque | Conjuros de salvación, curación y daño automático (Proyectil mágico): **F = 1**, con resistencia ×½ y vulnerabilidad ×2. |

## Ventaja y desventaja automáticas (sección 4.3 del informe)

Se leen de los estados de dnd5e al tirar, por objetivo, y la tarjeta muestra la lista:

- **Atacante** Cegado, Envenenado, Derribado, Apresado o Asustado → desventaja. Atacante Invisible o **Escondido** → ventaja.
- **Ataque a distancia** con un enemigo consciente a 1,5 m del atacante → desventaja. **Más allá del alcance normal** del arma → desventaja.
- **Arma pesada** sin Fuerza 13 (cuerpo a cuerpo) o Destreza 13 (a distancia) → desventaja.
- **Objetivo** Cegado, Apresado, Aturdido, Paralizado, Petrificado o Inconsciente → ventaja. Objetivo Invisible o Esquivando → desventaja.
- **Objetivo Derribado**: ventaja a 5 pies, desventaja más lejos.
- **Objetivo que usó Ataque temerario** → ventaja contra él hasta el inicio de su siguiente turno.

Lo demás (Ayuda, atacante agarrado que ataca a otro, rasgos de monstruo…) se marca con los botones **Ventaja** o **Desventaja**, que cuentan como una fuente más.

## Rasgos

- **Ataque furtivo, Ataque temerario y Frenesí**: al pulsarlos en la ficha ya no salen solo como explicación: quedan **preparados para el siguiente ataque** (aviso y línea «Preparado para este ataque» en el panel) y se gastan con él. Pulsar otra vez los quita. También se pueden marcar en el panel del arma.
- **Furia**: como siempre, activa hasta quitarla; su bonificador se suma al daño antes de ×F.
- **Frenesí**: exige estar en Furia (si no, avisa y no se aplica) y **activa Ataque temerario** solo. Daño extra **d6 × bonificador de Furia** (2d6 a nivel 3).
- **Ataque temerario**: +5 a M en tus ataques **de Fuerza** y, hasta el inicio de tu siguiente turno, quien te ataque tiene ventaja.
- Pulsar el arma sin rasgos preparados da un ataque normal con su característica (Sutil usa la mejor de FUE y DES), con ventaja o desventaja si se elige.

## Situación del ataque: mapa o casilla

El panel del arma enseña, **antes de tirar**, el golpe medio contra la CA de cada objetivo marcado y el % con Atacar, Ventaja y Desventaja, las fuentes de ventaja y lo que lee del mapa. Se actualiza al marcar objetivos o mover tokens.

Debajo, **Situación del ataque** permite decidir a mano todo lo que depende del mapa o de la posición. Cada opción empieza en **Automático** (entre paréntesis, lo que lee el módulo); si no hay tokens o el mapa no refleja la situación, **Sí** o **No** mandan:

- **Distancia**: a 1,5 m / alcance normal (o a tu alcance) / alcance largo (desventaja) / fuera de alcance (0 %).
- **El objetivo no te ve** (ventaja) y **No ves al objetivo** (desventaja): oscuridad, niebla, Mirada del diablo…
- **Enemigo a 1,5 m** (solo ataques a distancia), **Aliado a 1,5 m del objetivo** (para Ataque furtivo), **Asustado con la fuente a la vista**, **Crítico automático** (solo cuerpo a cuerpo: CA 0 + ventaja).
- **CA del objetivo sin token**: la tarjeta calcula el % con esa CA.
- Casillas: **Ayuda**, **Agarrado y ataco a otro**, **Golpe brutal**, **Puntería sin par**, **Repetir el d20** (se repite el daño y queda el mejor) y **Fallo automático**.

Si un rasgo no cumple su requisito, el panel y la tarjeta avisan: Temerario sin Fuerza, Frenesí sin Furia, Golpe brutal sin Temerario o con desventaja, Furtivo sin arma sutil/a distancia o sin ventaja ni aliado.

## Aplicar el daño

El **número grande** de la tarjeta es el **daño final** contra el objetivo (con varios, uno por objetivo). Debajo, cada tipo de daño con su cuenta, la **tirada completa** y, por objetivo, `daño × %`, golpe medio contra CA, sólido/flojo, las fuentes de ventaja y lo leído del mapa. El daño de otras actividades del objeto (p. ej. una salvación) **no se multiplica** y lo indica.

Orden al aplicar: **% → reacción → resistencia ½ → vulnerabilidad ×2 → redondeo hacia abajo una vez**. Cuentan también la reducción fija de la ficha (dnd5e *Modificación de daño*) y el **umbral de daño** (por debajo, 0). En la vista previa cada objetivo tiene **Reacción**: *Mitad* (Esquiva asombrosa) o *Restar* (Desviar ataques, Desviar proyectiles…). Si la CA del objetivo cambió (Escudo), el % se recalcula. El daño pendiente del monitor guarda el % de cada objetivo y enseña el daño final.

**Botón Reacción en la tarjeta** (0.9.0): cada objetivo con reacciones en su ficha lo tiene. Escudo (+5 CA, recalcula el %), Parada (+competencia), Esquiva asombrosa (mitad), Desviar ataques (−1d10 + DES + nivel de monje) y Aguante de piedra (−1d12 + CON) vienen puestas; cualquier otra reacción se elige con su efecto y valor a mano. Gasta la reacción y el espacio o el uso, cambia el número de la tarjeta y el daño pendiente, y la vista previa la trae marcada. Lo aplicado desde la tarjeta sale de los pendientes; al acabar cada ronda, si queda algo, el monitor avisa.

## Golpe sólido, Ataques estudiados y Puntería sin par

- **Golpe sólido** (100 % o más): maestrías y efectos secundarios gratuitos. Los efectos con coste o salvación se aplican siempre. Rozar, con 100 % o más. La fila del objetivo trae **Maestría: …** si el atacante domina el arma (o «sin maestría»): Derribar tira la salvación de CON (CD 8 + característica + competencia) y tumba; Debilitar (desventaja en su siguiente ataque, hasta el inicio de tu siguiente turno) y Hostigar (ventaja en tu siguiente ataque contra él, hasta el final de tu siguiente turno) se gastan al usarse; Empujar mueve el token 3 m; Ralentizar resta 3 m a sus velocidades hasta el inicio de tu siguiente turno; Hendir abre el segundo ataque sin característica al daño; Mella hace que el ataque con la otra mano no gaste la adicional.
- **Ataques estudiados** (Guerrero): tras un golpe flojo, el siguiente ataque contra ese objetivo tiene ventaja sola (hasta el final de tu siguiente turno).
- **Puntería sin par**: la casilla convierte un golpe flojo en 110 %.
- **Golpe brutal**: renuncia a la ventaja, suma su dado (1d10; 2d10 a nivel 17), que también se multiplica; su efecto va con golpe sólido.

## Áreas

Los conjuros y rasgos con área tienen **Colocar área** en el panel. Al soltarla, todo token que **toca** pasa a ser objetivo; la tarjeta pide las salvaciones y aplica el daño, que no se multiplica por el %.

## Lo que se queda a mano

- **Flecha ácida** (la parte retardada solo con golpe sólido, sin multiplicar), **salto de Orbe cromático** (vuelve a tirar contra el segundo objetivo), **Vorpal** (×1,5) y **Afilada** (×0,7 y d20 aparte).
- Empujar no mira muros ni otros tokens: si choca con algo, el máster lo recoloca.

---

# Automatic Impact (D&D 2024) in MR- OL Attack

Since 0.7.0 it is **the module's only attack rule** (the old OL house rules —proficiency to damage, advantage rolling damage twice, AC − 10 defense, −33% resistance— are obsolete). **Every attack hits** and damage is multiplied by a factor **F** that comes from the attack bonus against the target's AC.

## How it works

| Step | Rule |
|---|---|
| Margin | **M = A + 10 − AC**. A is the attack bonus shown on the dnd5e sheet (monsters: the stat-block bonus). |
| Factor | **F = (11 + M) / 10**, never negative, no cap. M −1 → F 1; M 0 → 1.1; M +5 → 1.6; M −11 → 0. |
| Advantage / disadvantage | **+5 / −5 to M**. They don't stack and cancel out, as in 5e. |
| Attack dice | Bless, Bardic Inspiration…: the panel's **Attack die** field (`1d4`). Cutting Words: with a minus sign (`-1d6`). Rolled and added to M. |
| Cover | Half −2, three-quarters −5 to M (panel **Cover** selector). |
| Exhaustion | −2 × level to M (read from the sheet). It no longer reduces damage. |
| Damage | Full roll **+ attack extras** (Sneak Attack, Rage, Frenzy, Hex, extra dice, ability modifier) **× F** → resistance **×½** → vulnerability **×2** → immunity ×0 → **round down once**, at the end. |
| Proficiency | Not added to damage: it's already in A. |
| Crits | No natural 20s or 1s. **Auto-crit**: Paralyzed or Unconscious target within 5 ft with a melee attack = **AC 0** + the advantage that condition already grants (F 3.1 at +5). |
| Solid hit | **F ≥ 1**. Masteries and free effects only apply on a solid hit (the card shows it per target). Costed or save effects always apply. |
| Graze | If the weapon has the Graze mastery and the character has it, **F at least 1**. |
| No attack roll | Save spells, healing and automatic damage (Magic Missile): **F = 1**, with resistance ×½ and vulnerability ×2. |

## Automatic advantage and disadvantage (report section 4.3)

Read from dnd5e conditions when rolling, per target; the card lists them:

- **Attacker** Blinded, Poisoned, Prone, Restrained or Frightened → disadvantage. Attacker Invisible or **Hiding** → advantage.
- **Ranged attack** with a conscious enemy within 5 ft of the attacker → disadvantage. **Beyond the weapon's normal range** → disadvantage.
- **Heavy weapon** without Strength 13 (melee) or Dexterity 13 (ranged) → disadvantage.
- **Target** Blinded, Restrained, Stunned, Paralyzed, Petrified or Unconscious → advantage. Target Invisible or Dodging → disadvantage.
- **Prone target**: advantage within 5 ft, disadvantage farther away.
- **Target that used Reckless Attack** → advantage against it until the start of its next turn.

Everything else (Help, a grappled attacker attacking someone else, monster traits…) uses the **Advantage** or **Disadvantage** buttons, which count as one more source.

## Features

- **Sneak Attack, Reckless Attack and Frenzy**: clicking them on the sheet no longer just shows the description: they are **readied for the next attack** (notice plus a "Readied for this attack" line in the panel) and spent with it. Click again to cancel. They can also be ticked in the weapon's panel.
- **Rage**: as before, on until you end it; its bonus is added to damage before × F.
- **Frenzy**: requires Rage (otherwise you get a warning and it doesn't apply) and **turns on Reckless Attack** by itself. Extra damage **d6 × Rage bonus** (2d6 at level 3).
- **Reckless Attack**: +5 to M on your **Strength** attacks and, until the start of your next turn, attackers have advantage against you.
- Clicking the weapon with nothing readied gives a plain attack with its ability (Finesse uses the better of STR and DEX), with advantage or disadvantage if chosen.

## Attack situation: map or checkbox

The weapon panel shows, **before rolling**, the average hit vs each targeted token's AC and the % with Attack, Advantage and Disadvantage, the advantage sources and what it reads from the map. It updates when you target tokens or move them.

Below, **Attack situation** lets you decide by hand anything that depends on the map or position. Each option starts on **Auto** (in brackets, what the module reads); with no tokens, or when the map doesn't show the situation, **Yes** or **No** win:

- **Distance**: within 5 ft / normal range (or within reach) / long range (disadvantage) / out of range (0 %).
- **The target can't see you** (advantage) and **You can't see the target** (disadvantage): darkness, fog, Devil's Sight…
- **Enemy within 5 ft** (ranged attacks only), **Ally within 5 ft of the target** (for Sneak Attack), **Frightened with the source in sight**, **Automatic crit** (melee only: AC 0 + advantage).
- **Target AC without a token**: the card works out the % with that AC.
- Checkboxes: **Help**, **Grappled and attacking someone else**, **Brutal Strike**, **Peerless Aim**, **Reroll the d20** (reroll the damage, keep the best) and **Automatic miss**.

If a feature misses its requirement, the panel and card warn you: Reckless without Strength, Frenzy without Rage, Brutal Strike without Reckless or with disadvantage, Sneak Attack without a finesse/ranged weapon or without advantage or an ally.

## Applying damage

The card's **big number** is the **final damage** against the target (with several, one per target). Below, each damage type with its sum, the **full roll** and, per target, `damage × %`, average hit vs AC, solid/weak, the advantage sources and the map reading. Damage from the item's other activities (e.g. a save) **is not multiplied** and says so.

Order on apply: **% → reaction → resistance ½ → vulnerability ×2 → round down once**. The sheet's flat reduction (dnd5e *Damage Modification*) and the **damage threshold** (below it, 0) also count. In the preview each target has **Reaction**: *Half* (Uncanny Dodge) or *Reduce* (Deflect Attacks, Deflect Missiles…). If the target's AC changed (Shield), the % is recalculated. The monitor's pending damage keeps each target's % and shows the final damage.

**Reaction button on the card** (0.9.0): every target with reactions on its sheet gets one. Shield (+5 AC, recalculates the %), Parry (+proficiency), Uncanny Dodge (half), Deflect Attacks (−1d10 + DEX + monk level) and Stone's Endurance (−1d12 + CON) come preset; any other reaction is picked with its effect and value by hand. It spends the reaction and the slot or use, changes the card's number and the pending damage, and the preview comes with it set. Damage applied from the card leaves the pending list; at the end of each round, if something is left, the monitor prompts.

## Solid hit, Studied Attacks and Peerless Aim

- **Solid hit** (100 % or more): masteries and free secondary effects. Effects with a cost or a save always apply. Graze, at 100 % or more. The target's row shows **Mastery: …** if the attacker has mastery of the weapon (or "no mastery"): Topple rolls the CON save (DC 8 + ability + proficiency) and knocks prone; Sap (disadvantage on its next attack, until the start of your next turn) and Vex (advantage on your next attack against it, until the end of your next turn) are spent when used; Push moves the token 10 ft; Slow takes 10 ft off its speeds until the start of your next turn; Cleave opens the second attack with no ability modifier to damage; Nick makes the off-hand attack not spend the bonus action.
- **Studied Attacks** (Fighter): after a weak hit, your next attack against that target gets advantage automatically (until the end of your next turn).
- **Peerless Aim**: the checkbox turns a weak hit into 110 %.
- **Brutal Strike**: forgoes advantage, adds its die (1d10; 2d10 at level 17), also multiplied; its effect applies on a solid hit.

## Areas

Spells and features with an area get **Place area** in the panel. When you drop it, every token it **touches** becomes a target; the card calls for saves and applies damage, which is not multiplied by the %.

## Left to the table

- **Acid Arrow** (delayed part only on a solid hit, unmultiplied), **Chromatic Orb leap** (roll again against the second target), **Vorpal** (×1.5) and **Sharpness** (×0.7 and a separate d20).
- Push doesn't check walls or other tokens: if it bumps into something, the GM moves it back.
