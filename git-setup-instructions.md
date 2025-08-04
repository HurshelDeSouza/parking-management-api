# 🚀 Instrucciones para subir a GitHub

## Pasos para completar la subida:

### 1. Crear repositorio en GitHub
- Ve a https://github.com
- Click en "New repository"
- Nombre: `parking-management-api`
- Descripción: `API para gestión de parking con autenticación JWT y roles`
- Mantén como público o privado según prefieras
- **NO** inicialices con README, .gitignore o licencia (ya los tienes)

### 2. Conectar tu repositorio local con GitHub
```bash
# Agregar el repositorio remoto (reemplaza TU-USUARIO)
git remote add origin https://github.com/TU-USUARIO/parking-management-api.git

# Verificar que se agregó correctamente
git remote -v

# Subir tu código
git push -u origin master
```

### 3. Verificar que se subió correctamente
- Ve a tu repositorio en GitHub
- Deberías ver todos tus archivos y commits
- El README.md se mostrará automáticamente

### 4. (Opcional) Subir otras ramas
```bash
# Subir rama develop
git push origin develop

# Subir rama feature/improvements
git push origin feature/improvements
```

## 📧 Agregar colaborador
Si necesitas agregar `fidellegra60@gmail.com` como colaborador:
1. Ve a Settings > Manage access
2. Click "Invite a collaborator"
3. Ingresa el email: fidellegra60@gmail.com
4. Selecciona permisos (Admin/Write/Read)