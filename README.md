# Foro 1 · Comunicación en EVA

Presentación cinemática para el Foro 1 de la Maestría en Entornos Virtuales de Aprendizaje (UMECIT) — Eneida B. Robinson V.

## Vista en vivo

Una vez publicado en GitHub Pages, la presentación estará disponible en:

```
https://xmclord.github.io/foro-eneida/
```

(Reemplaza `xmclord` por tu usuario de GitHub.)

## Embeber en Moodle

Pega este bloque HTML dentro de un recurso "Etiqueta" o en el editor de texto enriquecido:

```html
<div style="position:relative; width:100%; aspect-ratio:16/9; max-width:1200px; margin:0 auto;">
  <iframe
    src="https://xmclord.github.io/foro-eneida/"
    style="position:absolute; inset:0; width:100%; height:100%; border:0;"
    allow="autoplay; fullscreen"
    allowfullscreen>
  </iframe>
</div>
```

El `aspect-ratio: 16/9` hace que el iframe se redimensione automáticamente con el viewport — laptop, tablet o móvil — sin dejar bandas de fondo dentro del recurso.

## Stack técnico

- Three.js r160 (CDN) para shaders GLSL: agua, fuego, focos teatrales, sea shimmer, arc glow, thread lines
- GSAP 3 (CDN) para transiciones
- Howler 2 (CDN) para audio reactivo

## Desarrollo local

```bash
cd foro-eneida
python3 -m http.server 8000
# abrir http://localhost:8000
```
