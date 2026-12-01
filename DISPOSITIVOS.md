# DISPOSITIVOS.md — Visualización de Comprobantes Compartidos (`#per-s4-us6` · Bonus 4)

## Colección compartida con la PWA en Cloud Firestore

Ambas aplicaciones (**React Native con Expo** y **PWA con React + Vite**) leen y escriben sobre la misma colección raíz `expenses` del mismo proyecto de Firebase, compartiendo el campo `receiptUrl` (URL pública `secure_url` generada por Cloudinary o `null`).

### Implementación en React Native (`ExpenseTracker`)

1. **Contexto (`src/context/ExpensesContext.js`):**
   - Suscripción en tiempo real mediante `onSnapshot(query(collection(db, 'expenses'), orderBy('createdAt', 'desc')), { includeMetadataChanges: true })`.
   - Normalización defensiva de `receiptUrl`: acepta únicamente URLs `http(s)://` válidas y convierte ausencias o valores vacíos en `null` para mantener compatibilidad con los gastos creados en el Sprint 3.
   - `updateExpense()` conserva intacto el `receiptUrl` existente cuando se editan otros campos (nombre, monto, categoría o notas) desde la app móvil.

2. **Optimización de descarga con Cloudinary (`src/services/cloudinary.js`):**
   - `getReceiptThumbnail(url, width)` inyecta `w_<width>,q_auto` después de `/upload/` para evitar descargar la foto completa en listas largas.

3. **Pantallas (`src/screens/ExpensesScreen.js` y `src/screens/ExpenseDetailScreen.js`):**
   - **Listado (`FlatList`):** cada gasto con `receiptUrl` muestra una miniatura de `42×42` (`w_200,q_auto`) junto al monto, con fallback visual (`📎`) si falla la carga sin conexión.
   - **Detalle:** muestra la imagen en mayor tamaño (`w_800,q_auto`) dentro de un contenedor desplazable (`ScrollView`) y al tocarla abre un visor `<Modal>` a pantalla completa con la URL original (`expense.receiptUrl`).
