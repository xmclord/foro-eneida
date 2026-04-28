# CLAUDE.md — Reglas obligatorias del proyecto

## ⛔ REGLA #0 — NO PEREZA TÉCNICA (NO NEGOCIABLE)

PROHIBIDO descartar herramientas o stacks por "miedo a romper lo que funciona"
o "es más rápido por ahora". Si la mejor solución técnica para el resultado
que pide el usuario requiere WebGL, Three.js, GLSL shaders, Lottie, o cualquier
otro stack moderno, se USA. La calidad del entregable manda. Documentar las
elecciones en commits, no rebajar el techo visual por conservadurismo.

Si Claude se encuentra diciendo "tengo limitaciones" sobre algo que es
técnicamente posible (CDN disponibles, librerías abiertas, navegador moderno),
DEBE corregir esa afirmación: la limitación real es de tiempo o de pereza,
nunca técnica. Lo declara explícitamente al usuario y propone el upgrade.

## ⛔ REGLA #0.5 — CONTROL DE CALIDAD VISUAL ITERATIVO (NO NEGOCIABLE)

Verificar NO es "ver que funcione". Verificar es:

1. Implementar el cambio.
2. Recargar Chrome (`cmd+shift+r`).
3. Tomar screenshot.
4. **Evaluar críticamente**: ¿se logra el efecto que el usuario pidió?
   ¿La armonía entre los elementos es la buscada? ¿Hay algo que se vea
   forzado, falso, exagerado, débil, fuera de balance?
5. Si NO está al nivel pedido → **ajustar y volver al paso 1**, sin
   esperar a que el usuario corrija.
6. Repetir hasta tener un resultado entregable.
7. Solo entonces reportar al usuario, con honestidad sobre lo que se
   ve, no sobre lo que el código "debería" hacer.

La intervención del usuario debe ser MÍNIMA, no repetitiva. Claude
ITERA SOLO hasta que el resultado esté en un punto entregable.

JAMÁS afirmar éxito ni pedir aprobación con un resultado que Claude
mismo, mirándolo, identifica como subóptimo.

Esta regla nació porque Claude entregaba versiones débiles forzando al
usuario a corregir 3-4 veces el mismo asunto.

## Identidad de Eneida B. Robinson V.
- UMECIT → ESTUDIANTE (Maestrante en Entornos Virtuales de Aprendizaje)
- Universidad de Panamá (CRU Bocas, Facultad de Enfermería) → PROFESORA
  de Salud Pública (imparte: Salud Pública I, II, III + Sociedad,
  Medio Ambiente y Desarrollo)
- Caja de Seguro Social (Hospital Dr. Raúl Dávila Mena, Changuinola) →
  ENFERMERA

NUNCA escribir "Profesora UMECIT" — es FALSO. En UMECIT es estudiante.

## Paleta estricta
Permitidos: #13216D (navy), #288833 (verde), #0A7586 (teal), #FFFFFF,
#0E1324 (carbón), #C9A23B (dorado SOLO como hairline).
PROHIBIDOS: amarillo, crema, beige, vino tinto, burdeos.

## Imágenes — REGLAS
1. Calidad máxima: nunca recomprimir bajo 90%.
2. Color natural: NO velos navy planos sobre fotos.
3. Eneida es protagonista: su cara NUNCA tapada por cards.
4. No cortar a Eneida.
5. No repetir misma foto en slides consecutivos.

## Logos — REGLAS
1. Si la hero photo YA contiene logos institucionales (UMECIT, UP en el
   fondo del set), NO duplicar como UI flotante.
2. Nunca logo blanco aislado sobre fondo oscuro sin contenedor.
3. UMECIT = sello programa, UP = sello docente, CSS = sello asistencial.

## UI
- Botón ♪ esquina SUPERIOR derecha (las flechas reveal.js van abajo).

## Auto-auditoría obligatoria
Después de CADA cambio: ejecutar audit.js, leer screenshots, verificar
contra checklist, iterar hasta que pase. Reportar iteraciones.
