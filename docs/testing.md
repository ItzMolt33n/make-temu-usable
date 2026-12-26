# Comprobación de 0.2.1

Última revisión: 26 de diciembre de 2026, en Windows con Google Chrome de escritorio y Node.js 24.

| Tipo de prueba | Qué demuestra |
| --- | --- |
| [Suite sin conexión](#qué-se-comprobó) | Las reglas funcionan con páginas sintéticas. |
| [Páginas guardadas](#páginas-reales-guardadas-sin-conexión) | Las reglas reconocen HTML real de Temu, sin sus scripts. |
| [Tienda real](#tienda-real) | La extensión funciona en Temu México con sesión iniciada. |

## Ejecutar la suite

```sh
npm install
node tests/run.cjs
node tests/catalog.cjs
```

La suite bloquea las solicitudes HTTP(S), usa perfiles temporales de Chrome y vuelve a generar el ZIP, la copia de desarrollo, las capturas y [results.json](results.json). Necesita Google Chrome instalado. Se comprobó en una copia limpia, instalada con `npm install` y las versiones de `package.json`.

## Qué se comprobó

| Caso | Resultado | Aserción o evidencia |
| --- | --- | --- |
| Panel | Pasó | `tests/run.cjs` usa la extensión y el almacenamiento reales. Un único control, Intro y Espacio, foco conservado, estado anunciado, clics rápidos, fallo de guardado en ambos idiomas y estado desactivado tras cerrar y reabrir Chrome. |
| Migration | Pasó | Original, Suave, Enfoque, valores no válidos e instalación nueva. Leer no escribe. Tras el primer clic solo queda `mtuEnabled`. |
| Site | Pasó | `tests/site.cjs` carga la extensión real en páginas sintéticas servidas localmente bajo la dirección de la tienda. Dos pestañas a la vez, sin recargar, con el mismo botón de compra, color, cantidad y precios. Sin marcas propias al restaurar. Ningún fotograma muestra la presentación original antes de limpiar. Página desconocida visible tras el límite. Pago sin intervenir. |
| T01 | Pasó | `tests/store.cjs` comprueba MX$185.11, 4.4 y 620 reseñas. Desaparece la etiqueta repetida de 87 % y queda la acción completa. Miniaturas y ampliación siguen operativas. |
| T02 | Pasó | Con y sin limpieza se leen MX$160 para el primer pedido y MX$240 después. |
| T03 | Pasó | Envío gratis, entrega del 3 al 19 de enero y crédito de MX$35 por retraso. El precio sigue intacto. |
| T04 | Pasó | La segunda ficha conserva «Desde», «con cupón», la unidad, «100 % algodón» y la fecha. Se verifica la animación original y la preferencia de movimiento reducido. |
| T05 | Pasó | Tras ordenar y filtrar, el aviso Incentivized Review sigue en su artículo y la tarjeta patrocinada conserva su etiqueta. |
| T06 | Pasó | El cambio de S a M produce una única mutación del precio. Cambia el inventario. L está deshabilitada y el agotamiento desactiva la acción. |
| T07 | Pasó | Intro, Tab y Escape permiten usar el diálogo de color. El motor suspende la presentación, vuelve el foco visible al activador y se puede desplazar la página. |
| T08 | Pasó | El flotante solo se oculta si la alternativa funciona y está visible. Reaparece con condición propia, enlace fuera de pantalla, deshabilitado o ausente. Se abre el carrito ficticio. |
| T09 | Pasó | Diez cambios rápidos terminan en la presentación original. Se comparan el HTML, la identidad del botón y la talla M. Se cuentan tres observadores del motor en activo y cero al restaurar. |
| T10 | Pasó | Cambio de producto, resultados, pago, atrás, adelante, rutas que no corresponden al DOM y sustitución de raíz sin recargar. |
| T11 | Pasó | Una insignia reutilizada para una restricción vuelve a mostrarse. También se comprueban controles, avisos y contenido mixto añadidos a otra región. |
| T12 | Pasó | `tests/run.cjs` abre dos fichas de desarrollo y el panel con almacenamiento real. Verifica posición de desplazamiento distinta de cero, selección, sincronía, similares y reapertura. |
| T13 | Pasó | Panel en español con ficha inglesa y viceversa. El panel y la descripción aparecen en francés, alemán, italiano y portugués de Brasil y de Portugal. Chrome en polaco los muestra en inglés. |
| T14 | Pasó | Ruta desconocida, título ausente, excepción en una regla, y fallo de identificación. |
| T15 | Pasó | Las recomendaciones aparecen tras 800 ms. Se ocultan con la limpieza, se ven sin ella y el contador de observaciones se estabiliza durante 250 ms. |
| T16 | Pasó | `tests/package.cjs` abre el ZIP, comprueba CRC, contenido binario, 22 rutas permitidas, referencias, iconos, mensajes y permiso único. Compara las cinco imágenes con el logo del autor a cada tamaño. La suite registra cero solicitudes externas observadas de las páginas de prueba y solo la clave prevista en el almacenamiento. |

## Páginas reales guardadas, sin conexión

Tres fichas de Temu México guardadas desde Chrome se abrieron en un perfil aislado, sin scripts de la tienda y con la red bloqueada. Una trae etiquetas de tienda oficial, vendedor estrella y más vendido. Otra, una oferta relámpago con contador. La tercera se envía desde el vendedor y usa «Comprar ahora», otra clasificación y otras etiquetas. Se ocultan las franjas, las etiquetas, el botón de compra repetido, la tarjeta de tienda y la barra flotante. Se conservan precio, variante, cantidad, envío, entrega, mínimo y un botón de compra. Los archivos no se incluyen en el proyecto. Sus patrones, anonimizados, están en `tests/catalog.cjs`.

También se probó una cuarta ficha guardada con dos botones «Añadir al carrito». Queda uno, junto a la cantidad.

El carrito lateral se probó con un producto añadido de forma sintética, porque todas las páginas guardadas lo tenían vacío.

Una quinta ficha guardada, con ranking sin etiqueta accesible, descuento con plazo y «Comprar ahora» promocional, se limpia y se restaura completa.

También se probaron las portadas guardadas de México y Estados Unidos. Quedan el encabezado y los productos. Ambas se restauran completas.

También se probó una página de carrito guardada, con un producto disponible y cuatro no disponibles. No se pulsó ningún botón en la tienda. Una segunda copia del carrito, con el botón de pago activo, un contador y bloques en posición `relative`, también quedó limpia y se restauró completa.

También se probó una búsqueda guardada con 40 resultados. Se ocultan los anuncios, las etiquetas, los contadores de ventas y el acceso a ofertas del día. Se conservan foto, nombre, precio, precio de referencia, existencias bajas, calificación, fecha de llegada, filtros y botón de carrito.

Ninguna página guardada contiene una ventana emergente. El cierre de ventanas promocionales solo se probó con ejemplos sintéticos.

## Tienda real

Temu México, con sesión iniciada, en español y a 1920 px. Se añadió un producto de prueba al carrito y se retiró al final. No se realizó ninguna compra.

| Página | Comprobado |
| --- | --- |
| Portada | Productos y precios visibles. Las existencias quedan fijas: 11 tarjetas medidas durante 12 segundos, sin huecos. |
| Búsqueda | Filtro de color y «Ver más», de 40 a 80 resultados. Anuncios y etiquetas de ventas ocultos. |
| Dos fichas | Color, talla, reseñas, detalles y precio desplegable. «Comprar ahora» sigue en su sitio tras elegir color. La ventana de envío sigue abierta tras 12 segundos. |
| Botón de cantidad | Tras añadir, los signos − y + se ven y cambian la cantidad de 1 a 2 y de vuelta. |
| Carrito | Cantidad, selección, eliminación y totales. La etiqueta de impuesto y el aviso sobre el precio se leen. |
| Una categoría, «Artículos más vendidos» y «Lo nuevo» | Se limpian. En las dos listas los anuncios se ocultan sin dejar huecos. |
| Menú del encabezado | «Lo nuevo», «Categorías» y el carrito se leen al pasar el cursor. |
| Restaurar y Limpiar | Un clic en el panel cambió tres pestañas a la vez: ficha, categoría y portada. Cero marcas propias al restaurar. El color elegido y el precio no cambiaron. |

La 0.2.1 corrige dos fallos de la versión anterior que aparecieron en esta prueba: no limpiaba las categorías, «Artículos más vendidos» ni «Lo nuevo», y dejaba ilegible parte del menú al pasar el cursor.

**Sin comprobar en la tienda:** Estados Unidos, otros idiomas, otras anchuras y la etiqueta «MÁS RECOMPRADOS», que no apareció.

## Límites

- `tests/layout.cjs` recorre 1920, 1280 y 768 px, al 100 % y al 200 % de zoom, y exige un contraste de al menos 4.5 a 1 en el texto principal. No equivale a una auditoría de accesibilidad.
- El panel se abre como documento de la extensión. No se automatiza el gesto de pulsar el icono en la barra.
- La medición de tráfico corresponde a las páginas de prueba, no a los procesos internos de Chrome.
- Temu cambia sus páginas a menudo. Un resultado correcto hoy puede dejar de serlo.

## Recorrido manual de dos minutos

1. Genera la copia de desarrollo con `node tests/dev.cjs` y carga `.test-demo` desde `chrome://extensions`. En Detalles abre **Opciones de extensión** y duplica esa pestaña.
2. Selecciona M y comprueba que el precio pasa a MX$219.50. Abre Color y cambia a Arena con Tab e Intro.
3. Abre el panel y pulsa Restaurar Temu. Comprueba que la talla sigue marcada y que vuelven los productos similares, también en la segunda pestaña.
4. En Escenarios simula agotamiento y carga similares con retraso con la limpieza activada. Siguen ocultos.
