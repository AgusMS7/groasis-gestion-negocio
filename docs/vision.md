# Groasis — Donde la estética crece

## Visión y dirección del producto

---

## Propósito del documento

Este documento establece la visión general de Groasis: qué es, qué problema busca resolver, para quién existe, qué valor pretende aportar y qué principios deben orientar su desarrollo.

Su función principal es servir como norte del proyecto. No define de antemano cada funcionalidad, pantalla, regla, integración o decisión técnica. Esas decisiones deberán surgir posteriormente como consecuencia de las necesidades del producto y de las situaciones que se quieran resolver.

Debe ser suficientemente concreto para responder:

> ¿Qué estamos intentando construir?

pero suficientemente abierto para permitir responder después:

> ¿Cuál es la mejor forma de construirlo?

Toda decisión futura debe poder justificarse en relación con esta visión, no porque sea técnicamente posible.

---

## Visión

Groasis busca convertirse en la capa que gestiona la relación cotidiana entre un negocio de estética y sus clientes.

Su objetivo no es crear una agenda digital ni un sistema de reservas. Su objetivo es que el negocio pueda delegar en Groasis la gestión cotidiana de sus clientes y reservas, de forma similar a tener una persona encargada exclusivamente de esa tarea.

La idea se puede resumir así:

> **El cliente quiere ser atendido. El profesional quiere atender. Groasis se ocupa de todo lo que ocurre entre ambas cosas.**

El profesional debería poder concentrarse en prestar el servicio. Idealmente:

* llega a trabajar;
* consulta su agenda;
* sabe qué clientes debe atender y qué servicios debe realizar;
* trabaja;
* recibe intervención de Groasis únicamente cuando una situación realmente requiere una decisión humana;
* termina su jornada;
* consulta la información relevante de su día;
* se va.

No debería tener que pasar el día respondiendo consultas, buscando horarios, coordinando turnos o registrando manualmente reservas.

La aspiración es que el profesional llegue a pensar:

> "No entiendo cómo trabajaba antes sin Groasis."

---

## Cómo funciona conceptualmente

Groasis funciona como una capa que conecta al cliente con la operación del negocio.

Los canales pueden ser diferentes —la plataforma, WhatsApp u otros futuros canales— pero **la operación debe ser una sola**.

Conceptualmente, el flujo es el siguiente:

```
Cliente → canal de interacción → Groasis → agenda del negocio → profesional atiende
```

Y, en el futuro:

```
Cliente → agente → Groasis → agenda → profesional atiende
```

El profesional debe dejar de ser el intermediario entre el cliente y la agenda.

Ese es el corazón de Groasis.

---

## El problema

Una barbería no solo presta servicios. También administra una serie de tareas que aparecen alrededor de esos servicios.

Un cliente puede enviar varias preguntas antes de confirmar un turno:

- "¿Tenés lugar mañana?"
- "¿A las seis?"
- "¿Puede Juan?"
- "¿Cuánto dura?"
- "Entonces reservame."

Para responder correctamente, alguien tiene que conocer la disponibilidad, los servicios, los horarios de los profesionales y las reservas existentes. Cuando esta interacción se repite durante todo el día, la gestión de turnos se convierte en una parte considerable del trabajo del negocio.

El problema no es que las herramientas actuales sean inútiles. WhatsApp puede ser perfectamente útil para comunicarse con los clientes. El problema es que una persona termina actuando como intermediaria permanente entre el cliente y la agenda.

Groasis busca eliminar progresivamente esa necesidad.

---

## Para quién existe

**Los profesionales** que prestan servicios de estética, comenzando por barberías, y que dedican una porción significativa de su tiempo a gestionar reservas, responder consultas y coordinar turnos en lugar de atender a sus clientes.

**Los clientes** que necesitan encontrar un negocio de estética y reservar un turno de forma sencilla, sin tener que aprender una herramienta nueva ni cambiar sus hábitos.

Groasis busca ambas partes, pero su prioridad operativa es clara: liberar al profesional de la carga administrativa para que pueda concentrarse en lo que sabe hacer.

---

## Propuesta de valor

Groasis hace que una barbería pueda atender a sus clientes sin tener que dedicarse constantemente a gestionar a sus clientes.

El profesional llega a su lugar de trabajo, abre Groasis y tiene a la vista toda la información que necesita para comenzar: quién son sus clientes, qué servicios debe realizar, a qué hora, cuánto duran, qué turnos tiene, qué espacios están disponibles y qué situaciones requieren su atención.

