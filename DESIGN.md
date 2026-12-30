# Sistema visual de SIVENT

La interfaz utiliza una paleta azul grisácea y cobre, elegida para facilitar la lectura de datos y estados en la gestión diaria de una tienda.

- Azul pizarra `#263e50`: navegación y títulos.
- Cobre `#9a482c`: acciones principales; `#7c3822` para interacción.
- Azul claro `#eaf0f2`: fondo de trabajo; blanco para superficies.
- Verde `#236447` y rojo `#a52e35`: estados positivos y errores, siempre acompañados de texto.
- Contornos visibles y un indicador de foco cobre distinguen los controles y la navegación con teclado.

Los colores compartidos se definen como variables semánticas en `src/App.css`. Los componentes deben reutilizarlas para conservar la coherencia entre pantallas.
