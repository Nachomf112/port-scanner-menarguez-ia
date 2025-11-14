#!/bin/bash
# Script para crear archivo descargable del proyecto Portal Fuzzer

echo "🚀 Creando archivo de descarga..."
echo ""

# Ir al directorio padre
cd "$(dirname "$0")/.." || exit 1

# Nombre del proyecto
PROJECT_NAME="portal-fuzzer-complete"

# Crear archivo comprimido excluyendo archivos grandes
echo "📦 Comprimiendo proyecto..."
tar --exclude='project/node_modules' \
    --exclude='project/.expo' \
    --exclude='project/dist' \
    --exclude='project/.git' \
    --exclude='project/*.tar.gz' \
    -czf "${PROJECT_NAME}.tar.gz" \
    project/

# Verificar éxito
if [ -f "${PROJECT_NAME}.tar.gz" ]; then
    SIZE=$(du -h "${PROJECT_NAME}.tar.gz" | cut -f1)
    echo ""
    echo "✅ Archivo creado exitosamente!"
    echo "📂 Ubicación: $(pwd)/${PROJECT_NAME}.tar.gz"
    echo "📊 Tamaño: ${SIZE}"
    echo ""
    echo "📋 Para usar el archivo:"
    echo "   tar -xzf ${PROJECT_NAME}.tar.gz"
    echo "   cd project"
    echo "   npm install"
    echo "   npm run dev"
else
    echo "❌ Error al crear el archivo"
    exit 1
fi
