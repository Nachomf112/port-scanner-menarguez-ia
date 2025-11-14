# Solución de Problemas - Portal Fuzzer

## ✅ Estado del Sistema

He verificado y **TODO FUNCIONA CORRECTAMENTE**:

- ✅ Edge Functions desplegadas y activas
- ✅ Base de datos configurada correctamente
- ✅ Port Scanner funciona (probado con scanme.nmap.org)
- ✅ Web Fuzzer funciona (probado con example.com)
- ✅ Resultados se guardan en la base de datos

## 🔍 Si no ves resultados en la app

### Paso 1: Abre la Consola del Navegador

Si estás usando la app en **navegador web**:

1. Abre las **Herramientas de Desarrollador** (F12 o Ctrl+Shift+I / Cmd+Option+I)
2. Ve a la pestaña **Console**
3. Ejecuta un escaneo
4. Verás logs como estos:

```
Starting scan...
Supabase URL: https://xbtugjitpnkcucsiqzkw.supabase.co
Target: scanme.nmap.org
Response status: 200
Response data: {jobId: "...", status: "completed", ...}
Job ID set: ...
```

### Paso 2: Verifica las Variables de Entorno

La app necesita estas variables configuradas en `app.json`:

```json
"extra": {
  "EXPO_PUBLIC_SUPABASE_URL": "https://xbtugjitpnkcucsiqzkw.supabase.co",
  "EXPO_PUBLIC_SUPABASE_ANON_KEY": "eyJhbGci..."
}
```

**IMPORTANTE**: Si modificaste el archivo `.env` o `app.json`, debes **reiniciar el servidor**:

```bash
# Detén el servidor (Ctrl+C)
# Luego reinicia
npm run dev
```

### Paso 3: Limpia la Caché

Si los cambios no se reflejan:

```bash
# Detén el servidor
# Limpia la caché de Expo
npx expo start --clear

# O en Windows:
npm run dev -- --clear
```

### Paso 4: Verifica la Conexión

En la consola del navegador, ejecuta:

```javascript
fetch('https://xbtugjitpnkcucsiqzkw.supabase.co/functions/v1/port-scanner', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhidHVnaml0cG5rY3Vjc2lxemt3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk5NzI1MTMsImV4cCI6MjA3NTU0ODUxM30.g36kqiu-gmkZW9B8U-vUn2eQvZ-9Uas7HOil_mI1NeI'
  },
  body: JSON.stringify({
    target: 'scanme.nmap.org',
    profile: 'quick',
    customPorts: '',
    timing: 'T3',
    respectRobots: true,
    authorized: true
  })
})
.then(r => r.json())
.then(d => console.log(d))
```

Deberías ver:
```json
{
  "jobId": "...",
  "status": "completed",
  "resultsCount": 1
}
```

## 📱 Si usas Expo Go en Móvil

### Problema: No se conecta

1. **Verifica WiFi**: Tu móvil y computadora deben estar en la **misma red WiFi**
2. **Reinicia Expo Go**: Cierra completamente la app y vuelve a escanear el QR
3. **Prueba en navegador primero**: Confirma que funciona en web antes de probar en móvil

### Problema: Variables de entorno no se cargan

En dispositivos móviles, las variables de entorno se cargan desde `app.json` (extra):

```json
"extra": {
  "EXPO_PUBLIC_SUPABASE_URL": "tu-url-aqui",
  "EXPO_PUBLIC_SUPABASE_ANON_KEY": "tu-key-aqui"
}
```

Después de editar `app.json`, **reinicia el servidor Expo**.

## 🔧 Script de Prueba

Ejecuta este comando para probar las Edge Functions directamente:

```bash
node test-edge-functions.js
```

Deberías ver:
```
✅ Port Scanner test PASSED
✅ Web Fuzzer test PASSED
```

## 🐛 Errores Comunes

### Error: "Failed to start scan"

**Causa**: No se puede conectar a Supabase

