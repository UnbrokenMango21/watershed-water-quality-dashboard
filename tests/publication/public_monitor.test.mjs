import test from 'node:test';
import assert from 'node:assert/strict';
import { checkViewMetadata, loadConfig } from '../../scripts/ops/public_monitor.mjs';

const { views, neverPublic } = loadConfig();

function exactMetadata(dataset) {
  return {
    capabilities: 'Query',
    hasAttachments: false,
    relationships: [],
    fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }, ...dataset.fields.filter(f => f.public === true).map(f => ({ name: f.name, type: f.type }))],
  };
}

test('every public view in the resource config maps to a schema dataset', () => {
  assert.deepEqual(views.map(v => v.kind).sort(), ['latest', 'measurements', 'observations', 'sites']);
  for (const view of views) assert.match(view.url, /^https:\/\/services9\.arcgis\.com\/.+\/FeatureServer\/\d+$/);
});

test('metadata that matches the allowlist exactly passes', () => {
  for (const { dataset } of views) assert.deepEqual(checkViewMetadata(exactMetadata(dataset), dataset, neverPublic), []);
});

test('an extra field, a protected field, a changed type or a missing field fails closed', () => {
  const { dataset } = views.find(v => v.kind === 'observations');
  const base = exactMetadata(dataset);
  const extra = { ...base, fields: [...base.fields, { name: 'new_internal_field', type: 'esriFieldTypeString' }] };
  assert.match(checkViewMetadata(extra, dataset, neverPublic).join(' '), /Unexpected fields: new_internal_field/);
  const leaked = { ...base, fields: [...base.fields, { name: 'reviewer_user_id', type: 'esriFieldTypeString' }] };
  assert.match(checkViewMetadata(leaked, dataset, neverPublic).join(' '), /Protected fields are public: reviewer_user_id/);
  const retyped = { ...base, fields: base.fields.map((f, i) => (i === 1 ? { ...f, type: 'esriFieldTypeBlob' } : f)) };
  assert.match(checkViewMetadata(retyped, dataset, neverPublic).join(' '), /Changed field types/);
  const missing = { ...base, fields: base.fields.slice(0, -1) };
  assert.match(checkViewMetadata(missing, dataset, neverPublic).join(' '), /Missing fields/);
  const duplicated = { ...base, fields: [...base.fields, base.fields[1]] };
  assert.match(checkViewMetadata(duplicated, dataset, neverPublic).join(' '), /appears twice/);
});

test('editing capabilities, attachments, relationships and ArcGIS errors all fail', () => {
  const { dataset } = views[0];
  const base = exactMetadata(dataset);
  assert.match(checkViewMetadata({ ...base, capabilities: 'Query,Update' }, dataset, neverPublic).join(' '), /expected only Query/);
  assert.match(checkViewMetadata({ ...base, hasAttachments: true }, dataset, neverPublic).join(' '), /Attachments/);
  assert.match(checkViewMetadata({ ...base, relationships: [{ id: 0 }] }, dataset, neverPublic).join(' '), /Relationships/);
  assert.match(checkViewMetadata({ error: { code: 499, message: 'Token Required' } }, dataset, neverPublic).join(' '), /499/);
  assert.deepEqual(checkViewMetadata(null, dataset, neverPublic), ['No metadata returned.']);
});