Durante el día, los clientes continúan realizando consultas y solicitando turnos. Groasis gestiona esas interacciones y actualiza la agenda. El profesional no necesita interrumpir su trabajo.

Al finalizar la jornada, puede consultar la información de su día y continuar con su vida.

El valor de Groasis no radica simplemente en que exista una agenda digital. Una agenda por sí misma puede ser relativamente sencilla de construir y utilizar. El valor aparece cuando los diferentes canales pueden alimentar esa agenda automáticamente y el negocio deja de necesitar una persona que funcione permanentemente como intermediaria entre clientes, comunicación y agenda.

---

## La agenda como núcleo operativo

La agenda es el núcleo del producto. Sin embargo, no debe entenderse simplemente como un calendario visual o una lista de turnos.

La agenda es el **estado operativo central del negocio**. Es la referencia a partir de la cual se determina la disponibilidad, se registran las reservas y se organiza el trabajo. Toda interacción —venga del canal que venga— converge en ella.

Groasis debe ser capaz de comprender qué espacios de una agenda son realmente utilizables. La disponibilidad depende de diferentes factores, como:

* el horario del profesional;
* la duración del servicio;
* los servicios que puede realizar;
* las reservas existentes;
* los espacios bloqueados;
* las reglas que determine el negocio.

El objetivo es que el sistema pueda identificar automáticamente los espacios que tienen sentido para un servicio determinado, evitando presentar al cliente disponibilidades que en la práctica no puedan utilizarse.

El objetivo no es simplemente mostrar:

> "Este horario está vacío."

El objetivo es determinar:

> "Este horario puede utilizarse para este servicio."

---

## Automatización y gestión

La automatización es el verdadero diferencial del producto.

Groasis debe automatizar las situaciones normales relacionadas con la reserva y la gestión de clientes: consultas, disponibilidad, reservas, confirmaciones y otras tareas habituales del ciclo de vida de un turno.

La idea es que el profesional no tenga que intervenir en cada interacción. Su intervención debe reservarse principalmente para situaciones que realmente requieran una decisión humana.

La filosofía que guía esta automatización es:

> **Automatizar lo normal y hacer visible lo extraordinario.**

Las situaciones habituales deben resolverse automáticamente siempre que sea posible. Cuando una situación sea excepcional, ambigua o requiera criterio humano, Groasis debe comunicarla de forma clara y oportuna para que el profesional pueda tomar una decisión.

No es necesario diseñar un sistema que intente resolver absolutamente todos los casos excepcionales de forma automática. Ante una situación extraordinaria, el sistema la detecta, la mantiene bajo control, informa al responsable y permite que sea corregida.

La visión puede resumirse así:

> Automatizar lo normal y hacer manejable lo extraordinario.

---

## Canales de interacción

Groasis contempla diferentes formas mediante las cuales un cliente puede iniciar una interacción. Entre ellas: la propia plataforma, WhatsApp, una reserva introducida manualmente por el profesional y futuros canales que puedan incorporarse.

Estos canales no deben convertirse en sistemas independientes. Todos deben converger hacia la misma operación.

No queremos competir frontalmente con WhatsApp ni obligar al cliente a abandonar sus hábitos. Un cliente que encuentra una barbería debería poder reservar mediante Groasis o mediante WhatsApp cuando ese canal esté disponible. Groasis no necesita eliminar WhatsApp; mejora la experiencia que ya existe alrededor de él.

Cuando un canal está integrado con Groasis, la conversación puede transformarse en una reserva sin que el profesional tenga que intervenir.

La importancia de Groasis no está en poseer todos los canales. Está en conectarlos.

Los canales son puertas de entrada, no fines en sí mismos.

---

## Inteligencia artificial como evolución

La inteligencia artificial tendrá un papel relevante en la evolución de Groasis, especialmente en la interacción con los clientes.

En el futuro, un agente de IA podrá comunicarse con un cliente a través de canales como WhatsApp, comprender lo que necesita, consultar la información de Groasis, encontrar disponibilidad y gestionar reservas.

Es importante que el documento no presente la IA como el producto en sí mismo. La IA debe entenderse como una posible interfaz inteligente para interactuar con la operación de Groasis.

La relación conceptual es clara:

* el agente comprende e interactúa;
* Groasis conoce las reglas del negocio;
* Groasis determina la disponibilidad;
* Groasis gestiona las reservas;
* Groasis mantiene la agenda.

