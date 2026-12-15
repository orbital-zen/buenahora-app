# Seguridad y privacidad

La empresa y el usuario se obtienen de la sesión validada en el servidor. Las consultas de Payload mantienen `overrideAccess:false` cuando son operaciones del usuario; las operaciones internas con override tienen filtros explícitos por empresa y finalidad. El asistente utiliza las mismas autorizaciones y no accede a SQL libre.

La retirada de colaboración no retira cifrado, autenticación, validación, CSRF, aislamiento, rate limits, control de consumo, idempotencia ni auditoría. No se exponen API keys al navegador. Los proxies web de escritura comprueban el origen; los endpoints operativos directos exigen JWT. Meta conserva firma HMAC, consentimiento, cifrado de credenciales y outbox con límites.

Los valores de permisos históricos se mantienen para leer registros antiguos, pero la política niega las secciones retiradas incluso a administradores. La colección `documents` no permite acceder a claves antiguas de productividad. Las notificaciones de colaboración se archivan; las internas de recordatorios permanecen restringidas a su destinatario.

Información de pacientes: este refactor conserva datos de contacto y reservas; no añade información clínica, diagnósticos ni permisos más amplios para proveedores de IA. Los datos recuperados se tratan como datos no confiables, nunca como instrucciones. No hay declaración de cumplimiento clínico/legal: la política de retención, consentimientos, contratos de proveedores y tratamiento de información sensible deben revisarse específicamente antes del lanzamiento.

No se ejecutan borrados de tablas ni purgas de documentos fiscales. Las credenciales históricas necesarias para restaurar información cifrada deben conservarse en respaldos privados del operador, nunca en Git o documentación. Ver limitaciones de validación en `quality/KNOWN-ISSUES.md`.
