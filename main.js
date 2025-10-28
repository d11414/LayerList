const [
  Map,
  reactiveUtils,
  MapView,
  GroupLayer,
  MapImageLayer,
  FeatureLayer,
  LayerList,
  Slider,
  Legend,
  ImageryLayer
] = await $arcgis.import([
  "@arcgis/core/Map.js",
  "@arcgis/core/core/reactiveUtils.js",
  "@arcgis/core/views/MapView.js",
  "@arcgis/core/layers/GroupLayer.js",
  "@arcgis/core/layers/MapImageLayer.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/widgets/LayerList.js",
  "@arcgis/core/widgets/Slider.js",
  "@arcgis/core/widgets/Legend.js",
  "@arcgis/core/layers/ImageryLayer.js"
]);

// ==========================
// CAPAS OBTENIDAS EN CLASE
// ==========================

// Capa: Tasa de incidencia delictiva 2024
const tasaIncidencia = new FeatureLayer({
  url: "https://services6.arcgis.com/22AKsu7wi8diaxFG/arcgis/rest/services/TasaDeincidenciaDelitiva2024/FeatureServer",
  title: "Tasa de incidencia delictiva 2024",
  opacity: 0.8,
  outFields: ["*"],
  visible: true
});

// Capa: Autorización zona de especies (ImageServer)
const autorizacionZonaEspecies = new ImageryLayer({
  url: "https://tiledimageservices6.arcgis.com/22AKsu7wi8diaxFG/arcgis/rest/services/Autorizacion/ImageServer",
  title: "Autorización zona de especies",
  opacity: 0.8,
  visible: false
});

// Capa: Climas de regiones
const climasRegiones = new FeatureLayer({
  url: "https://services6.arcgis.com/22AKsu7wi8diaxFG/arcgis/rest/services/Climas_de_regiones/FeatureServer",
  title: "Climas de regiones",
  opacity: 0.8,
  outFields: ["*"],
  visible: false
});

// Capa: Ingresos mensuales promedio por municipio
const ingresosMunicipios = new FeatureLayer({
  url: "https://services6.arcgis.com/22AKsu7wi8diaxFG/arcgis/rest/services/Ingresos_de_los_hogares_2022/FeatureServer",
  title: "Ingresos mensuales promedio por municipio",
  opacity: 0.8,
  outFields: ["*"],
  visible: false
});

// Grupo de capas obtenidas en clase
const grupoClase = new GroupLayer({
  title: "Capas obtenidas en clase",
  layers: [tasaIncidencia, autorizacionZonaEspecies, climasRegiones, ingresosMunicipios],
  opacity: 1,
});

// ==========================
// PROYECTO TPS
// ==========================
const tpsLayer = new FeatureLayer({ url: "https://geomaticasig1.semarnat.gob.mx/arcgis/rest/services/Hosted/MapSubproyectosTPS_WFL1/FeatureServer", title: "Proyecto TPS", opacity: 0.85, outFields: ["*"], visible: true }); const grupoTPS = new GroupLayer({ title: "Proyecto TPS", layers: [tpsLayer], opacity: 0.85, }); // ========================== // MAPA Y VISTA // ========================== const map = new Map({ basemap: "gray-vector", layers: [grupoClase, grupoTPS], }); const view = new MapView({ center: [-89.0, 20.5], zoom: 6, container: "viewDiv", map: map, });

// ==========================
// MAPA Y VISTA
// ==========================
const map = new Map({
  basemap: "gray-vector",
  layers: [grupoClase, grupoTPS],
});

// CENTRAR EN CHIAPAS, CAMPECHE Y TABASCO
const view = new MapView({
  container: "viewDiv",
  map: map,
  center: [-91.5, 17.8], // Coordenadas aproximadas al centro de la región
  zoom: 6, // Nivel de zoom adecuado para ver los tres estados
});
// ==========================
// FUNCIONES DE ACCIONES DEL LAYERLIST
// ==========================
async function defineActions(event) {
  const { item } = event;
  await item.layer?.when?.();

  // Acciones para grupos
  if (["Capas obtenidas en clase", "Proyecto TPS"].includes(item.title)) {
    item.actionsSections = [
      [
        { title: "Ir a extensión completa", icon: "zoom-out-fixed", id: "full-extent" },
        { title: "Ver información", icon: "information", id: "information" },
      ],
      [
        { title: "Aumentar opacidad", icon: "chevron-up", id: "increase-opacity" },
        { title: "Disminuir opacidad", icon: "chevron-down", id: "decrease-opacity" },
      ],
    ];
  }

  // Slider de opacidad para subcapas
  if (item.layer && !item.children?.length) {
    const slider = new Slider({
      min: 0,
      max: 1,
      precision: 2,
      values: [item.layer.opacity],
      visibleElements: { labels: true, rangeLabels: true },
    });

    item.panel = {
      content: slider,
      icon: "sliders-horizontal",
      title: "Ajustar opacidad",
    };

    reactiveUtils.watch(
      () => slider.values.map((v) => v),
      (values) => { item.layer.opacity = values[0]; }
    );
  }

  // Leyenda interna del LayerList
  if (["map-image", "feature", "imagery"].includes(item.layer?.type) && !item.children?.length) {
    item.panel = {
      content: "legend",
      open: true,
    };
  }
}

// ==========================
// LAYERLIST
// ==========================
view.when(() => {
  const layerList = new LayerList({
    view: view,
    listItemCreatedFunction: defineActions,
  });

  layerList.on("trigger-action", (event) => {
    const id = event.action.id;
    const layer = event.item.layer;

    if (id === "full-extent") {
      view.goTo(layer.fullExtent).catch((error) => {
        if (error.name !== "AbortError") console.error(error);
      });
    } else if (id === "information") {
      window.open(layer.url);
    } else if (id === "increase-opacity") {
      if (layer.opacity < 1) layer.opacity = Math.min(layer.opacity + 0.25, 1);
    } else if (id === "decrease-opacity") {
      if (layer.opacity > 0) layer.opacity = Math.max(layer.opacity - 0.25, 0);
    }
  });

  view.ui.add(layerList, "top-right");
});

