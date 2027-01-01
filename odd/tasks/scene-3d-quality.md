# Feature: scene-3d-quality — personaje y gato con más detalle y parecido

Mejorar la calidad del diorama voxel (Mateo, gato, animaciones) en celular y escritorio, sobre `feat/scene-3d`.
No se publica en `main` hasta que Mateo vea el resultado en un preview. Referencias locales (nunca se commitean): `img/yo/`, `img/mi gato/`.

## Specs

- **S1 Más cubitos y más chicos:** "como que los cuadraditos se vean mejor y demás, que tenga más calidad ... que sean, entre comillas, como más píxeles los cuadraditos, que sean más cantidad". Sigue siendo estilo voxel: se tienen que ver los cubos.
  - Cabeza de Mateo y gato: cubos de alrededor de la mitad del tamaño actual. Cuerpo y manos: lo que haga falta para que no desentonen.
  - Sombreado de contacto (ambient occlusion) horneado por vértice, para que se lean mechones, pliegues y rasgos.
- **S2 Parecido a Mateo:** "que se parezca más a mí". Según `img/yo/`:
  - Manda el video del 31/12 (`img/yo/video-2027-*.jpg`); las fotos anteriores completan.
  - Pelo casi negro, con volumen redondeado arriba y textura. Flequillo en mechones desparejos peinado hacia los costados, con un hueco en triángulo que deja ver la frente; llega justo arriba de las cejas. Laterales cortos y degradados arriba de las orejas, con las orejas a la vista. Largo atrás que baja por la nuca y asoma detrás de las orejas (mullet).
  - Cara ovalada con mandíbula definida. Cejas muy gruesas, oscuras y casi rectas, cerca de los ojos. Ojos almendrados marrón oscuro, algo caídos. Nariz recta y marcada.
  - **Bigote marcado** ("Tengo ahora el bigote un poquito más marcado"): castaño oscuro, tupido, más ancho que la boca, partido al medio y con las puntas apenas hacia abajo. Tiene que leerse desde el encuadre general.
  - Sombra de barba muy leve en el mentón. Las patillas no deben leerse como barba.
  - Expresión amable, con una sonrisa leve (hoy se ve serio).
  - Arito plateado en su oreja izquierda y cadenita plateada en el cuello.
  - Se mantienen: buzo verde bosque con capucha, cordones y bolsillo; jean gris oscuro; zapatillas crema.
- **S3 Parecido al gato:** "y a mi gato". Según `img/mi gato/`:
  - Gris atigrado con rayas suaves en la parte de arriba de la cabeza, alrededor de los ojos y en el lomo (como una montura); cola gris oscura con anillos.
  - Franja blanca que baja de la frente entre los ojos y se abre en el hocico. Hocico, mentón, cuello, hombros, pecho, panza y patas blancos.
  - Ojos grandes verde-amarillentos con pupila grande y delineado oscuro. Nariz rosada con pecas mínimas. Orejas grandes, rosadas por dentro, con la muesca en la punta de la izquierda. Bigotes blancos.
  - Cuerpo robusto.
- **S4 Animaciones:** "no sé si las animaciones se pueden hacer un poco distintas o... variar un poco, a ver no sé cosas que se te ocurran". Propuesta elegida:
  - Mateo parpadea, mira alrededor y cada tanto hacia la cámara, teclea con las dos manos y de vez en cuando toma un mate.
  - El gato parpadea lento, mueve las orejas y la cola, gira la cabeza y cada tanto mira a Mateo.
  - Al tocar: Mateo saluda y sonríe; el gato salta y saca la lengua (como en la foto); el mate larga vapor.
  - Las acciones se alternan sin un ciclo obvio y nunca chocan entre sí. Con `prefers-reduced-motion` todo queda quieto.
- **S5 Celular y notebook:** "para que se pueda usar también en el teléfono y usarlo también en el not, porque las dos formas se vea bien".
  - Sin perder fluidez ni encuadres actuales: 60 fps en iPhone, y las cinco ventanas pintadas antes de cerrar el loader.
  - Presupuesto: la escena completa no supera 350.000 triángulos por pasada; la tarea más larga al cargar, con CPU 4x más lenta, no supera 900 ms (hoy unos 480 ms en dev).

## Tasks

- T1 · S1 S5 · worker · motor de voxels: malla con solo caras visibles + AO horneado, y el gato en su propio archivo · 0036bea ✅
- T2 · S1 S2 · worker · modelo de Mateo · 25af148 ✅
- T3 · S1 S3 · worker · modelo del gato · 74ff8a5 ✅
- T4 · S4 · worker · animaciones
- T5 · S5 · inline · verificación, rendimiento y preview para Mateo

## Log

- **L1** (pedido original): "Bueno, lo que quiero que hagas es que me ayudes a mejorar mucho más el personaje, como que los cuadraditos se vean mejor y demás, que tenga más calidad y todo eso, que sean, entre comillas, como más píxeles los cuadraditos, que sean más cantidad y que se parezca más a mí y a mi gato. Ahí después te voy a cargar de vuelta las imágenes mías y de mi gato como referencia para que tengas una idea y que... no sé si las animaciones se pueden hacer un poco distintas o... variar un poco, a ver no sé cosas que se te ocurran de cómo mejorar el 3D de la página para que se pueda usar también en el teléfono y usarlo también en el not, porque las dos formas se vea bien no sé, me ocurre cómo hacerlo específicamente quiero avanzar con eso"
- **L2:** Se arranca con las fotos que ya están en `img/`; si Mateo sube otras, se ajusta S2/S3.
- **L3:** "Te agregué un video de mí ... súper actualizado porque es de ayer a la noche ... Tengo ahora el bigote un poquito más marcado para que lo veas una de las diferencias y el corte de pelo no sé si es exactamente el mismo". Del video se sacaron 6 capturas; S2 actualizado. La ropa del video (remera blanca, morral, bermuda y zapatillas negras) no se pidió para el personaje: sigue el buzo verde.
