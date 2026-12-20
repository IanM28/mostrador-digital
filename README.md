<div align="center">

# 🐔 Mostrador Digital — Pollería El Pibe

**Aplicación web progresiva (PWA) de caja diaria, control de movimientos, cierres auditables e historial para comercio minorista y mayorista.**

[![Deploy on Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://polleria-el-pibe.vercel.app)
[![Status](https://img.shields.io/badge/Estado-En%20Producción-16a34a?style=for-the-badge)](#)
[![PWA](https://img.shields.io/badge/PWA-Instalable%20%26%20Offline%20Shell-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](#)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

[🌐 Ver aplicación en producción](https://polleria-el-pibe.vercel.app) · [📘 Guía operativa (`USO.md`)](./USO.md)

</div>

---

## ✨ Sobre el proyecto

**Mostrador Digital** es un sistema de punto de venta y caja diaria diseñado a medida para **Pollería El Pibe**, pensado para operar con fluidez desde una **tablet en el mostrador** o desde escritorio.

El enfoque principal fue reemplazar el registro manual por una herramienta rápida, con **integridad de datos a nivel de base de datos**, **trazabilidad completa de cambios** y **control de acceso por roles** (`dueño` y operación diaria).

---

## 🚀 Funcionalidades principales

- **Caja del día (`/caja`)**
  - Registro rápido de ventas (canal local y mayorista) y gastos operativos.
  - Edición y anulación con motivo obligatorio para mantener la auditoría.
  - Cálculo en tiempo real de totales del día.
- **Historial (`/historial`)**
  - Consulta de movimientos y operaciones filtradas por fecha y estado.
  - Exportación de datos para control administrativo.
- **Cierres de caja (`/cierres`) y ajustes retroactivos (Fase 6.5)**
  - Cierre diario que bloquea automáticamente nuevas cargas, ediciones o anulaciones sobre días cerrados.
  - **Carga desde Cierres:** el rol `dueño` puede registrar movimientos olvidados mientras la caja del día siga **abierta**, con **justificación obligatoria** (`source_reason`, máx. 280 caracteres).
  - Etiqueta visual **`Cargado desde Cierre`** y trazabilidad persistida en base de datos mediante enum `entry_source`.
- **PWA (Progressive Web App)**
  - Instalable en la pantalla de inicio de la tablet y escritorio (`manifest.webmanifest`, `sw.js`, Workbox con precacheo de recursos).
  - *Shell* disponible sin conexión: permite abrir la interfaz, pero impide confirmar operaciones si no hay red contra Supabase.
- **Arquitectura multi-tenant y segura**
  - Lógica de mutaciones centralizada en `src/domain/entry-mutations.ts`.
  - Reglas de negocio reforzadas con migraciones SQL inmutables y *guards* en PostgreSQL.
  - Manejo de rutas profundas (SPA) en producción mediante `vercel.json`.

---

## 🛠️ Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite |
| **PWA & Offline** | Service Worker (`sw.js`), Workbox, `manifest.webmanifest` |
| **Backend & DB** | Supabase (Auth + PostgreSQL + Migraciones SQL / PL/pgSQL) |
| **Despliegue** | Vercel (SPA rewrites via `vercel.json`) |
| **Calidad & Testing** | ESLint, `tsc -b`, suite de tests automatizados (71/71 tests en 11 archivos) |

---

## 📁 Estructura del proyecto

```text
mostrador-digital/
├── public/                 # Recursos estáticos e íconos PWA
├── src/
│   ├── auth/               # Autenticación y control de sesión / roles
│   ├── components/         # Componentes reutilizables de UI
│   ├── config/
│   │   └── shopConfig.ts   # Configuración centralizada del comercio
│   ├── domain/             # Reglas de negocio y mutaciones (ej. entry-mutations.ts)
│   ├── lib/                # Clientes e integraciones (Supabase, helpers)
│   ├── pages/              # Vistas principales (/caja, /historial, /cierres, login, 404)
│   ├── shell/
│   │   └── app-shell.tsx   # Layout principal y navegación
│   ├── App.tsx             # Definición de rutas y protección por rol
│   ├── index.css           # Estilos globales
│   └── main.tsx            # Punto de entrada de la app
├── supabase/
│   └── migrations/         # Historial inmutable de migraciones SQL
│       ├── 20261202000000_init.sql
│       ├── 20261203120000_today_...
│       ├── 20261209120000_close_d...
│       ├── 20261209180000_scope_...
│       ├── 20261210170000_sales_c...
│       ├── 20261215190000_entry_mutation_guards.sql
│       └── 20261215210000_close_adjustment_entries.sql
├── .env.example            # Plantilla de variables de entorno públicas
├── PLAN_MVP.md             # Planificación y fases del MVP
├── USO.md                  # Manual operativo para el comercio
├── vercel.json             # Rewrite SPA (/* -> /index.html)
└── vite.config.ts          # Configuración de Vite y plugin PWA
<div align="center">

# 🐔 Mostrador Digital — Pollería El Pibe

**Aplicación web progresiva (PWA) de caja diaria, control de movimientos, cierres auditables e historial para comercio minorista y mayorista.**

[![Deploy on Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://polleria-el-pibe.vercel.app)
[![Status](https://img.shields.io/badge/Estado-En%20Producción-16a34a?style=for-the-badge)](#)
[![PWA](https://img.shields.io/badge/PWA-Instalable%20%26%20Offline%20Shell-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](#)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

[🌐 Ver aplicación en producción](https://polleria-el-pibe.vercel.app) · [📘 Guía operativa (`USO.md`)](./USO.md)

</div>

---

## ✨ Sobre el proyecto

**Mostrador Digital** es un sistema de punto de venta y caja diaria diseñado a medida para **Pollería El Pibe**, pensado para operar con fluidez desde una **tablet en el mostrador** o desde escritorio.

El enfoque principal fue reemplazar el registro manual por una herramienta rápida, con **integridad de datos a nivel de base de datos**, **trazabilidad completa de cambios** y **control de acceso por roles** (`dueño` y operación diaria).

---

## 🚀 Funcionalidades principales

- **Caja del día (`/caja`)**
  - Registro rápido de ventas (canal local y mayorista) y gastos operativos.
  - Edición y anulación con motivo obligatorio para mantener la auditoría.
  - Cálculo en tiempo real de totales del día.
- **Historial (`/historial`)**
  - Consulta de movimientos y operaciones filtradas por fecha y estado.
  - Exportación de datos para control administrativo.
- **Cierres de caja (`/cierres`) y ajustes retroactivos (Fase 6.5)**
  - Cierre diario que bloquea automáticamente nuevas cargas, ediciones o anulaciones sobre días cerrados.
  - **Carga desde Cierres:** el rol `dueño` puede registrar movimientos olvidados mientras la caja del día siga **abierta**, con **justificación obligatoria** (`source_reason`, máx. 280 caracteres).
  - Etiqueta visual **`Cargado desde Cierre`** y trazabilidad persistida en base de datos mediante enum `entry_source`.
- **PWA (Progressive Web App)**
  - Instalable en la pantalla de inicio de la tablet y escritorio (`manifest.webmanifest`, `sw.js`, Workbox con precacheo de recursos).
  - *Shell* disponible sin conexión: permite abrir la interfaz, pero impide confirmar operaciones si no hay red contra Supabase.
- **Arquitectura multi-tenant y segura**
  - Lógica de mutaciones centralizada en `src/domain/entry-mutations.ts`.
  - Reglas de negocio reforzadas con migraciones SQL inmutables y *guards* en PostgreSQL.
  - Manejo de rutas profundas (SPA) en producción mediante `vercel.json`.

---

## 🛠️ Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite |
| **PWA & Offline** | Service Worker (`sw.js`), Workbox, `manifest.webmanifest` |
| **Backend & DB** | Supabase (Auth + PostgreSQL + Migraciones SQL / PL/pgSQL) |
| **Despliegue** | Vercel (SPA rewrites via `vercel.json`) |
| **Calidad & Testing** | ESLint, `tsc -b`, suite de tests automatizados (71/71 tests en 11 archivos) |

---

## 📁 Estructura del proyecto

```text
mostrador-digital/
├── public/                 # Recursos estáticos e íconos PWA
├── src/
│   ├── auth/               # Autenticación y control de sesión / roles
│   ├── components/         # Componentes reutilizables de UI
│   ├── config/
│   │   └── shopConfig.ts   # Configuración centralizada del comercio
│   ├── domain/             # Reglas de negocio y mutaciones (ej. entry-mutations.ts)
│   ├── lib/                # Clientes e integraciones (Supabase, helpers)
│   ├── pages/              # Vistas principales (/caja, /historial, /cierres, login, 404)
│   ├── shell/
│   │   └── app-shell.tsx   # Layout principal y navegación
│   ├── App.tsx             # Definición de rutas y protección por rol
│   ├── index.css           # Estilos globales
│   └── main.tsx            # Punto de entrada de la app
├── supabase/
│   └── migrations/         # Historial inmutable de migraciones SQL
│       ├── 20261202000000_init.sql
│       ├── 20261203120000_today_...
│       ├── 20261209120000_close_d...
│       ├── 20261209180000_scope_...
│       ├── 20261210170000_sales_c...
│       ├── 20261215190000_entry_mutation_guards.sql
│       └── 20261215210000_close_adjustment_entries.sql
├── .env.example            # Plantilla de variables de entorno públicas
├── PLAN_MVP.md             # Planificación y fases del MVP
├── USO.md                  # Manual operativo para el comercio
├── vercel.json             # Rewrite SPA (/* -> /index.html)
└── vite.config.ts          # Configuración de Vite y plugin PWA