El producto debe construirse desde el principio de manera que esta evolución futura sea natural. La forma exacta de implementar esta experiencia, el grado de automatización y hasta qué punto el agente pueda comportarse como un interlocutor humano se determinarán posteriormente.

---

## Experiencia del cliente

La experiencia principal del cliente debe ser sencilla. No debería tener que aprender Groasis.

Su recorrido debe ser algo como:

1. Necesidad
2. Buscar
3. Filtrar
4. Elegir
5. Reservar

El cliente no necesita conocer cómo funciona la agenda del negocio. No necesita saber qué profesional tiene huecos. No necesita entender las reglas de disponibilidad. Groasis transforma esa complejidad en una experiencia simple.

En una reserva, el cliente puede tener diferentes necesidades. Puede decir "Quiero que me atienda Juan" o puede decir "Me da igual quién." Groasis debería poder trabajar con ambas situaciones, especialmente para clientes que todavía no tienen una preferencia por un profesional.

---

## Descubrimiento y búsqueda

Groasis debe permitir que una persona que no conoce previamente dónde quiere atenderse encuentre un negocio adecuado para una necesidad concreta.

**Importante:** Solo se muestran barberías que están registradas/asociadas en Groasis. Google Maps se utiliza únicamente para obtener ratings y reseñas como referencia social, no para descubrir negocios.

El cliente puede buscar algo como:

> "Necesito corte y barba, mañana después de las 18, cerca mío y dentro de un rango de precio."

Groasis debería poder combinar criterios como:

* ubicación;
* servicios;
* precio;
* disponibilidad;
* valoraciones;
* otros filtros relevantes.

La idea importante es que el cliente no solamente encuentre negocios. Encuentra **negocios capaces de atender su necesidad concreta**.

Esto conecta tres dimensiones fundamentales:

> descubrimiento → disponibilidad → reserva.

La disponibilidad deja de ser solo una herramienta interna del negocio y se convierte en un componente fundamental de la experiencia de descubrimiento.

La experiencia de descubrimiento puede beneficiarse de información que ya exista fuera de Groasis —por ejemplo, valoraciones de plataformas de mapas—. La intención es aprovechar información útil existente cuando hacerlo mejore la experiencia sin crear una complejidad innecesaria. No se trata de construir desde cero un sistema de reseñas propio, sino de utilizar lo que ya está disponible para enriquecer la decisión del cliente.

El descubrimiento no es solo para el cliente nuevo. También le sirve al cliente frecuente: puede encontrar su local de siempre, ver alternativas cuando su horario habitual no está disponible, o reservar más rápido. La recomendación, los filtros, el mapa y la disponibilidad real son parte de la experiencia, no un agregado. El marketplace de Groasis no es un catálogo genérico: es una herramienta de descubrimiento conectada a la disponibilidad real y a la operación de cada negocio. Es un pilar, no el centro del producto: su valor está en conectar la demanda con la operación, no en reemplazarla.

---

## Identidad del cliente

Groasis debe aspirar a reconocer al mismo cliente independientemente del canal que utilice para interactuar.

El objetivo no es construir desde el principio un perfil personal complejo ni un CRM completo. Es establecer una identidad mínima y persistente que permita comprender que diferentes interacciones pertenecen a la misma persona.

Conceptualmente:

```
┌── WhatsApp
│
Cliente ────────────┼── Webapp
│
└── Otros canales
│
▼
MISMO CLIENTE
```

Esto permite que Groasis construya una relación coherente con el cliente a través del tiempo. La información necesaria para ello debe mantenerse deliberadamente limitada al principio.

Las posibilidades de utilizar posteriormente esa relación —fidelización, promociones, beneficios— forman parte de una posible evolución del producto, no de su alcance inicial.

---

## Gestión para el profesional

Groasis no solo debe ayudar a gestionar el presente. También debe permitir que el profesional comprenda cómo funcionó su jornada y cómo está funcionando su negocio.

La información debe ser útil para responder preguntas reales, como:

* ¿Cuántos clientes atendí hoy?
* ¿Cuántos turnos tuve?
* ¿Qué servicios realicé?
* ¿Cuánto facturé?
* ¿Cómo estuvo la ocupación?
* ¿De dónde llegaron las reservas?

