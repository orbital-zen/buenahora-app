# Pacientes

`module.ts` declara identidad y dependencia; `client.ts` conecta el directorio existente con `/app/pacientes`. No crea almacenamiento nuevo ni fichas clínicas.

El servidor exige sesión, acceso administrativo al calendario, Agendamiento y Pacientes habilitados para consultar o modificar el directorio. Los datos permanecen en el catálogo del negocio actual. Desactivar Pacientes oculta la entrada y el directorio; las reservas históricas se conservan.
