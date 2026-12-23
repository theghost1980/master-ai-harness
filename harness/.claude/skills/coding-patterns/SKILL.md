---
name: coding-patterns
description: Criterios para escribir y revisar código en cualquier lenguaje (dónde va la lógica, errores, fronteras y permisos, concurrencia, tests y fallos típicos de IA). Úsala al implementar, corregir o revisar código.
---

# Patrones de Código

Mandan `PROJECT.md` y las convenciones del código existente. Esto son criterios para decidir, no estructura obligatoria: la solución más simple que los cumpla es la correcta.

1. **Dónde va la lógica**
   - Separa las reglas de negocio de la entrada/salida. Prueba: ¿puedes testear la regla sin red, base de datos ni UI?
   - Handlers, componentes y comandos CLI traducen y delegan; no deciden.
   - No crees capas, interfaces ni parámetros para un único uso. Una función basta hasta que haya un segundo caso real.

2. **Errores**
   - Captura solo si puedes recuperarte, añadir contexto o traducir el error. Nunca lo silencies ni devuelvas `[]`, `null` o un valor por defecto que oculte el fallo.
   - Los fallos esperables del dominio tienen tipo propio; la capa externa los traduce a respuesta, sin filtrar detalles internos.

3. **Fronteras y permisos**
   - Valida en la entrada todo lo externo: peticiones, archivos, variables de entorno, respuestas de terceros y salidas de un LLM.
   - Que el formato sea válido no basta: contrástalo con tus propios datos. ¿El importe es el esperado, el estado permite esa transición, el recurso es de quien lo pide?
   - Identidad, rol y *tenant* salen de la sesión verificada en el servidor, nunca del cuerpo, la URL o una cabecera que ponga el cliente.
   - **Cada** operación que modifica datos comprueba su permiso en el servidor. Si una lo hace y su vecina no, es un fallo.

4. **Estado y concurrencia**
   - Escrituras que dependen entre sí van en una transacción.
   - "Leer, comprobar y escribir" necesita bloqueo, restricción única o actualización condicional.
   - Lo que pueda repetirse (reintentos, doble clic, webhooks) es idempotente. Toda llamada externa lleva *timeout*.

5. **Tests**
   - Prueban comportamiento e invariantes, no la implementación. Si el test sigue pasando al romper la función, no sirve.
   - Junto al caso feliz, cubre los negativos que apliquen: permiso denegado, entrada inválida, límite, duplicado y fallo externo.
   - Corregir un bug incluye un test que falle sin el arreglo. Simula solo lo que no controlas.

6. **Fallos típicos de IA: no los introduzcas y recházalos al revisar**
   - API, opción o paquete que no existe en la versión instalada: compruébalo antes de usarlo.
   - Utilidad nueva cuando ya había una: busca antes de escribir.
   - Simulación, dato fijo o `TODO` presentado como terminado.
   - Cambios ajenos a la tarea, compatibilidad que nadie pidió, comentarios que narran el código.
   - Tipos silenciados (`any`, `type: ignore`, casts) para que compile.

## Al revisar
Recorre las secciones 2 a 5 por **cada función modificada** y compárala con sus vecinas: las omisiones se ven por contraste. Informa solo de lo que puedas señalar con archivo, línea y un caso concreto que falle.
