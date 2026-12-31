# 📱💻 Apps Multiplataforma - Canarios Tienda

## 🎯 Configuración Completada

El proyecto ahora soporta **3 plataformas**:

- ✅ **Web** - PWA (Progressive Web App)
- ✅ **Móvil** - Android e iOS (Capacitor 8.0)
- ✅ **Escritorio** - Windows, macOS, Linux (Tauri 2.9)

---

## 📦 Tecnologías Instaladas

### Capacitor (Móvil)
- `@capacitor/core@8.0.0` - Core framework
- `@capacitor/cli@8.0.0` - CLI tools
- `@capacitor/android@8.0.0` - Android support
- `@capacitor/ios@8.0.0` - iOS support

### Tauri (Escritorio)
- `@tauri-apps/api@2.9.1` - JavaScript API
- `@tauri-apps/cli@2.9.6` - CLI tools

---

## 🚀 Comandos de Desarrollo

### Web (PWA)
```bash
pnpm dev                    # Desarrollo en http://localhost:5173
pnpm build                  # Build para producción
pnpm preview                # Preview del build
```

### Móvil (Capacitor)

#### Android
```bash
# Primera vez - añadir plataforma Android
pnpm cap:android

# Desarrollo
pnpm build:android          # Build + sync
pnpm cap sync android       # Sincronizar cambios
pnpm cap open android       # Abrir Android Studio

# En Android Studio: Run 'app'
```

#### iOS (requiere macOS)
```bash
# Primera vez - añadir plataforma iOS
pnpm cap:ios

# Desarrollo
pnpm build:ios              # Build + sync
pnpm cap sync ios           # Sincronizar cambios
pnpm cap open ios           # Abrir Xcode

# En Xcode: Run
```

### Escritorio (Tauri)
```bash
# Desarrollo
pnpm tauri:dev              # Hot reload + ventana nativa

# Build para producción
pnpm tauri:build            # Genera instalador

# Plataformas soportadas:
# - Linux: .deb, .AppImage
# - Windows: .msi, .exe
# - macOS: .dmg, .app
```

---

## 📁 Estructura del Proyecto

```
frontend/
├── src/
│   ├── utils/
│   │   ├── platform.js         # Detección de plataforma
│   │   └── config.js           # Configuración por plataforma
│   └── ...
├── src-tauri/                  # Configuración Tauri (Desktop)
│   ├── src/
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── android/                    # Proyecto Android (se genera)
├── ios/                        # Proyecto iOS (se genera)
├── capacitor.config.json       # Configuración Capacitor
└── package.json
```

---

## ⚙️ Configuración por Plataforma

### Detección de Plataforma

El código detecta automáticamente la plataforma:

```javascript
import { getPlatform, isNative, isMobile, isDesktop } from './utils/platform';

console.log(getPlatform());  // 'web' | 'android' | 'ios' | 'desktop'
console.log(isNative());     // true en apps nativas
console.log(isMobile());     // true en Android/iOS
console.log(isDesktop());    // true en Tauri
```

### API URL Automática

```javascript
// src/utils/config.js
// Automáticamente usa la URL correcta según la plataforma:
// - Web/Desktop: http://localhost:8000/api
// - Móvil: http://192.168.1.100:8000/api (configurable en .env)
```

### Variables de Entorno

```bash
# .env
VITE_API_URL=http://localhost:8000/api              # Web/Desktop
VITE_API_URL_NATIVE=http://192.168.1.100:8000/api   # Móvil (IP de tu PC)
```

---

## 📱 Desarrollo Móvil (Capacitor)

### Requisitos Previos

#### Android
- **Android Studio** (última versión)
- **JDK 17** o superior
- **Android SDK** (API 33+)

```bash
# Instalar en Ubuntu/Debian
sudo apt install android-studio

# Configurar variables de entorno
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

#### iOS (solo macOS)
- **Xcode** (última versión)
- **CocoaPods**: `sudo gem install cocoapods`
- **Cuenta de desarrollador Apple** (para dispositivos físicos)

### Workflow de Desarrollo Móvil

1. **Build del proyecto web**
   ```bash
   pnpm build
   ```

2. **Sincronizar con plataforma móvil**
   ```bash
   pnpm cap sync android    # o ios
   ```

3. **Abrir IDE nativo**
   ```bash
   pnpm cap open android    # o ios
   ```

4. **Ejecutar desde el IDE**
   - Android Studio: Click "Run 'app'"
   - Xcode: Click "Run"

### Hot Reload en Móvil (Desarrollo)

```bash
# Terminal 1: Servidor de desarrollo
pnpm dev