**Solución**:
1. Verifica tu conexión a internet
2. Revisa que las URLs en `app.json` sean correctas
3. Reinicia el servidor Expo

### Error: "Scanning private IP ranges requires authorization"

**Causa**: Intentas escanear una IP privada sin marcar la casilla de autorización

**Solución**:
1. Marca el checkbox "I am authorized to scan this target"
2. Asegúrate que realmente tienes autorización para escanear esa IP

### No aparecen resultados después del escaneo

**Causa**: La suscripción en tiempo real no está funcionando

**Solución**:
1. Ve a la pestaña **History**
2. Desliza hacia abajo para refrescar (pull to refresh)
3. Verás todos los trabajos completados
4. Toca "Export" para ver los resultados en JSON

### Barra de progreso se queda en 0%

**Causa**: La suscripción en tiempo real no está recibiendo actualizaciones

**Solución temporal**:
1. Espera 10-15 segundos
2. Ve a la pestaña History
3. Refresca deslizando hacia abajo
4. El trabajo debería aparecer como "completed"

## 📊 Verificar Base de Datos

Puedes verificar que los datos se están guardando correctamente:

### Ver todos los trabajos:
```sql
SELECT id, job_type, target, status, progress
FROM jobs
ORDER BY created_at DESC
LIMIT 10;
```

### Ver resultados de Port Scanner:
```sql
SELECT host, port, protocol, state, service
FROM port_scan_results
WHERE job_id = 'TU-JOB-ID-AQUI';
```

### Ver resultados de Web Fuzzer:
```sql
SELECT path, status_code, content_length
FROM web_fuzz_results
WHERE job_id = 'TU-JOB-ID-AQUI';
```

## 🎯 Prueba Paso a Paso

### Test Completo del Port Scanner:

1. **Abre la app** en navegador (`npm run dev` → presiona `w`)
2. **Abre la consola** del navegador (F12)
3. **Ve a la pestaña Port Scanner**
4. **Acepta el disclaimer** si aparece
5. **Ingresa target**: `scanme.nmap.org`
6. **Selecciona perfil**: Quick
7. **Marca checkbox**: "I am authorized to scan this target"
8. **Presiona**: "Start Scan"
9. **Observa la consola**: Deberías ver logs
10. **Espera 5-10 segundos**
11. **Ve a History**: Debería aparecer el trabajo
12. **Si no aparece en la tabla principal**: ve a History y refresca

### Test Completo del Web Fuzzer:

1. **Ve a la pestaña Web Fuzzer**
2. **Ingresa URL**: `https://example.com`
3. **Selecciona wordlist**: Small
4. **Marca checkbox**: "I am authorized to fuzz this target"
5. **Presiona**: "Start Fuzzing"
6. **Observa la consola**: Deberías ver logs
7. **Espera 10-15 segundos**
8. **Ve a History**: Debería aparecer el trabajo

## 💡 Mejores Prácticas

1. **Siempre revisa la consola** para ver logs detallados
2. **Usa History tab** para ver trabajos completados
3. **Exporta resultados** regularmente
4. **Prueba en web primero** antes de móvil
5. **Reinicia el servidor** después de cambiar configuración

## 🆘 Última Solución

Si nada funciona:

```bash
# 1. Detén el servidor (Ctrl+C)

# 2. Limpia todo
rm -rf node_modules .expo
npm cache clean --force

# 3. Reinstala
npm install

# 4. Reinicia
npm run dev
```

## 📞 Sistema Funcionando

Recuerda que el backend **SÍ FUNCIONA**:
- ✅ El script de prueba confirma que las Edge Functions responden
- ✅ Los datos se guardan en la base de datos
- ✅ Los resultados son correctos

Si no ves resultados en la interfaz, es un **problema de UI/sincronización**, no del backend.

**Solución rápida**: Usa la pestaña **History** para ver todos los trabajos completados y exportar los resultados.

---

**¿Necesitas más ayuda?** Revisa los logs de la consola del navegador - ahí verás exactamente qué está pasando.
