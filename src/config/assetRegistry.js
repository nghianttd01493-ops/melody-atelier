import registry from '../data/assetRegistry.json';

const LEGACY_TYPE_TO_ASSET_ID = {
  acoustic: 'yamaha-f310',
  electric: 'gibson-les-paul',
};

/**
 * Resolve a 3D asset entry by explicit assetId or fallback modelType.
 */
export function resolveAssetEntry(assetId, modelType = 'acoustic') {
  if (assetId && registry.assets[assetId]) {
    return registry.assets[assetId];
  }
  const mappedId = LEGACY_TYPE_TO_ASSET_ID[modelType];
  if (!mappedId) return null;
  return registry.assets[mappedId] || null;
}

export function getClassificationLabel(classification) {
  if (!classification) return 'Chưa có mô hình 3D';
  if (classification === 'authentic_photogrammetry') return 'Quét 3D thực tế (Photogrammetry)';
  return 'Mô hình 3D thực tế PBR';
}

export { registry as assetRegistry };
