# Entrevista de requisitos

Contesta debajo de cada pregunta. "No lo sé" es una respuesta válida: irá a
preguntas abiertas. Si vas justo de tiempo, empieza por las marcadas con ★.

## A. Problema y contexto

1. ★ ¿Qué problema concreto tiene hoy el ayuntamiento? La idea es ofrecer a ayuntamientos esta propuesta que pueda cargar sus datos internos, conectar a un erp o dynamics y que pueda usar sus datos (desde reportes de quejas, encuestas vecinales, acciones de limpieza, cosas asi. Estadisticas de open data tambien. No se exactamente que problema teniene el ayuntamiento pero la idea es ofrecer una herramienta que pueda ofrecer recomendaciones a nivel interno, que los ciudadnaos puedan enviar sus quejas y demas. y asi poder ver alertas. o por ej una parte de mapa y ver ruido, delitos o asi sabes y poder ver.

2. ★ ¿Cómo lo resuelven ahora (teléfono, Excel, otra aplicación) y qué falla? No sabria decirte pero se sumaran las quejas puestas en la oficina publica, y quejas de los servicios de limpieza y demas.

3. ¿De dónde sale la idea? ¿Has hablado con alguien de un ayuntamiento? La idea era para un concurso de ibm de smart cities no terminamos de vender bien la idea pero para esperimentar estaria bien. 

4. ¿Piensas en un municipio concreto o de un tamaño concreto? No es mas q nada para uso personal, para aprender a hacer Spec Driven Project y demas. 

5. ¿Fue el prototipo un trabajo de la universidad? ¿Está `mikelgarduno` de acuerdo con que sigas con el proyecto? Si esta de acuerdo. hay q meter licencia al proyecto, que no puedan usar el proyecto, aunque sea publico, open source pero... quizas dejarlo en q no lo puedan copiar? aunque igual ya existe algo? 

## B. Usuarios

6. ★ ¿Quién usará la aplicación (ciudadano, técnico, responsable de área, concejal, administrador) y qué hará cada uno? hay diferentes partes, por un lado estan las quejas publicas q puede ser por formulario o por chatbot de ia que le pregunte lo explique el bot envie un reporte al ayuntamiento. y luego la idea es q la suma de esas quejas identifiquen alertas, puntos de mejoras de un rango de prioridad. 
luego haya gestores que vean datos, tengan reportes la herramienta tiene que crear reportes. 
7. ★ ¿Puede un ciudadano enviar un aviso sin registrarse? si la idea es publico

8. ¿Qué pasa con un aviso después de enviarlo? ¿Qué estados tiene y qué ve el ciudadano? pues si quiere el ciudadado recive un mail con su queja y un gestor cuando se analiza si se ve importante y pasa el ciclo al ciudadaod se le recompensa con que la queja ha sido tomada y con que acciones se vana  a estudiar. la ia interna tiene q propoer mejoras. 

9. ¿Desde dónde se usará más: móvil u ordenador? la parte publica seria web normal para movil, lo otro seria privado quizas mas en pc y asi. 

10. ¿Qué idiomas necesita (castellano, euskera, otros)? mientras mas idiomas mejor aunque empezamos en castellano solo, pero con soporte para meter traducciones i18next o asi. 

## C. Problemas recurrentes y prioridad

11. ★ ¿Cuándo consideras que un problema es "recurrente"? (mismo sitio, mismo tema, cuántas veces, en cuánto tiempo) pues la gente se queja puede ser una categorias y pues si hay varias de un mismo tema o una queja repetida pues sube de nivel o si con los datos publicos se van analizando pues ruidos, o demas. o problemas 

12. ★ ¿Qué hace que un problema sea más prioritario que otro? ¿Quién tiene la última palabra? la ia lo analiza o un modelo al menos, pues se pondera segun q categoria no es lo mismo falta de espacios verdes q calles estreadas.

13. ¿Qué esperas de la "IA": agrupar avisos parecidos, clasificarlos, proponer soluciones, un chat? ¿Qué es imprescindible? un poco todo.

## D. Alcance del MVP

14. ★ Si solo pudieras enseñar tres cosas funcionando, ¿cuáles serían? La queja desde el ciudadano, la vista de panel de datos publicos + quejas.

15. ★ ¿Qué dejas fuera de la primera versión? no lo se la vd seria ir avanzando poder sacar los datos publicos ver dashboard y desde alli pues poder ir detectando proble,as no se.

16. ¿Entran las propuestas ciudadanas con apoyos y las estadísticas por barrio del prototipo? si 

17. ¿Hay alguna fecha límite? ¿Las 6 h semanales son solo tuyas? no esto es un proyecto para pasar el rato una tematica de moda y pues por montar la infra y el proyecto luce interesante. 

18. ¿Cómo sabrás que el MVP ha salido bien? a ver no es algo serio es para practicar y mejorar. 

## E. Datos

19. ★ ¿Qué datos abiertos quieres usar? ¿De qué portal y en qué formato? todos los posibles INE Open Euskadi Open BIlbao todo los datos publicos.

20. ★ ¿Tienes avisos reales, o habrá que generar datos de ejemplo? no de momento no primero cargamos dataset o demas y luego ya vamos bviendo? 

21. ¿Hace falta mapa? ¿La ubicación se marca en él, por GPS o escribiendo la dirección? si estaria bien poder ver las estadistias en el mapa. 

22. ¿Se pueden adjuntar fotos? el ciudadano puede si, o trabajadores servicios de limpieza pueden usar la app para reportar si. 

## F. Privacidad y seguridad

23. ★ ¿Qué datos personales quieres pedir (nombre, email, teléfono, ubicación)? ¿Cuáles son imprescindibles? lo mas impredincible si da mas cosas pues puede tener ese seguimiento? 

24. ¿Los avisos son públicos? ¿Qué se ve de quien los envía? no los avisos son privados para los gestores.

25. ¿Cuánto tiempo se guardan los datos? no sabria decirte a ver esto es un proyecto personal para el portfolio. 

26. ¿Cómo entran los empleados municipales (usuario propio, sistema del ayuntamiento)? con un login seguro de su mail institucional. de moemtno vamos a hacer un login normal. el admin les da de alta y listo. 

27. ¿Hay que moderar contenido (insultos, datos de terceros, caras o matrículas en fotos)? eso se encargaria una ia? por ej q filtre las quejas? 

## G. Negocio y despliegue

28. ★ ¿El objetivo principal es vender, aprender o un portfolio? de moemnto portfolio aprender y poco mas.

29. ¿Un despliegue por ayuntamiento o una sola plataforma para varios? la idea es un servicio q ellos montan en sus sitemas cada uno el suyo.

30. ¿Cuánto puedes gastar al mes en alojamiento y servicios? de momento todo local en docker 
