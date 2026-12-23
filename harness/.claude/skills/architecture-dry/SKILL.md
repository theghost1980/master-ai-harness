---
name: architecture-dry
description: Decidir si instalar un paquete o construirlo (Build vs. Install), mantener una única fuente de verdad para esquemas y tipos, y separar cliente y servidor. Úsala antes de añadir dependencias o al definir modelos de datos.
---

# Dependencias, Fuente Única y Frontera Cliente/Servidor

1. **Build vs. Install:**
   - **Primero, lo que ya hay:** biblioteca estándar, plataforma y dependencias instaladas.
   - **Instala una librería madura** cuando equivocarse sea fácil y caro: criptografía, contraseñas y tokens, autenticación, *parsers*, fechas y zonas horarias, dinero, protocolos y clientes de infraestructura.
   - **Constrúyelo a mano** si cabe en unas 60 líneas, no tiene casos límite conocidos y puedes cubrirlo con tests: componentes UI a medida, clientes REST sencillos, utilidades de formato sobre la plataforma.
   - **Antes de proponer un paquete,** comprueba que existe con ese nombre exacto (cuidado con imitaciones), vulnerabilidades conocidas, última publicación, licencia, peso y compatibilidad con el stack.
   - Presenta al Human Dev la opción elegida y la descartada en una línea cada una. Si contradice `PROJECT.md`, detente y consulta.

2. **Fuente única de verdad:**
   - Cada entidad define su esquema de validación una sola vez, con la librería del proyecto (Zod, Pydantic, JSON Schema...), y los tipos se derivan de él. No mantengas a mano un tipo paralelo.
   - Unifica lo que cambia por el mismo motivo. Dos fragmentos parecidos con motivos distintos no son duplicación.

3. **Frontera cliente/servidor** (si el proyecto tiene cliente):
   - Secretos, clientes con privilegios y reglas que protegen datos viven solo en el servidor, en módulos que el cliente no pueda importar.
   - Validar en el cliente mejora la experiencia; la validación que cuenta es la del servidor.
