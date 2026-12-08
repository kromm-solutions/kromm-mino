# Glosario de Krommino

Términos de dominio usados en la aplicación y el backend. Usa estos nombres en
la interfaz, el código, los endpoints y la documentación para mantener un
lenguaje compartido.

| Término                        | Definición                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Condominio**                 | Espacio de trabajo que contiene unidades residenciales y datos operativos compartidos. Los datos de cada condominio se aíslan de los demás.                                          |
| **Membresía del condominio**   | Relación de una cuenta con un condominio, con un rol y un período de vigencia. Las membresías revocadas se conservan para el historial.                                              |
| **Invitación de miembro**      | Invitación temporal ligada a un correo y un rol. Solo crea una membresía cuando su destinatario la acepta con una cuenta autenticada del mismo correo.                               |
| **Rol**                        | Conjunto de permisos de una membresía del condominio: `owner`, `manager`, `finance`, `security` o `resident`.                                                                        |
| **Unidad**                     | Propiedad residencial identificada por edificio y número dentro de un condominio. Si no se indica edificio, se usa `Principal`.                                                      |
| **Asignación a unidad**        | Relación vigente o histórica entre una membresía del condominio y una unidad, con una función como propietario, residente o inquilino. No concede acceso al condominio por sí misma. |
| **Filial**                     | Nombre visible en la interfaz para una unidad residencial o su referencia administrativa. En el backend, el recurso se denomina **unidad**.                                          |
| **Solicitud**                  | Caso operativo enviado por un miembro, normalmente para reportar una necesidad del condominio. Tiene categoría, estado, historial y, cuando corresponde, unidad asociada.            |
| **Categoría de solicitud**     | Clasificación y regla de acceso de una solicitud. Define el grupo responsable, la visibilidad para residentes y si la categoría está activa o archivada.                             |
| **Grupo responsable**          | Equipo que puede gestionar una categoría de solicitud: administración, finanzas, seguridad o todos los grupos autorizados.                                                           |
| **Nota interna**               | Registro visible para personal autorizado que no forma parte del historial público que consulta el residente.                                                                        |
| **Comentario público**         | Mensaje visible para el residente autor de la solicitud y para el personal autorizado.                                                                                               |
| **Espacio reservable**         | Área común que puede reservarse, con horario, capacidad, políticas y posibles bloqueos o feriados.                                                                                   |
| **Reserva**                    | Solicitud de uso de un espacio reservable durante un período. Puede requerir aprobación y conserva su estado e historial operativo.                                                  |
| **Espacio de estacionamiento** | Espacio operativo asociado a un edificio del condominio. Sus asignaciones tienen períodos de vigencia e historial.                                                                   |
| **Checklist**                  | Lista operativa versionada que agrupa tareas. Una versión activada sirve como base inmutable para sus ejecuciones.                                                                   |
| **Ejecución de checklist**     | Registro de una inspección o recorrido basado en una versión activada, con el resultado de cada tarea y los incidentes reportados.                                                   |
| **Comité**                     | Grupo de miembros propietarios con períodos de participación y permisos administrativos o financieros asignados por separado.                                                        |
| **Comunicado**                 | Publicación dirigida a los miembros del condominio, que puede guardarse como borrador, publicarse o archivarse.                                                                      |
| **Plantilla de mensaje**       | Contenido reutilizable y versionado para preparar campañas de correo.                                                                                                                |
| **Lista de correo**            | Grupo de destinatarios del condominio usado para previsualizar y preparar una campaña.                                                                                               |
| **Campaña**                    | Envío preparado a partir de una plantilla o contenido, con destinatarios y estado de entrega. Mientras no haya un proveedor configurado, se registra como no enviada.                |

## Convenciones

- Usa **condominio**, **unidad**, **solicitud**, **reserva** y **comunicado** en español para textos visibles a miembros.
- Conserva los identificadores técnicos de roles y estados en inglés cuando formen parte de contratos de API o del esquema persistido.
- Usa **filial** solo como término visible o de importación cuando el formato del condominio lo requiera; el modelo de dominio y el backend usan **unidad**.
- No uses **miembro** como sinónimo de residente: un miembro puede tener cualquiera de los roles definidos para una membresía del condominio.
- Distingue **nota interna** de **comentario público**; tienen permisos y visibilidad diferentes.
