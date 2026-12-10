import { MapLibreLayer } from '@geoblocks/ol-maplibre-layer';
import { renderInMapContext } from '@terrestris/react-util/dist/Util/rtlTestUtils';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OlLayer from 'ol/layer/Layer';
import OlLayerTile from 'ol/layer/Tile';
import OlLayerVectorTile from 'ol/layer/VectorTile';
import OlMap from 'ol/Map';
import OlSourceOsm from 'ol/source/OSM';
import OlSourceVectorTile from 'ol/source/VectorTile';
import View from 'ol/View';
import React from 'react';

import TestUtil from '../Util/TestUtil';
import LayerSwitcher from './LayerSwitcher';

describe('<LayerSwitcher />', () => {
  let map: OlMap;
  let layers: OlLayer[];

  beforeEach(() => {
    layers = [
      new OlLayerTile({
        source: new OlSourceOsm()
      }),
      new OlLayerTile({
        source: new OlSourceOsm()
      })
    ];
    map = TestUtil.createMap();
    map.addLayer(layers[0]);
    map.addLayer(layers[1]);
  });

  afterEach(() => {
    map?.dispose();
    jest.restoreAllMocks();
    layers = [];
  });

  it('is defined', () => {
    expect(LayerSwitcher).not.toBeUndefined();
  });

  it('can be rendered', () => {
    const { container } = renderInMapContext(map, <LayerSwitcher layers={layers} />);
    expect(container).toBeVisible();
  });

  it('contains map element', () => {
    const { container } = renderInMapContext(map, <LayerSwitcher layers={layers} />);
    const mapElement = within(container).getByRole('menu');
    expect(mapElement).toBeVisible();
  });

  it('adds a custom className', () => {
    renderInMapContext(map, <LayerSwitcher layers={layers} className="peter" />);
    const firstChild = screen.getByRole('menu');
    expect(firstChild).toHaveClass('peter');
  });

  it('passes style prop', () => {
    renderInMapContext(map, <LayerSwitcher layers={layers} style={{
      backgroundColor: 'yellow',
      position: 'inherit'
    }} />);
    const firstChild = screen.getByRole('menu');
    expect(firstChild).toHaveStyle({
      "background-color": 'rgb(255, 255, 0)'
    });
    expect(firstChild).toHaveStyle({
      position: 'inherit'
    });
  });

  it('sets all but one layer to invisible', () => {
    renderInMapContext(map, <LayerSwitcher layers={layers} />);
    const layer0visibile = layers[0].getVisible();
    const layer1visibile = layers[1].getVisible();
    expect(layer0visibile && layer1visibile).toBe(false);
    expect(layer0visibile || layer1visibile).toBe(true);
  });

  it('switches the visible layer on click', async () => {
    const { container } = renderInMapContext(map, <LayerSwitcher layers={layers} />);

    // eslint-disable-next-line testing-library/no-container,testing-library/no-node-access
    const layerSwitcher = container.querySelector('.react-geo-layer-switcher');

    const switcher = within(layerSwitcher).getByRole('button');

    const layer0visible = layers[0].getVisible();
    const layer1visible = layers[1].getVisible();

    await userEvent.click(switcher);

    expect(layers[0].getVisible()).toBe(!layer0visible);
    expect(layers[1].getVisible()).toBe(!layer1visible);
  });

  it('assumes the first provided layer as visible if the initial visibility of all layers is false', () => {
    layers.forEach(l => l.setVisible(false));
    renderInMapContext(map, <LayerSwitcher layers={layers} />);
    expect(layers[0].getVisible()).toBeTruthy();
  });

  it('switches the visible layer when Enter key is pressed on focused div', async () => {
    const { container } = renderInMapContext(map, <LayerSwitcher layers={layers} />);

    // eslint-disable-next-line testing-library/no-container,testing-library/no-node-access
    const layerSwitcher = container.querySelector('.react-geo-layer-switcher');

    const switcher = within(layerSwitcher).getByRole('button');

    const layer0visible = layers[0].getVisible();
    const layer1visible = layers[1].getVisible();

    switcher.focus();
    await userEvent.keyboard('{Enter}');

    expect(layers[0].getVisible()).toBe(!layer0visible);
    expect(layers[1].getVisible()).toBe(!layer1visible);
  });

  it('switches the visible layer when Space key is pressed on focused div', async () => {
    const { container } = renderInMapContext(map, <LayerSwitcher layers={layers} />);

    // eslint-disable-next-line testing-library/no-container,testing-library/no-node-access
    const layerSwitcher = container.querySelector('.react-geo-layer-switcher');

    const switcher = within(layerSwitcher).getByRole('button');

    const layer0visible = layers[0].getVisible();
    const layer1visible = layers[1].getVisible();

    switcher.focus();
    await userEvent.keyboard(' ');

    expect(layers[0].getVisible()).toBe(!layer0visible);
    expect(layers[1].getVisible()).toBe(!layer1visible);
  });

  it('creates a vector-tile preview without changing the original layer', () => {
    const style = jest.fn(() => []);
    const vectorLayer = new OlLayerVectorTile({
      source: new OlSourceVectorTile({}),
      style,
      declutter: true,
      properties: { name: 'Vector background' }
    });
    layers[0].set('name', 'Raster background');
    layers[1] = vectorLayer;
    map.addLayer(vectorLayer);
    const addLayer = jest.spyOn(OlMap.prototype, 'addLayer');

    const { unmount } = renderInMapContext(map, <LayerSwitcher layers={layers} />);
    const preview = addLayer.mock.calls.map(([layer]) => layer)
      .find(layer => layer.get('originalLayer') === vectorLayer) as OlLayerVectorTile;

    expect(preview).toBeInstanceOf(OlLayerVectorTile);
    expect(preview.getStyleFunction()).toBe(style);
    expect(preview.getSource()).toBe(vectorLayer.getSource());
    expect(preview.getMapInternal()).not.toBe(map);
    expect(vectorLayer.getMapInternal()).toBe(map);
    expect(screen.getByText('Vector background')).toBeVisible();

    const disposeOriginal = jest.spyOn(vectorLayer, 'dispose');
    const disposePreview = jest.spyOn(preview, 'dispose');
    unmount();
    expect(disposePreview).toHaveBeenCalled();
    expect(disposeOriginal).not.toHaveBeenCalled();
  });

  it('creates independent MapLibre previews and preserves keyboard switching', async () => {
    const mapLibreLayer = new MapLibreLayer({
      mapLibreOptions: { style: 'https://example.com/style.json' },
      properties: { name: 'MapLibre background' }
    });
    layers[0].set('name', 'Raster background');
    layers[1] = mapLibreLayer;
    map.addLayer(mapLibreLayer);
    const originalMapLibreMap = mapLibreLayer.mapLibreMap;
    const addLayer = jest.spyOn(OlMap.prototype, 'addLayer');

    const { unmount } = renderInMapContext(map, <LayerSwitcher layers={layers} />);
    const preview = addLayer.mock.calls.map(([layer]) => layer)
      .find(layer => layer.get('originalLayer') === mapLibreLayer) as MapLibreLayer;

    expect(preview).toBeInstanceOf(MapLibreLayer);
    expect(preview.mapLibreMap).toBeDefined();
    expect(preview.mapLibreMap).not.toBe(originalMapLibreMap);
    expect(preview.getSource()).not.toBe(mapLibreLayer.getSource());
    expect(screen.getByText('MapLibre background')).toBeVisible();

    within(screen.getByRole('menu')).getByRole('button').focus();
    await userEvent.keyboard('{Enter}');
    expect(mapLibreLayer.getVisible()).toBe(true);
    expect(layers[0].getVisible()).toBe(false);
    expect(screen.getByText('Raster background')).toBeVisible();

    const removePreviewMap = jest.spyOn(preview.mapLibreMap!, 'remove');
    const removeOriginalMap = jest.spyOn(originalMapLibreMap!, 'remove');
    unmount();
    expect(removePreviewMap).toHaveBeenCalledTimes(1);
    expect(removeOriginalMap).not.toHaveBeenCalled();
  });

  it('synchronizes custom resolutions, center and rotation with the preview view', () => {
    map.setView(new View({
      center: [1000, 2000],
      resolutions: [2000, 1000, 500, 250],
      zoom: 1,
      rotation: 0.2
    }));
    const addLayer = jest.spyOn(OlMap.prototype, 'addLayer');
    renderInMapContext(map, <LayerSwitcher layers={layers} />);
    const preview = addLayer.mock.calls[0][0] as OlLayer;
    const previewView = preview.getMapInternal()!.getView();

    expect(previewView).not.toBe(map.getView());
    expect(previewView.getResolutions()).toEqual([2000, 1000, 500, 250]);
    expect(previewView.getResolution()).toBe(1000);
    expect(previewView.getRotation()).toBe(0.2);

    act(() => {
      map.getView().setCenter([3000, 4000]);
      map.getView().setZoom(2);
      map.getView().setRotation(0.5);
    });

    expect(previewView.getCenter()).toEqual([3000, 4000]);
    expect(previewView.getResolution()).toBe(500);
    expect(previewView.getRotation()).toBe(0.5);
  });

});
