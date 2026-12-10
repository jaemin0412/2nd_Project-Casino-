// The source GLB stays intact. Limit only this game's decoded GPU textures.
export async function prepareDealerTextures(root){
  const maps=new Map();root.traverse(o=>{for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){if(m.map)maps.set(m.map,2048);if(m.normalMap)maps.set(m.normalMap,1024);}});
  for(const [map,limit]of maps){
    const image=map.image,width=image?.width,height=image?.height;
    if(!width||!height||Math.max(width,height)<=limit)continue;
    const scale=limit/Math.max(width,height);
    try{
      const resized=await createImageBitmap(image,{resizeWidth:Math.round(width*scale),resizeHeight:Math.round(height*scale),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});
      map.image=resized;map.needsUpdate=true;image.close?.();
    }catch{ /* Keep the original texture on browsers without bitmap resizing. */ }
  }
}
