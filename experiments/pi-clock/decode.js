// Decode the embedded GLB locally so the demo also works over file://.
export async function decodeModel() {
  const bytes = Uint8Array.from(atob(CLOCK_MODEL), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
