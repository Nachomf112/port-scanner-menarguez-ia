# 📦 Descarga del Proyecto Portal Fuzzer

## Archivos Disponibles

### 1. **portal-fuzzer-source-only.tar.gz** (165 KB) ⭐ RECOMENDADO
- **Contenido:** Código fuente completo sin dependencias
- **Excluye:** node_modules, .expo, dist, .git
- **Tamaño:** 165 KB
- **Uso:** Descarga este archivo y ejecuta `npm install` después

### 2. **portal-fuzzer-complete.tar.gz** (77 MB)
- **Contenido:** Proyecto completo con node_modules
- **Incluye:** Todas las dependencias instaladas
- **Tamaño:** 77 MB
- **Uso:** Listo para ejecutar sin npm install

## 🚀 Cómo Usar

### Opción A: Source Only (Recomendado)

```bash
# 1. Descargar el archivo
# portal-fuzzer-source-only.tar.gz

# 2. Extraer
tar -xzf portal-fuzzer-source-only.tar.gz
cd project

# 3. Instalar dependencias
npm install

# 4. Configurar variables de entorno
# Edita .env con tus credenciales de Supabase

# 5. Iniciar desarrollo
npm run dev
```

### Opción B: Completo con node_modules

```bash
# 1. Descargar el archivo
# portal-fuzzer-complete.tar.gz (disponible en /tmp/cc-agent/58316636/)

# 2. Extraer
tar -xzf portal-fuzzer-complete.tar.gz
cd project

# 3. Iniciar desarrollo (sin npm install)
npm run dev
```

## 📂 Estructura del Proyecto

```
project/
├── app/                          # Pantallas de la app
│   ├── (tabs)/
│   │   ├── index.tsx            # Port Scanner
│   │   ├── fuzzer.tsx           # Web Fuzzer
│   │   ├── vuln-scanner.tsx     # Vulnerability Scanner
│   │   └── history.tsx          # Historial
│   └── _layout.tsx
├── components/                   # Componentes reutilizables
│   ├── TermsAndPrivacyModal.tsx # ⭐ NUEVO: Modal legal
│   ├── GlassCard.tsx
│   ├── JobStatus.tsx
│   └── ScanningModal.tsx
├── lib/                          # Utilidades
│   ├── ipAnonymization.ts       # ⭐ NUEVO: Anonimización GDPR
│   ├── securityHeaders.ts       # ⭐ NUEVO: CSP y headers
│   ├── supabase.ts
│   └── reportGenerator.ts
├── supabase/
│   ├── functions/
│   │   ├── _shared/             # ⭐ NUEVO: Utilidades compartidas
│   │   │   ├── ipAnonymization.ts
│   │   │   └── validation.ts
│   │   ├── port-scanner/
│   │   ├── web-fuzzer/
│   │   └── vuln-scanner/
│   └── migrations/
│       └── 20251009163000_add_gdpr_compliance_fields.sql  # ⭐ NUEVO
├── SECURITY_AND_COMPLIANCE.md    # ⭐ NUEVO: Documentación completa
├── CRITICAL_SECURITY_IMPLEMENTATION.md  # ⭐ NUEVO: Resumen implementación
├── README.md                     # ✏️ ACTUALIZADO
├── package.json
└── .env                          # Configurar con tus credenciales

⭐ = Archivos nuevos de la implementación de seguridad
✏️ = Archivos actualizados
```

## 🔑 Configuración Requerida

### 1. Variables de Entorno (.env)

Crea o edita el archivo `.env`:

```env
EXPO_PUBLIC_SUPABASE_URL=tu_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_supabase_anon_key
EXPO_PUBLIC_COMPANY_NAME=Portal Fuzzer
EXPO_PUBLIC_COMPANY_AUTHOR=Ignacio Menarguez
EXPO_PUBLIC_COMPANY_WEBSITE=https://tuwebsite.com
EXPO_PUBLIC_COMPANY_EMAIL=contact@tuwebsite.com
```

### 2. Supabase Setup

```bash
# Aplicar migraciones
supabase db push

# O manualmente ejecutar:
# supabase/migrations/20251009094245_create_portal_fuzzer_schema.sql
# supabase/migrations/20251009105644_enable_realtime_for_jobs.sql
# supabase/migrations/20251009112543_create_vulnerability_scanner_schema.sql
# supabase/migrations/20251009163000_add_gdpr_compliance_fields.sql
```

### 3. Edge Functions (Opcional)

Si usas las Edge Functions de Supabase:

```bash
# Desplegar Edge Functions
supabase functions deploy port-scanner
supabase functions deploy web-fuzzer
supabase functions deploy vuln-scanner
```

## ✅ Verificación

```bash
# Verificar que todo funciona
npm run build:web

# Si el build es exitoso, estás listo!
```

## 📖 Documentación Importante

Antes de usar la aplicación, lee:

1. **README.md** - Guía general de uso
2. **SECURITY_AND_COMPLIANCE.md** - Legal, GDPR, seguridad
3. **CRITICAL_SECURITY_IMPLEMENTATION.md** - Resumen técnico

## 🆘 Soporte

Si tienes problemas:

1. Revisa **TROUBLESHOOTING.md**
2. Verifica que Supabase esté configurado
3. Asegúrate de que las migraciones estén aplicadas
4. Contacta: support@portalfuzzer.app

## 🎉 Nuevas Características de Seguridad

Esta versión incluye:

✅ Cumplimiento GDPR completo  
✅ Anonimización de IPs  
✅ CSP + Security Headers  
✅ Validación Anti-SSRF  
✅ Rate Limiting  
✅ Row Level Security  
✅ Vulnerability Disclosure Policy  
✅ Modal de Términos y Privacidad  

---

**Desarrollado por:** Ignacio Menarguez | Menárguez_IA_Solutions  
**Versión:** 1.0.0  
**Fecha:** 2025-10-09
