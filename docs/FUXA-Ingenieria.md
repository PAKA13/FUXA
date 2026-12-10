# FUXA Ingeniería

## Controles y propiedades

- **Botón** desde el lienzo → **Propiedades → Apariencia**. Los formatos sólido, contorno y cápsula mantienen el texto, el icono, los colores configurados y el comportamiento del botón.
- **Tabla** → **General → Apariencia**. Los formatos claro, oscuro y compacto ajustan los colores y tamaños de cabecera y filas. Las columnas, los tags y el rango histórico permanecen disponibles en sus controles habituales.
- **Iframe** → **Apariencia** para definir el marco. Introduce la URL de una página que permita su inserción, como un panel de Grafana, o vincula un tag que proporcione la URL.
- **Eventos** configuran lo que ocurre al interactuar con el objeto, por ejemplo abrir una vista. **Acciones** configuran su respuesta a una condición de un tag, por ejemplo ocultar un indicador.

## Historial con InfluxDB 3 Core

En **Configuración de la aplicación → Almacenamiento DAQ**, selecciona **InfluxDB 3 Core**. Configura la URL del servidor (por ejemplo, `http://localhost:8181`), el nombre de una base existente y un token autorizado para escribir y consultar esa base. Guarda la configuración y habilita el historial para los tags que quieras registrar. En una tabla, elige **Histórico** y configura los tags y el intervalo deseado.

El servidor FUXA escribe mediante `/api/v3/write_lp` y lee por SQL mediante `/api/v3/query_sql`. El iframe muestra páginas, por lo que la conexión y el token de InfluxDB se configuran en el servidor o en el origen de datos de Grafana.

## Ventanas emergentes de alarma

En **Configuración de diseño → Cabecera**, habilita **Mostrar una ventana cuando aumenten las alarmas activas**. La vista de operación abre una ventana con el total activo y un acceso al panel de alarmas. Cerrar la ventana no reconoce alarmas. Para abrir una pantalla específica ante una alarma concreta, utiliza la acción **Popup** de esa alarma.
