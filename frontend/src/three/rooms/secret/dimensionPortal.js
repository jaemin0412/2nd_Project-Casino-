import * as THREE from 'three';

export function createDimensionPortal(color, width=1.85, height=3.2) {
  const root=new THREE.Group();
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    uniforms:{ time:{value:0}, tint:{value:new THREE.Color(color)} },
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec2 vUv;uniform float time;uniform vec3 tint;
      void main(){vec2 p=(vUv-.5)*2.;float r=length(p*vec2(1.,.8));float angle=atan(p.y,p.x);
      float stream=.5+.5*sin(angle*5.+r*17.-time*2.4);
      float rings=.5+.5*sin(r*20.-time*3.);
      float mask=1.-smoothstep(.87,1.,max(abs(p.x),abs(p.y)));
      float edge=smoothstep(.60,.94,r);
      vec3 c=mix(tint*.07,tint*(.5+stream*.7+rings*.3),edge*.8+.18);
      gl_FragColor=vec4(c,mask);}
    `
  });
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);
  pane.position.y=height/2;root.add(pane);
  const frameMat=new THREE.MeshStandardMaterial({color:0x4d423a,metalness:.8,roughness:.25,emissive:color,emissiveIntensity:.14});
  for(const x of [-width/2,width/2]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.09,height,.10),frameMat);post.position.set(x,height/2,.04);root.add(post);
  }
  const cap=new THREE.Mesh(new THREE.BoxGeometry(width+.12,.09,.10),frameMat);cap.position.set(0,height,.04);root.add(cap);
  root.userData.portalMaterial=material;
  return root;
}
