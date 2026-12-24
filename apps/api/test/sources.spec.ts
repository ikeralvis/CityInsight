import { parseCameras, parseIncidents, toLatLng } from '../src/datasets/sources.js';

it('turns UTM zone 30N into degrees', () => {
  const [lat, lng] = toLatLng(4792953.64, 507650.15);
  expect(lat).toBeCloseTo(43.28937, 4);
  expect(lng).toBeCloseTo(-2.9057, 3);
  expect(toLatLng(43.26, -2.93)).toEqual([43.26, -2.93]);
});

it('keeps the Bizkaia cameras around Bilbao that have an image, over https', () => {
  const camera = { cameraName: 'A', latitude: '4792953.64', longitude: '507650.15', urlImage: 'http://www.bizkaimove.com/camaras/cam1.jpg' };
  const found = parseCameras([
    { ...camera, sourceId: '2' },
    { ...camera, sourceId: '5' },
    { ...camera, sourceId: '2', urlImage: undefined },
    { ...camera, sourceId: '2', latitude: '4700000' },
  ]);
  expect(found.map((f) => f.properties.imageUrl)).toEqual(['https://www.bizkaimove.eus/camaras/cam1.jpg']);
});

it('keeps only the incidents of the area', () => {
  const incident = { incidenceType: 'Obras', startDate: '2026-12-24T10:00:00', latitude: '43.26', longitude: '-2.93' };
  expect(parseIncidents([incident, { ...incident, latitude: '42.5' }, { ...incident, latitude: undefined }])).toHaveLength(1);
});