# Terminal 2: Configurar para usar localhost
# Editar capacitor.config.json:
{
  "server": {
    "url": "http://192.168.1.100:5173",  # IP de tu PC
    "cleartext": true
  }
}

# Sincronizar y ejecutar
pnpm cap sync android
pnpm cap open android
```

### Permisos Móviles

Configurar en `capacitor.config.json`:

```json
{
  "plugins": {
    "Camera": {
      "permissions": ["camera", "photos"]
    },
    "Geolocation": {
      "permissions": ["location"]
    }
  }
}
```

---

## 💻 Desarrollo Escritorio (Tauri)

### Requisitos Previos

#### Linux
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev
```

#### Windows
- **Visual Studio 2022** con "Desktop development with C++"
- **WebView2** (incluido en Windows 11)

#### macOS
- **Xcode Command Line Tools**: `xcode-select --install`

### Workflow de Desarrollo Desktop

1. **Desarrollo con hot reload**
   ```bash
   pnpm tauri:dev
   # Abre ventana nativa + recarga automática
   ```

2. **Build para distribución**
   ```bash
   pnpm tauri:build
   
   # Genera instaladores en:
   # src-tauri/target/release/bundle/
   ```

### Personalizar Aplicación Desktop

Editar `src-tauri/tauri.conf.json`:

```json
{
  "productName": "Canarios Tienda",
  "version": "1.0.0",
  "identifier": "com.canarios.tienda",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "beforeBuildCommand": "pnpm build",
    "devUrl": "http://localhost:5173",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Canarios Tienda",
        "width": 1200,
        "height": 800,
        "resizable": true,
        "fullscreen": false
      }
    ]
  }
}
```

### Iconos Desktop

Reemplazar iconos en `src-tauri/icons/`:
- `icon.icns` (macOS)
- `icon.ico` (Windows)
- `icon.png` (Linux)

---

## 🎨 Iconos y Assets

### Generar Iconos

Necesitas una imagen base de **1024x1024px** en formato PNG.

#### Capacitor (Móvil)
```bash
# Instalar generador
pnpm add -D @capacitor/assets

# Generar iconos
pnpm capacitor-assets generate --iconBackgroundColor '#667eea'
```

Coloca `icon.png` (1024x1024) en:
- `resources/icon.png`

#### Tauri (Desktop)
Usa herramientas online o:
```bash
# Instalar ImageMagick
sudo apt install imagemagick

# Generar desde PNG 1024x1024
convert icon-1024.png -resize 512x512 icon.png
convert icon-1024.png -resize 256x256 icon.ico
convert icon-1024.png -resize 512x512 icon.icns
```

---

## 📦 Build para Producción

### Web (PWA)
```bash
pnpm build
# Output: dist/
# Subir a servidor web o Netlify/Vercel
```

### Android
```bash
# Build debug
pnpm build:android
pnpm cap open android
# Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s)

# Build release (firmado)
# 1. Crear keystore
keytool -genkey -v -keystore release.keystore -alias canarios -keyalg RSA -keysize 2048 -validity 10000

# 2. En Android Studio: Build > Generate Signed Bundle/APK
```

### iOS
```bash
# Build debug
pnpm build:ios
pnpm cap open ios
# Xcode: Product > Archive

# Build release
# Requiere: Apple Developer Program ($99/año)
# Xcode: Product > Archive > Distribute App
```

### Desktop (Tauri)
```bash
pnpm tauri:build

# Salida en: src-tauri/target/release/bundle/
# Linux: .deb, .AppImage
# Windows: .msi, .exe
# macOS: .dmg, .app
```

---

## 🔒 Consideraciones de Seguridad

### Móvil
- ✅ HTTPS obligatorio en producción
- ✅ Configurar Content Security Policy
- ✅ Validar permisos en AndroidManifest.xml / Info.plist

