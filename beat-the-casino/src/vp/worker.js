import { allHolds, tableById } from './engine.js';

self.onmessage = e => {
  const { id, hand, tableId } = e.data;
  self.postMessage({ id, holds: allHolds(hand, tableById(tableId)) });
};
