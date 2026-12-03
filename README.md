# El Pueblo de los Sueños de Papá Noel

Experiencia navideña explorable construida como sitio estático con HTML, CSS y JavaScript Canvas. No requiere Flask, Python, paquetes ni servidor de aplicaciones.

## Abrir el proyecto

- Abre `index.html` directamente en el navegador, o
- Abre la carpeta en VS Code y usa una extensión de servidor estático, como Live Server.

## Características

- Escenario isométrico de noche azul con nieve en varias profundidades, aurora, luna fría, estrellas, bruma baja animada, partículas brillantes y caminos nevados.
- Ocho siluetas arquitectónicas propias: casa de Santa, panadería, tienda de juguetes, correo, posada, taller, residencias y ayuntamiento con reloj.
- Fachadas de madera, piedra y ladrillo con vetas, juntas y vigas; cubiertas nevadas, cristales con reflejos cálidos, puertas con herrajes y coronas, balcones, faroles y chimeneas con humo animado.
- Árboles con ramas nevadas que se balancean, banderines movidos por el viento, reflejos dinámicos en el hielo y huellas temporales al caminar.
- Personajes dibujados por capas en Canvas: Santa recorre el pueblo, saluda y entrega regalos; los habitantes pasean y conversan, y los renos se desplazan con marcha animada.
- Personaje controlable con W A S D o flechas; Shift permite correr.
- Escenario con cámara fija para que el pueblo no se desplace mientras exploras; el personaje queda dentro del área visible.
- Movimiento con W A S D, flechas, clic o toque en el camino, y arrastrando el personaje; en móvil el arrastre no desplaza el paisaje.
- Zoom progresivo, encuadre inicial ampliado en escritorio y navegación entre las zonas del valle.
- Presentación cinematográfica centrada en el mundo interactivo, con ayudas discretas y controles integrados como HUD.
- Edificios y personajes interactivos con fichas temáticas acordes a cada lugar o encuentro.
- Paneles y fichas con textura de papel, cintas color vino y detalles dorados de postal navideña.
- Recorrido organizado en postales legibles de tres columnas con selección de alto contraste.
- Secretos que aparecen al explorar sus alrededores y descubrimientos que actualizan el recorrido.
- Controles para alternar entre nieve ligera y nevada intensa.
- Santa y renos en el cielo, aldeanos, muñeco de nieve y renos en el bosque.
- Seis lugares que se descubren al caminar o seleccionando la lista.
- Mapa del pueblo, regalos aleatorios y tarjeta personalizable.
- Reproducción en bucle de `Navi.mp3` mediante el botón ♫.
- Diseño responsive para computadora y móvil.

## Controles

- W A S D o flechas: caminar.
- Shift + movimiento: correr.
- Clic o toque en el suelo: mover al personaje.
- Clic o toque en edificios, lugares o personajes: abrir una ficha temática.
- Arrastrar o deslizar sobre el escenario: mover al personaje; el paisaje permanece fijo.
- Botones + / −: acercar o alejar progresivamente.
- Botón ❄: alternar nieve ligera y nevada intensa.
- Botón ♫: activar o pausar la música.
- Botón ⛶: pantalla completa.
- Lista lateral: viajar a un lugar y ver su ficha.

## Publicar en Render

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. En Render, conecta el repositorio mediante **New > Blueprint** para que aplique la configuración de `render.yaml`.
3. Si prefieres crear el servicio manualmente, elige **New > Static Site** y configura:
   - **Build Command:** `echo "No build required"`
   - **Publish Directory:** `.`
4. Despliega el sitio. No necesita comando de inicio, backend, Flask ni variables de entorno.

El proyecto no usa Flask ni requiere un backend de Python.

Google Fonts requiere conexión a Internet; sin conexión se usan fuentes de respaldo. El audio comienza al pulsar el botón de música.

## Estructura

```text
Christmas_Village_Pro/
├── index.html
├── Navi.mp3
├── render.yaml
├── README.md
└── static/
    ├── css/
    │   └── styles.css
    └── js/
        └── world.js
```