A medida que la operación se acumula, Groasis puede convertir esos datos en una capa de gestión del negocio: ingresos y gastos, evolución por período, desempeño de cada profesional, historial y frecuencia de cada cliente, cancelaciones, ticket promedio y decisiones sugeridas (precios, horarios, contrataciones, promociones).

El objetivo no es llenar la aplicación de estadísticas ni construir un ERP genérico. Es proporcionar información accionable y relevante para que el profesional no tenga que ser contador, analista ni gerente: que Groasis le muestre solo lo que necesita saber para tomar mejores decisiones.

Esta capa nace de la operación: cada turno tiene un precio, una duración, un profesional, un cliente y un origen. La agenda genera los datos; la gestión los convierte en decisiones.

Una reserva puede introducirse manualmente por el profesional cuando sea necesario —por ejemplo, cuando un cliente llega al local y solicita un turno—. Esa reserva debe incorporarse a la misma agenda que las reservas provenientes de otros canales. La operación continúa siendo una sola, independientemente de cómo se originó el turno.

---

## Qué Groasis busca hacer

* Centralizar la operación de un negocio de estética alrededor de una agenda única y confiable.
* Delegar en el sistema la gestión cotidiana de clientes y reservas, de forma que el profesional no tenga que actuar como intermediario.
* Automatizar las situaciones habituales: consultas, disponibilidad, reservas, confirmaciones y el ciclo de vida de un turno.
* Hacer visible al profesional aquello que requiere su decisión, de forma clara y oportuna.
* Permitir que los clientes reserven desde distintos canales sin que cada canal se convierta en un sistema independiente.
* Facilitar que los clientes descubran negocios capaces de atender sus necesidades concretas, combinando disponibilidad con otros criterios relevantes.
* Reconocer al mismo cliente independientemente del canal por el que interactúe.
* Convertir la operación diaria en información útil para gestionar el negocio (ingresos, ocupación, equipo, clientes y decisiones), sin exigirle al profesional conocimientos contables o de análisis.
* Hacer del descubrimiento una experiencia de primera clase: recomendación, filtros, mapa y disponibilidad real, tanto para el cliente nuevo como para el frecuente.
* Evolucionar progresivamente hacia una interacción más inteligente, donde agentes puedan comprender lenguaje natural y resolver conversaciones cada vez más complejas.
* Aprovechar información útil que ya exista fuera del producto cuando mejore la experiencia sin crear complejidad innecesaria.
* Expandirse naturalmente hacia otros negocios de servicios de estética, como peluquerías y uñas, sin convertirse en una plataforma genérica para cualquier tipo de negocio.

---

## Qué Groasis no busca hacer

* Obligar a los clientes a cambiar sus hábitos para aportar valor. Si un canal existente funciona para el cliente, Groasis debe integrarlo, no eliminarlo.
* Convertirse en un intermediario digital más. Se busca eliminar intermediarios, no agregar otro.
* Construir un marketplace genérico, un CRM, un sistema de pagos, una red social, una plataforma de reseñas, un chatbot, una plataforma de marketing o una plataforma de IA como fines en sí mismos. El descubrimiento y el marketplace de Groasis no son agregados: son pilares del producto, siempre que estén al servicio de la operación y de la experiencia del cliente.
* Construir un ERP genérico o un módulo contable pegado al costado. La gestión del negocio que Groasis persigue nace de la agenda y de la operación real del local; no es un sistema contable general.
* Ocultar las situaciones excepcionales. El sistema debe detectarlas y comunicarlas claramente.
* Crear perfiles de cliente complejos desde el principio. La identidad del cliente debe ser mínima y persistente al inicio.
* Aumentar la cantidad de tareas digitales del negocio. Se busca eliminar tareas, no multiplicarlas.
* Generalizarse como una plataforma para cualquier tipo de negocio. El foco conceptual actual es **servicios de estética**, con posibilidad de expansión natural a categorías relacionadas.

Toda idea nueva debe poder justificarse con esta pregunta:

> ¿Esto hace que Groasis sea mejor gestionando y automatizando la relación entre el negocio y sus clientes, o estamos construyendo otra cosa?

---

## Principios rectores

1. **El profesional debe poder concentrarse en su trabajo.** Groasis absorbe la mayor cantidad posible de gestión administrativa para que el profesional pueda centrarse en prestar el servicio.

2. **Automatizar lo normal.** Las situaciones habituales deben resolverse automáticamente siempre que sea posible.

