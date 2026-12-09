import { MapLibreLayer } from '@geoblocks/ol-maplibre-layer';
import type { MapLibreOptions } from '@geoblocks/ol-maplibre-layer/lib/MapLibreLayer';
import OlLayerBase from 'ol/layer/Base';
import OlLayerTile from 'ol/layer/Tile';
import OlLayerVectorTile from 'ol/layer/VectorTile';
import View from 'ol/View';

/**
 * Creates a separate layer/renderer for the preview without sharing map bindings.
 * OpenLayers tile sources and vector styles can be shared, but MapLibre needs
 * its own source and map instance.
 */
export const createPreviewLayer = (layer: OlLayerBase, view: View): OlLayerBase => {
  const properties = { ...layer.getProperties() };
  delete properties.map;

  if (layer instanceof MapLibreLayer) {
    delete properties.source;

    return new MapLibreLayer({
      ...properties,
      mapLibreOptions: { ...layer.get('mapLibreOptions') as MapLibreOptions },
      // Do not copy a callback that may close over the original layer/map.
      // The adapter itself subtracts one for MapLibre's 512px zoom convention.
      translateZoom: zoom => Math.log2(156543.03392804097 / view.getResolutionForZoom(zoom)),
      properties: { originalLayer: layer }
    });
  }

  if (layer instanceof OlLayerVectorTile) {
    const clone = new OlLayerVectorTile({
      ...properties,
      source: layer.getSource() || undefined,
      style: layer.getStyle(),
      background: layer.getBackground() || undefined,
      className: layer.getClassName(),
      declutter: layer.getDeclutter(),
      renderMode: layer.getRenderMode(),
      renderBuffer: layer.getRenderBuffer(),
      updateWhileAnimating: layer.getUpdateWhileAnimating(),
      updateWhileInteracting: layer.getUpdateWhileInteracting(),
      properties: { originalLayer: layer }
    });
    clone.setRenderOrder(layer.getRenderOrder());
    return clone;
  }

  // Preserve the legacy tile-layer fallback for other source-backed layers.
  return new OlLayerTile({
    ...properties,
    source: (layer as OlLayerTile).getSource() || undefined,
    background: layer.getBackground() || undefined,
    className: layer.getClassName(),
    properties: { originalLayer: layer }
  });
};
