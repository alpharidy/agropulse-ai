export interface MapProviderStatus {
  name: string;
  configured: boolean;
  activeProvider: 'mapbox' | 'offline-vector';
  mode: string;
  notes: string;
}

export function getMapProviderStatus(): MapProviderStatus {
  const configured = Boolean(process.env.MAPBOX_ACCESS_TOKEN?.trim());
  return {
    name: 'Mapbox Vector Maps',
    configured,
    activeProvider: configured ? 'mapbox' : 'offline-vector',
    mode: configured ? 'Mapbox + Offline-Vector Fallback' : 'Built-in Offline-Resilient Geo-Map',
    notes: configured
      ? 'MAPBOX_ACCESS_TOKEN is configured for vector tile overlays.'
      : 'MAPBOX_ACCESS_TOKEN is not set. Using the built-in offline-capable Nigeria & West Africa geo-map until a Mapbox key is configured.',
  };
}
