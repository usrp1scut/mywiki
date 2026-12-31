// Share the tokenizer settings with the site's search plugin.
export const indexOptions = {language: ['en', 'zh']};

// The scanner allocates IDs in file-read completion order. Keep the original
// order within each page and the same ID for each title and its description.
export function orderedDocuments(entries) {
  const ids = new Map();
  const groups = entries.map(({documents}) => documents.toSorted((a, b) =>
    a.u < b.u ? -1 : a.u > b.u ? 1 : a.i - b.i));
  for (const group of groups) {
    for (const {i} of group) {
      if (!ids.has(i)) ids.set(i, ids.size + 1);
    }
  }
  return groups.map(group => group.map(doc => {
    const row = {...doc, i: ids.get(doc.i)};
    if (doc.p !== undefined) {
      if (!ids.has(doc.p)) throw new Error(`Missing search parent for ${doc.u}`);
      row.p = ids.get(doc.p);
    }
    return row;
  }));
}