### Desktop
- ✅ Tauri usa WebView nativo (más seguro)
- ✅ API de Tauri requiere allowlist explícito
- ✅ Sin acceso directo a Node.js (sandbox)

---

## 🌐 Networking

### Acceder al Backend desde Móvil

#### Opción 1: IP Local (Desarrollo)
```bash
# En .env
VITE_API_URL_NATIVE=http://192.168.1.100:8000/api

# Backend Django debe permitir la IP:
# settings.py
ALLOWED_HOSTS = ['localhost', '192.168.1.100']
CORS_ALLOWED_ORIGINS = [
    'http://192.168.1.100:5173',
    'capacitor://localhost',
    'ionic://localhost',
]
```

#### Opción 2: ngrok (Desarrollo)
```bash
# Instalar ngrok
npm install -g ngrok

# Exponer backend
ngrok http 8000

# Usar URL en .env
VITE_API_URL_NATIVE=https://xxxx-xx-xx-xx-xx.ngrok-free.app/api
```

#### Opción 3: Servidor en la Nube (Producción)
```bash
VITE_API_URL_NATIVE=https://api.canarios-tienda.com/api
```

---

## 📊 Comparación de Plataformas

| Característica | Web (PWA) | Móvil (Capacitor) | Desktop (Tauri) |
|---------------|-----------|-------------------|-----------------|
| **Instalación** | No requerida | Play Store / App Store | Instalador (.exe, .deb, .dmg) |
| **Tamaño** | ~2 MB | ~10-20 MB | ~15-30 MB |
| **Performance** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Acceso Offline** | ✅ Limitado | ✅ Completo | ✅ Completo |
| **Notificaciones** | ✅ Push | ✅ Push + Local | ✅ Sistema |
| **Actualización** | ⚡ Instantánea | 🔄 Store review | ⚡ Auto-update |
| **Distribución** | Web | Stores | Descarga directa |

---

## 🐛 Troubleshooting

### Android Studio no encuentra SDK
```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### iOS: CocoaPods error
```bash
cd ios
pod install
```

### Tauri: error al compilar
```bash
# Instalar dependencias de Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Actualizar Rust
rustup update
```

### Capacitor: "No such file dist"
```bash
# Asegúrate de hacer build primero
pnpm build
pnpm cap sync
```

---

## 📚 Recursos

### Documentación
- **Capacitor**: https://capacitorjs.com/docs
- **Tauri**: https://v2.tauri.app/
- **Vite**: https://vitejs.dev/
- **React**: https://react.dev/

### Plugins Útiles

#### Capacitor
```bash
pnpm add @capacitor/camera           # Cámara
pnpm add @capacitor/geolocation      # GPS
pnpm add @capacitor/storage          # Storage nativo
pnpm add @capacitor/push-notifications  # Push
```

#### Tauri
```bash
# Plugins built-in en @tauri-apps/api:
# - fs: Sistema de archivos
# - dialog: Diálogos nativos
# - notification: Notificaciones
# - clipboard: Portapapeles
```

---

## ✅ Checklist de Deployment

### Pre-deployment
- [ ] Actualizar versiones en package.json
- [ ] Generar iconos para todas las plataformas
- [ ] Configurar variables de entorno de producción
- [ ] Configurar CORS en backend para dominios de producción
- [ ] Probar en dispositivos físicos

### Web
- [ ] `pnpm build`
- [ ] Verificar service worker
- [ ] Subir a hosting (Netlify/Vercel/Servidor)

### Android
- [ ] Crear keystore de release
- [ ] Firmar APK/Bundle
- [ ] Subir a Google Play Console
- [ ] Screenshots + descripción

### iOS
- [ ] Configurar App Store Connect
- [ ] Subir certificados
- [ ] Archive + Upload
- [ ] Screenshots + descripción

### Desktop
- [ ] `pnpm tauri:build`
- [ ] Probar instaladores
- [ ] Subir a GitHub Releases o web

---

**Estado**: ✅ Configuración multiplataforma completada  
**Última actualización**: 30 de diciembre de 2025  
**Plataformas soportadas**: Web (PWA) + Android + iOS + Windows + macOS + Linux
