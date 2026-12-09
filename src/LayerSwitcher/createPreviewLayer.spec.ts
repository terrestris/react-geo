import { MapLibreLayer } from '@geoblocks/ol-maplibre-layer';
import OlLayer from 'ol/layer/Layer';
import OlLayerTile from 'ol/layer/Tile';
import OlLayerVectorTile from 'ol/layer/VectorTile';
import OlMap from 'ol/Map';
import OlSourceOsm from 'ol/source/OSM';
import OlSourceTileWMS from 'ol/source/TileWMS';
import OlSourceVectorTile from 'ol/source/VectorTile';
import Style from 'ol/style/Style';
import View from 'ol/View';

import { createPreviewLayer } from './createPreviewLayer';

describe('createPreviewLayer', () => {
  const view = new View({ projection: 'EPSG:3857', center: [0, 0], zoom: 3 });

  it('creates a separate tile layer while retaining its source and properties', () => {
    const source = new OlSourceOsm();
    const layer = new OlLayerTile({
      source,
      opacity: 0.6,
      minResolution: 2,
      maxResolution: 10000,
      background: 'white',
      properties: { name: 'Raster background', id: 12 }
    });
    const clone = createPreviewLayer(layer, view) as OlLayerTile;

    expect(clone).toBeInstanceOf(OlLayerTile);
    expect(clone).not.toBe(layer);
    expect(clone.getSource()).toBe(source);
    expect(clone.get('originalLayer')).toBe(layer);
    expect(clone.get('name')).toBe('Raster background');
    expect(clone.get('id')).toBe(12);
    expect(clone.getOpacity()).toBe(0.6);
    expect(clone.getMinResolution()).toBe(2);
    expect(clone.getMaxResolution()).toBe(10000);
    expect(clone.getBackground()).toBe('white');

    const disposeSource = jest.spyOn(source, 'dispose');
    clone.dispose();
    expect(disposeSource).not.toHaveBeenCalled();
    layer.dispose();
  });

  it('preserves the vector-tile renderer, style function and render options', () => {
    const source = new OlSourceVectorTile({});
    const style = () => new Style();
    const layer = new OlLayerVectorTile({
      source,
      style,
      declutter: true,
      renderMode: 'vector',
      renderBuffer: 150,
      background: 'white',
      updateWhileAnimating: true,
      updateWhileInteracting: true,
      properties: { name: 'Mapbox background' }
    });
    layer.setRenderOrder(null);
    const clone = createPreviewLayer(layer, view) as OlLayerVectorTile;

    expect(clone).toBeInstanceOf(OlLayerVectorTile);
    expect(clone).not.toBeInstanceOf(OlLayerTile);
    expect(clone.getSource()).toBe(source);
    expect(clone.getStyleFunction()).toBe(style);
    expect(clone.getDeclutter()).toBe(layer.getDeclutter());
    expect(clone.getRenderMode()).toBe('vector');
    expect(clone.getRenderBuffer()).toBe(150);
    expect(clone.getRenderOrder()).toBeNull();
    expect(clone.getUpdateWhileAnimating()).toBe(true);
    expect(clone.getUpdateWhileInteracting()).toBe(true);
    expect(clone.getBackground()).toBe('white');
    expect(clone.get('name')).toBe('Mapbox background');
    expect(clone.getRenderer()).not.toBe(layer.getRenderer());

    clone.dispose();
    layer.dispose();
  });

  it('creates an independent MapLibre layer and retains request configuration', () => {
    const transformRequest = jest.fn();
    const options = { style: 'https://example.com/style.json', transformRequest };
    const layer = new MapLibreLayer({
      mapLibreOptions: options,
      opacity: 0.5,
      properties: { name: 'MapLibre background' }
    });
    const clone = createPreviewLayer(layer, view) as MapLibreLayer;

    expect(clone).toBeInstanceOf(MapLibreLayer);
    expect(clone).not.toBe(layer);
    expect(clone.getSource()).not.toBe(layer.getSource());
    expect(clone.get('mapLibreOptions')).toEqual(options);
    expect(clone.get('mapLibreOptions')).not.toBe(options);
    expect(clone.get('mapLibreOptions').transformRequest).toBe(transformRequest);
    expect(clone.get('name')).toBe('MapLibre background');
    expect(clone.getOpacity()).toBe(0.5);
    expect(clone.get('originalLayer')).toBe(layer);

    const disposeOriginal = jest.spyOn(layer, 'dispose');
    clone.dispose();
    expect(disposeOriginal).not.toHaveBeenCalled();
    layer.dispose();
  });

  it('derives MapLibre zoom from the preview resolutions, not the original callback', () => {
    const originalTranslateZoom = jest.fn(() => 99);
    const layer = new MapLibreLayer({
      mapLibreOptions: { style: 'https://example.com/style.json' },
      translateZoom: originalTranslateZoom
    });
    const previewView = new View({ resolutions: [1000, 500, 250], center: [0, 0], zoom: 1 });
    const clone = createPreviewLayer(layer, previewView);

    expect(clone.get('translateZoom')(1)).toBeCloseTo(Math.log2(156543.03392804097 / 500));
    expect(originalTranslateZoom).not.toHaveBeenCalled();
    clone.dispose();
    layer.dispose();
  });

  it('does not copy the original map binding into a preview', () => {
    const map = new OlMap();
    const layer = new OlLayerTile({ source: new OlSourceOsm(), map });
    const clone = createPreviewLayer(layer, view) as OlLayerTile;

    expect(clone.getMapInternal()).not.toBe(map);
    expect(layer.getMapInternal()).toBe(map);
    clone.dispose();
    layer.setMap(null);
    layer.dispose();
    map.dispose();
  });

  it.each([
    { name: 'OSM', source: new OlSourceOsm() },
    {
      name: 'TileWMS',
      source: new OlSourceTileWMS({
        url: 'https://example.com/wms',
        params: { LAYERS: 'background' }
      })
    }
  ])('retains the tile-layer fallback for generic layers with a $name source', ({ source }) => {
    const layer = new OlLayer({
      source,
      opacity: 0.7,
      properties: { name: 'Legacy background' }
    });
    const clone = createPreviewLayer(layer, view) as OlLayerTile;

    expect(layer).not.toBeInstanceOf(OlLayerTile);
    expect(clone).toBeInstanceOf(OlLayerTile);
    expect(clone).not.toBe(layer);
    expect(clone.getSource()).toBe(source);
    expect(clone.get('originalLayer')).toBe(layer);
    expect(clone.get('name')).toBe('Legacy background');
    expect(clone.getOpacity()).toBe(0.7);

    const disposeSource = jest.spyOn(source, 'dispose');
    clone.dispose();
    expect(disposeSource).not.toHaveBeenCalled();
    layer.dispose();
  });

  it('retains the tile-layer fallback for layers without a source', () => {
    const layer = new OlLayer({});
    const clone = createPreviewLayer(layer, view) as OlLayerTile;

    expect(clone).toBeInstanceOf(OlLayerTile);
    expect(clone.getSource()).toBeNull();
    clone.dispose();
    layer.dispose();
  });
});