3. **Hacer visible lo extraordinario.** Cuando una situación requiera una decisión humana, Groasis debe comunicarla con claridad y permitir la intervención.

4. **Los canales pueden cambiar; la operación no.** Todos los canales convergen hacia una sola operación del negocio.

5. **No obligar a cambiar hábitos innecesariamente.** Si un canal existente funciona para el cliente, Groasis debe integrarlo antes que intentar eliminarlo.

6. **La complejidad debe permanecer detrás.** Las reglas necesarias para gestionar una reserva pueden ser sofisticadas, pero la experiencia del cliente y del profesional debe seguir siendo sencilla.

7. **La agenda debe ser confiable.** Toda automatización depende de que la información sobre disponibilidad y reservas sea coherente.

8. **Construir para resolver, no para demostrar.** Una funcionalidad no debe existir simplemente para aumentar la cantidad de funcionalidades del proyecto. Debe resolver un problema real o fortalecer la visión.

9. **Automatización con control humano.** Automatizar no significa quitarle el control al negocio. Significa reducir la cantidad de situaciones que requieren intervención.

10. **El producto debe volverse difícil de reemplazar.** El objetivo no es que el profesional diga "Groasis es una aplicación que uso", sino "no entiendo cómo trabajaba antes sin Groasis".

11. **La gestión nace de la operación.** La información del negocio no se carga en un módulo aparte: surge de la agenda, de las reservas y del trabajo real. Groasis no es un ERP; es la capa de gestión propia de un negocio de estética.

12. **El descubrimiento es parte del producto, no un agregado.** La recomendación, los filtros, el mapa y la disponibilidad real son una experiencia de primera clase, tanto para el cliente nuevo como para el frecuente.

---

## Criterios para tomar decisiones futuras

Este documento no puede resolver todas las decisiones que aparecerán durante el desarrollo. Cuando aparezca una nueva funcionalidad, integración o idea, debería evaluarse mediante preguntas como:

* ¿A quién ayuda? ¿Al cliente? ¿Al profesional? ¿A ambos?
* ¿Qué problema resuelve? ¿Existe una necesidad concreta detrás?
* ¿Reduce trabajo? ¿El profesional tendrá que hacer menos cosas gracias a esto?
* ¿Reduce fricción? ¿El cliente podrá resolver su necesidad más fácilmente?
* ¿Fortalece la automatización? ¿Ayuda a que Groasis pueda encargarse de una tarea que actualmente requiere intervención humana?
* ¿Mantiene el núcleo? ¿Sigue siendo parte de la misma visión?
* ¿Agrega complejidad innecesaria? ¿Estamos resolviendo un problema real o simplemente porque técnicamente podemos hacerlo?

---

## Qué significa el éxito

Groasis tiene éxito cuando el profesional necesita utilizarlo muy poco porque ya resolvió gran parte del trabajo administrativo. La relación ideal es que el profesional consulte Groasis cuando necesita saber algo, no porque tenga que estar constantemente administrándolo.

Se busca que el profesional llegue a considerar esta forma de trabajar como algo natural. Al punto de que volver a una metodología basada en mensajes, anotaciones y coordinación manual resulte innecesariamente complicado.

---

## Definición de Groasis

> Groasis es una plataforma de gestión y automatización para negocios de estética que centraliza la relación con sus clientes, automatiza la agenda y las reservas, conecta a los clientes con los negocios capaces de atenderlos, y convierte la operación diaria en información para gestionar el negocio, permitiendo que los profesionales se concentren en prestar el servicio mientras Groasis se ocupa de la operación.

Una definición más simple:

> Groasis hace que una barbería pueda atender a sus clientes sin tener que dedicarse constantemente a gestionar a sus clientes.

---

## El norte

El cliente quiere ser atendido. El profesional quiere atender. Groasis se ocupa de todo lo que ocurre entre ambas cosas.

Conecta ambos lados, comprende la operación del negocio, ayuda a que el cliente encuentre el negocio que puede atenderlo, gestiona las reservas, mantiene organizada la agenda y solicita intervención humana solamente cuando realmente es necesaria.

Antes, el cliente le escribía a su barbería por un canal cualquiera y el profesional tenía que intervenir para convertir esa conversación en una reserva y mantener la agenda en orden.

Con Groasis, el cliente interactúa con un canal y Groasis conecta esa interacción con la operación del negocio. El profesional atiende. El sistema hace el resto.

Groasis — Donde la estética crece.
