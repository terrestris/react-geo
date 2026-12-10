// jsdom cannot create the WebGL context or workers used by MapLibre.
// Keep the real OpenLayers adapter, mocking only its MapLibre rendering backend.
export const Map = jest.fn().mockImplementation(({ container }) => {
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  return {
    on: jest.fn(),
    once: jest.fn(),
    remove: jest.fn(),
    jumpTo: jest.fn(),
    resize: jest.fn(),
    redraw: jest.fn(),
    getCanvas: () => canvas,
    getContainer: () => container,
    queryRenderedFeatures: jest.fn().mockReturnValue([])
  };
});
