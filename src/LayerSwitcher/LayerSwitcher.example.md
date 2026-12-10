This example shows the LayerSwitcher component.
Just click on the switcher to change the layer.
The passed layers are handled like only one of it can be visible.

Tile layers, OpenLayers vector-tile layers (including layers styled with
`ol-mapbox-style`) and `MapLibreLayer` instances from
`@geoblocks/ol-maplibre-layer` are supported. Each preview uses a separate layer
and renderer; MapLibre previews also have their own MapLibre map instance.

The MapLibre adapter and `maplibre-gl` are required peer dependencies. When using
MapLibre v6, configure its worker URL once in the consuming application before
creating maps, following the [MapLibre installation documentation](https://maplibre.org/maplibre-gl-js/docs/#installation).
The switcher reuses the supplied style/request options, so no preview factory is
needed. MapLibre previews use the standard Web Mercator camera conversion and
derive their zoom from the preview view's resolution, including custom resolution
ladders. Application-specific `translateZoom` callbacks are not copied because
they may capture the original map.

```jsx
import LayerSwitcher from '@terrestris/react-geo/dist/LayerSwitcher/LayerSwitcher';
import MapComponent from '@terrestris/react-geo/dist/Map/MapComponent/MapComponent';
import MapContext from '@terrestris/react-util/dist/Context/MapContext/MapContext';
import OlLayerTile from 'ol/layer/Tile';
import OlMap from 'ol/Map';
import { fromLonLat } from 'ol/proj';
import OlSourceOsm from 'ol/source/OSM';
import OlSourceTileWMS from 'ol/source/TileWMS';
import OlView from 'ol/View';
import {
  useEffect,
  useState
} from 'react';

const LayerSwitcherExample = () => {
  const [map, setMap] = useState();
  const [pressed, setPressed] = useState();

  useEffect(() => {
    const newMap = new OlMap({
      layers: [
        new OlLayerTile({
          properties: {
            name: 'OSM'
          },
          source: new OlSourceOsm()
        }),
        new OlLayerTile({
          properties: {
            name: 'OSM-WMS'
          },
          source: new OlSourceTileWMS({
            url: 'https://ows.terrestris.de/osm/service?',
            params: {
              LAYERS: 'OSM-WMS'
            }
          })
        })
      ],
      view: new OlView({
        center: fromLonLat([8, 50]),
        zoom: 9
      })
    });

    setMap(newMap);
  }, []);

  if (!map) {
    return null;
  }

  return (
    <div>
      <MapContext.Provider value={map}>
        <MapComponent
          map={map}
          style={{
            position: 'relative',
            height: '400px'
          }}
        >
          <LayerSwitcher
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '10px',
              zIndex: 2,
              backgroundColor: 'yellow'
            }}
            map={map}
            layers={map.getLayers().getArray()}
          />
        </MapComponent>
      </MapContext.Provider>
    </div>
  );
}

<LayerSwitcherExample />
```
