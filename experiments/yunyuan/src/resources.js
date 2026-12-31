// The web preview uses HTTP content encoding. The portable file contains
// the same bytes in embedded gzip blocks and works without a server.
export function external(src){return src.startsWith('./garden-assets/')}
export async function resource(src,signal){
  if(external(src)){
    const response=await fetch(src,{signal})
    if(!response.ok)throw Error('Local asset '+response.status)
    return response
  }
  const bytes=Uint8Array.from(atob(src),c=>c.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
}
