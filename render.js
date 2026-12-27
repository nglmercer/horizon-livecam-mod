function he(e,a){let i=a.get("index");if(!i||!/^\d+$/.test(i))return;let f=Number(i),o=e.views[f];if(!o)return;let n={yaw:o.yaw,pitch:o.pitch,fov:o.fov,panX:0,panY:0};for(let[r,s,c]of[["yaw",-360,360],["pitch",o.minPitch,83],["fov",6,82],["panX",-2,2],["panY",-2,2]]){let p=a.get(r);if(!p&&(r==="panX"||r==="panY"))continue;if(!p||!Number.isFinite(Number(p))||Number(p)<s||Number(p)>c)return;n[r]=Number(p)}return{index:f,camera:n}}function pe(e,a){return e*a<=0?0:2*e*a/(e+a)}function se(e,a){let i=e.frames,f=0,o=i.length-1;if(a<=0)return{...i[0]};if(a>=i[o].t)return{...i[o]};while(o-f>1){let d=o+f>>1;if(i[d].t>a)o=d;else f=d}let n=i[f],r=i[o],s=i[f-1],c=i[o+1],p=r.t-n.t,v=(a-n.t)/p,l=(d)=>{let h=r[d]-n[d];if(!e.smooth)return n[d]+v*h;let R=s?pe((n[d]-s[d])/(n.t-s.t),h/p):0,A=c?pe(h/p,(c[d]-r[d])/(c.t-r.t)):0;return n[d]+h*v*v*(3-2*v)+p*v*(1-v)*((1-v)*R-v*A)};return{t:a,x:l("x"),y:l("y"),z:l("z"),yaw:l("yaw"),pitch:l("pitch"),fov:l("fov")}}function ve(e){let a=Math.max(0,Math.min(1,(e-0.205)/0.795)),i=-2+2.723*a*a*(3-2*a),f=0.69-0.614*e,o=1/Math.hypot(1,f),n=o/Math.hypot(1,i);return[n,f*o,i*n]}function Se(e){let a=new Uint8Array(e*e*2),i=new Float32Array(e*e),f=76119;for(let o=0;o<2;o++){i.fill(0);let n=0;for(let r=4,s=1;r<=128;r*=2,s*=0.55){let c=new Float32Array(r*r);for(let l=0;l<c.length;l++)f=Math.imul(f,1664525)+1013904223>>>0,c[l]=f/4294967296;let p=r/e,v=(l)=>l*l*(3-2*l);for(let l=0;l<e;++l){let d=Math.floor(l*p),h=d*r,R=(d+1)%r*r,A=v(l*p-d);for(let m=0;m<e;++m){let M=Math.floor(m*p),P=(M+1)%r,D=v(m*p-M),g=c[h+M]*(1-D)+c[h+P]*D,S=c[R+M]*(1-D)+c[R+P]*D;i[l*e+m]+=(g*(1-A)+S*A)*s}}n+=s}for(let r=0;r<i.length;r++)a[r*2+o]=Math.round(i[r]*255/n)}return a}function xe(e,a,i){e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texImage2D(e.TEXTURE_2D,0,e.RG8,256,256,0,e.RG,e.UNSIGNED_BYTE,Se(256)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.generateMipmap(e.TEXTURE_2D);for(let o of[a,i])e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"weather"),1);e.activeTexture(e.TEXTURE0)}var be=`
uniform float phase;
uniform float cloudTime;
uniform sampler2D weather;
uniform vec3 sun;
vec2 wind() { return vec2(7.,14.)+vec2(19.5,-5.)*cloudTime; }
const float grid=36.;
const float height=5.6;
float goldenHour() { return smoothstep(.08,.95,phase); }
vec3 horizon(float warm, float mu) {
  float lit=smoothstep(-.65,.96,mu);
  return mix(vec3(.78,.898,1.),mix(vec3(.855,.545,.74),vec3(1.,.589,.354),lit),warm);
}
vec3 sunColor(float warm) { return mix(vec3(1.,.97,.87),vec3(1.,.564,.31),warm); }
vec3 clearSky(float y,float mu,float warm) {
  float below=smoothstep(0.,.27,-y);
  y=max(0.,y);
  vec3 zenith=mix(vec3(.047,.302,.672),vec3(.12,.148,.445),warm);
  float up=clamp(1.235*y/(.24+y),0.,1.);
  vec3 rgb=mix(horizon(warm,mu),zenith,up);
  float band=4.*up*(1.-up);
  rgb+=band*mix(vec3(.005,.065,.1),vec3(.135,-.008,.028),warm);
  float radius=max(0.,1.-mu);
  rgb+=sunColor(warm)*(.32/(1.+22.*radius)+.32/(1.+244.*radius));
  return mix(rgb,rgb*vec3(.72,.81,.9),below);
}

// A deck is a two-dimensional grid of voxel columns. Walk the horizontal
// grid in ray order, then intersect each occupied column's vertical interval.
// The layers scroll independently but never rotate with the camera.
float cellWeather(vec2 cell, bool high) {
  vec2 w=textureLod(weather,(cell+.5)/grid,0.).rg;
  return high?w.g:w.r;
}

vec4 cloudDeck(vec3 d, vec3 sun, float mu, float warm, bool high) {
  float unit=high?.315:.41;
  float level=high?12.5:height;
  float threshold=high?.588:.527;
  vec2 origin=high?wind()*1.56+vec2(4.,-8.):wind();
  float t=level/d.y;
  float limit=(level+unit*4.)/d.y;
  vec2 start=origin+t*d.xz;
  vec2 cell=floor(start);
  vec2 side=sign(d.xz);
  vec2 stepTime=1./max(abs(d.xz),vec2(.00001));
  vec2 next=t+(.5+side*(.5-fract(start)))*stepTime;
  vec3 normal=vec3(0.,-1.,0.);
  for (int i=0;i<28;++i) {
    float v=cellWeather(cell,high);
    float leave=min(next.x,next.y);
    if (v>threshold) {
      // Clouds grow in integer steps both above and below their main shelf.
      float lo=level+unit*step(v,threshold+.13);
      float hi=level+unit*min(4.,2.+floor((v-threshold)*10.));
      float hit=max(t,lo/d.y);
      if (hit<leave && hit*d.y<hi) {
        if (t<lo/d.y) normal=vec3(0.,-1.,0.);
        float thickness=(hi-lo)/unit;
        float bottom=abs(normal.y);
        float up=(hit*d.y-lo)/(hi-lo);
        float light=dot(normal,sun);
        float adjacent=cellWeather(cell+sun.xz,high);
        float exposed=smoothstep(-.10,.15,v-adjacent);
        float diffuse=.56+.30*light+.20*up+.27*exposed-.095*thickness;
        diffuse-=.12*bottom;
        float facing=smoothstep(.12,1.,mu);
        vec3 bright=mix(vec3(1.,.998,.98),vec3(1.,.70,.395),warm);
        vec3 base=mix(vec3(.51,.655,.853),vec3(.422,.261,.513),warm);
        vec3 shade=mix(base,bright,clamp(diffuse,0.,1.));
        float thin=1.-.25*thickness;
        shade+=sunColor(warm)*thin*(.11+.42*facing+.10*exposed);
        shade+=vec3(.20,.048,.012)*warm*facing;
        float alpha=smoothstep(.054,.265,d.y)*(high?.75:.97);
        return vec4(shade,alpha);
      }
    }
    if (leave>=limit) break;
    vec2 axis=next.x<next.y?vec2(1.,0.):vec2(0.,1.);
    normal=vec3(-axis.x*side.x,0.,-axis.y*side.y);
    next+=stepTime*axis;
    cell+=side*axis;
    t=leave;
  }
  return vec4(0.);
}
`,Ee=`#version 300 es
precision highp float;
in vec2 screen;
uniform mat3 axes;
uniform vec2 lens;
uniform vec2 shift;
out vec4 color;
${be}

void main() {
  vec3 d=normalize(axes*vec3(screen*lens+shift,1.));
  float mu=dot(d,sun);
  float warm=goldenHour();
  vec3 rgb=clearSky(d.y,mu,warm);
  if (d.y>.001) {
    vec3 right=normalize(vec3(sun.z,0.,-sun.x));
    vec3 up=cross(sun,right);
    vec2 q=abs(vec2(dot(d,right),dot(d,up)));
    float disk=step(.96,mu)*(1.-smoothstep(.039,.041,max(q.x,q.y)));
    float halo=1./(1.+382.*max(0.,1.-mu));
    rgb+=vec3(1.,.898,.77)*disk*.92;
    if (d.y>.054) {
      vec4 high=cloudDeck(d,sun,mu,warm,true);
      vec4 low=cloudDeck(d,sun,mu,warm,false);
      rgb=mix(rgb,high.rgb,high.a);
      rgb=mix(rgb,low.rgb,low.a);
    }
    rgb+=sunColor(warm)*halo*.52*smoothstep(.001,.042,d.y);
  }
  color=vec4(rgb,1.);
}`,ye=`#version 300 es
precision highp float;
uniform highp sampler2DArray atlas;
uniform highp sampler2DShadow shadowMap;
uniform mat4 lightSpace;
uniform vec3 normalBias;
uniform vec3 eye;
uniform vec2 extent;
in vec3 tex;
in vec3 world;
in float light;
flat in int material;
flat in vec3 faceNormal;
out vec4 color;
${be}

// Four hardware-filtered depth comparisons cover a three-texel footprint.
// Bias along the actual receiver normal so grazing sunlight stays stable.
float sunlight(vec3 normal) {
  vec3 receiver=world+normal*dot(abs(normal),normalBias);
  vec3 p=(lightSpace*vec4(receiver,1.)).xyz;
  p.z-=.000015;
  vec2 d=.5/vec2(textureSize(shadowMap,0));
  return .25*(texture(shadowMap,vec3(p.xy+d,p.z)) +
              texture(shadowMap,vec3(p.xy-d,p.z)) +
              texture(shadowMap,vec3(p.xy+vec2(-d.x,d.y),p.z)) +
              texture(shadowMap,vec3(p.xy+vec2(d.x,-d.y),p.z)));
}
void main(){
  vec4 px=texture(atlas,tex);
  if (material!=2 && px.a<.44) discard;
  vec3 delta=world-eye;
  float dist=length(delta);
  vec3 ray=delta/max(.01,dist);
  float warm=goldenHour();
  float mu=dot(ray,sun);

  // Project the same weather system onto the terrain, independent of the
  // viewer's orientation. A low mip level softens the moving penumbra.
  vec2 coord=((world.xz-extent*.5)*.106+wind()+sun.xz*(height/max(.3,sun.y)))/grid;
  float cloudShade=smoothstep(.436,.60,textureLod(weather,coord,2.6).r);
  vec3 normal=faceNormal;
  if (material==3 && dot(normal,sun)<0.) normal=-normal;
  float facing=max(0.,dot(normal,sun));
  // Fade through grazing incidence when the sun crosses a vertical wall.
  float direct=facing>.001?sunlight(normal)*smoothstep(.001,normal.y>.99?.075:.17,facing):0.;
  float diffuse=material==3?.38:facing;
  vec3 ambient=mix(vec3(.18,.21,.34),vec3(.24,.19,.332),warm);
  vec3 fill=mix(vec3(1.018,1.025,1.036),vec3(1.04,.837,.79),warm);
  vec3 lighting=mix(ambient,fill,light);
  vec3 shade=mix(vec3(.68,.755,.89),vec3(.695,.714,.89),warm);
  lighting*=mix(shade,vec3(1.),direct);
  lighting+=vec3(1.,.77,.411)*(.21+.39*warm)*diffuse*light*direct;
  lighting*=1.-vec3(.188,.166,.102)*cloudShade*mix(.28,1.,direct);
  lighting*=mix(.90,1.035,smoothstep(.36,.95,light));
  vec3 rgb=px.rgb*lighting;
  float grazing=1.-abs(dot(faceNormal,ray));
  rgb+=sunColor(warm)*grazing*grazing*.14*facing*light*direct;

  if (material==2) {
    vec2 waves=texture(weather,world.xz*vec2(.18,.052)+wind()*.055).rg-.5;
    vec3 reflection=normalize(vec3(ray.x,-ray.y,ray.z)+vec3(waves.x,.86*waves.y,.4*waves.x)*.24);
    float alignment=dot(reflection,sun);
    float fresnel=1.-abs(ray.y);
    fresnel*=fresnel;
    vec3 sky=clearSky(reflection.y,alignment,warm);
    if (reflection.y>.054) {
      vec4 cloud=cloudDeck(reflection,sun,alignment,warm,false);
      sky=mix(sky,cloud.rgb,cloud.a*.77);
    }
    rgb=mix(rgb,sky,.235+.55*fresnel*fresnel);
    rgb+=vec3(.015,.08,.069)*(1.-fresnel);
    rgb+=sunColor(warm)*smoothstep(.9925,.9999,alignment)*1.45*direct;
  }
  vec2 edge=abs(world.xz/extent*2.-1.);
  float fade=smoothstep(.72,.997,max(edge.x,edge.y));
  float fog=smoothstep(19.,max(55.,min(extent.x,extent.y)*.69),dist);
  vec3 mist=horizon(warm,mu);
  rgb=mix(rgb,mist,fog*(.63+.14*smoothstep(.54,1.,mu)));
  rgb+=sunColor(warm)*(.052+.21*fog)/(1.+24.*max(0.,1.-mu));
  color=vec4(mix(rgb,clearSky(ray.y,mu,warm),fade),material==2?mix(px.a,1.,fade):1.);
}`;function ze(e,a,i,f){let[o,n,r]=a,s=Math.hypot(o,r),c=[[r/s,0,-o/s],[-o*n/s,s,-r*n/s],[-o,-n,-r]],p=c.map((d)=>d.reduce((h,R,A)=>h+Math.abs(R)*e[A],2)),v=new Float32Array(16);v[15]=1;for(let d=0;d<3;d++){v[12+d]=0.5;for(let h=0;h<3;h++){let R=c[d][h]/p[d];v[h*4+d]=R,v[12+d]-=0.5*e[h]*R}}let l=e.map((d,h)=>0.002+1.5*(Math.abs(c[0][h])*p[0]/i+Math.abs(c[1][h])*p[1]/f));return{matrix:v,bias:l}}async function ue(e,a){let i=await fetch(e,{mode:"same-origin",credentials:"omit"});if(!i.ok||!i.body)throw Error(e);let f=await i.arrayBuffer(),o=new DataView(f),r=f.byteLength>=18&&o.getUint16(0)===8075&&o.getUint8(2)===8&&o.getUint32(f.byteLength-4,!0)===a?await new Response(new Blob([f]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():f;if(r.byteLength!==a)throw Error(e);return r}var we=`#version 300 es
out vec2 screen;
void main() {
  screen=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(screen,1.,1.);
}`,Te=`#version 300 es
precision highp float;
layout(location=0) in uvec3 lo;
layout(location=1) in uvec3 hi;
layout(location=2) in uvec4 info;
out vec3 tex;
vec2 st;
vec3 quad() {
  vec3 a=vec3(lo)/16., b=vec3(hi)/16.;
  uint face=info.x;
  int axis=int(face/2u);
  st=vec2(gl_VertexID&1,gl_VertexID>>1);
  uint occlusion=info.z>>8u;
  if((occlusion&3u)+((occlusion>>6u)&3u)>((occlusion>>2u)&3u)+((occlusion>>4u)&3u)) st.x=1.-st.x;
  vec3 p;
  if(axis==0) p=mix(a,b,vec3(0.,st.y,st.x));
  else if(axis==1) p=mix(a,b,vec3(st.x,0.,st.y));
  else if(axis==2) p=mix(a,b,vec3(st,0.));
  else p=mix(a,b,vec3(st,face==6u?st.x:1.-st.x));
  vec2 uv=axis==0?p.zy:axis==1?p.xz:p.xy;
  if(axis!=1) uv.y=-uv.y;
  if(face==1u || face==4u) uv.x=-uv.x;
  if(axis==3) uv=vec2(st.x,1.-st.y);
  tex=vec3(uv,float(info.y));
  return p;
}`,De=Te+`
uniform mat4 lightSpace;
uniform vec3 sun;
void main() {
  vec3 p=quad();
  uint face=info.x;
  gl_Position=vec4(2.*(lightSpace*vec4(p,1.)).xyz-1.,1.);
  if ((info.z&255u)==0u && face<6u && sun[int(face/2u)]*((face&1u)==0u?1.:-1.)<=0.)
    gl_Position=vec4(3.,3.,3.,1.);
}`,Ie=`#version 300 es
precision highp float;
uniform highp sampler2DArray atlas;
in vec3 tex;
void main() {
  if (textureLod(atlas,tex,0.).a<.44) discard;
}`,Ne=Te+`
uniform vec3 eye;
uniform mat3 axes;
uniform vec2 lens;
uniform vec2 shift;
out vec3 world;
out float light;
flat out vec3 faceNormal;
flat out int material;
void main() {
  vec3 p=quad();
  uint face=info.x;
  int axis=int(face/2u);
  faceNormal=vec3(0.);
  if(axis<3) faceNormal[axis]=(face&1u)==0u?1.:-1.;
  else faceNormal=vec3(.70710678,0.,face==6u?-.70710678:.70710678);
  material=int(info.z&255u);
  uint occlusion=info.z>>8u;
  float ao=float((occlusion >> (2u*uint(st.x+2.*st.y)))&3u);
  light=(float(info.w)/255.)*(1.-.09*ao);
  world=p;
  vec3 pos=(p-eye)*axes;
  // Perspective with near and far planes at 0.08 and 768 local blocks.
  gl_Position=vec4((pos.xy-pos.z*shift)/lens,1.00020835*pos.z-.16001667,pos.z);
  if(material==0 && axis<3 && (eye[axis]-p[axis])*((face&1u)==0u?1.:-1.) < 0.)
    gl_Position=vec4(3.,3.,3.,1.);
}`;function Re(e,a,i,f,o){let n=e.canvas;function r(z,T){let E=e.createProgram();for(let[w,N]of[[e.VERTEX_SHADER,z],[e.FRAGMENT_SHADER,T]]){let _=e.createShader(w);if(e.shaderSource(_,N),e.compileShader(_),!e.getShaderParameter(_,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(_)??"shader");e.attachShader(E,_),e.deleteShader(_)}if(e.linkProgram(E),!e.getProgramParameter(E,e.LINK_STATUS))throw Error(e.getProgramInfoLog(E)??"link");let u=(w)=>e.getUniformLocation(E,w);return{p:E,cloudTime:u("cloudTime"),phase:u("phase"),shift:u("shift"),axes:u("axes"),lens:u("lens"),sun:u("sun"),lightSpace:u("lightSpace")}}let s=r(we,Ee),c=r(Ne,ye);xe(e,s.p,c.p);let p=e.getUniformLocation(c.p,"eye");if(e.useProgram(c.p),e.uniform2f(e.getUniformLocation(c.p,"extent"),a.size[0],a.size[2]),a.materials>e.getParameter(e.MAX_ARRAY_TEXTURE_LAYERS))throw Error("atlas");let v=e.TEXTURE_2D_ARRAY;e.bindTexture(v,e.createTexture()),e.texImage3D(v,0,e.RGBA8,16,16,a.materials,0,e.RGBA,e.UNSIGNED_BYTE,f),e.texParameteri(v,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(v,e.TEXTURE_MIN_FILTER,e.NEAREST_MIPMAP_LINEAR),e.generateMipmap(v);let l=a.quads-a.water;e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,i,e.STATIC_DRAW);function d(z){let T=e.createVertexArray();e.bindVertexArray(T);for(let E=0;E<3;E++)e.enableVertexAttribArray(E),e.vertexAttribIPointer(E,E===2?4:3,e.UNSIGNED_SHORT,20,z*20+E*6),e.vertexAttribDivisor(E,1);return T}let h=d(0),R=a.water?d(l):null;e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA);let A=r(De,Ie),m=Math.hypot(a.size[0],a.size[2]),M=globalThis.matchMedia?.("(pointer: coarse)").matches,P=e.getParameter(e.MAX_TEXTURE_SIZE),D=Math.min(P,M?1792:3584,Math.ceil((m+2)*16)),g=Math.min(P,M?1280:2560,Math.ceil((a.size[1]+m*0.58+2)*16)),S=e.createFramebuffer(),te=e.createTexture();if(e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,te),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,D,g),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL),e.bindFramebuffer(e.FRAMEBUFFER,S),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,te,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw Error("shadow map");e.bindFramebuffer(e.FRAMEBUFFER,null),e.uniform1i(e.getUniformLocation(c.p,"shadowMap"),3);let H=e.getUniformLocation(c.p,"normalBias"),I=NaN;function W(z,T){let E=T?T.start+(T.end-T.start)*z:z;if(E===I)return;I=E;let u=ve(I),w=ze(a.size,u,D,g);e.useProgram(s.p),e.uniform3fv(s.sun,u),e.useProgram(c.p),e.uniform3fv(c.sun,u),e.uniformMatrix4fv(c.lightSpace,!1,w.matrix),e.uniform3fv(H,w.bias),e.bindFramebuffer(e.FRAMEBUFFER,S),e.viewport(0,0,D,g),e.enable(e.DEPTH_TEST),e.clear(e.DEPTH_BUFFER_BIT),e.useProgram(A.p),e.uniform3fv(A.sun,u),e.uniformMatrix4fv(A.lightSpace,!1,w.matrix),e.bindVertexArray(h),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,l),e.bindFramebuffer(e.FRAMEBUFFER,null)}function K(z,T,E,u,w,N,_,G){function k({p:q,phase:Z,cloudTime:C,shift:J,axes:oe,lens:Y}){e.useProgram(q),e.uniform1f(Z,I),e.uniform1f(C,_*(G?.wind??1)),e.uniformMatrix3fv(oe,!1,T),e.uniform2f(Y,E,u),e.uniform2f(J,w,N)}if(!o)W(_,G),e.viewport(0,0,n.width,n.height);if(e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.DEPTH_TEST),k(c),e.uniform3fv(p,z),e.bindVertexArray(h),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,l),e.depthFunc(e.LEQUAL),e.bindVertexArray(null),k(s),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),R)k(c),e.bindVertexArray(R),e.enable(e.BLEND),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,a.water),e.disable(e.BLEND)}if(!o)return K;if(n.width!==n.height*2)throw Error("360 requires 2:1");let L=Math.ceil(n.width/Math.PI),V=r(we,`#version 300 es
precision highp float;
uniform samplerCube globe;
in vec2 screen;
out vec4 color;
void main() {
  vec2 a=screen*vec2(3.14159265,1.57079633);
  color=texture(globe,vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y)));
}`),Q=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_CUBE_MAP,Q),e.texStorage2D(e.TEXTURE_CUBE_MAP,1,e.RGBA8,L,L),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAG_FILTER,e.LINEAR),e.useProgram(V.p),e.uniform1i(e.getUniformLocation(V.p,"globe"),2);let ae=e.createRenderbuffer();e.bindRenderbuffer(e.RENDERBUFFER,ae),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,L,L);let O=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,O),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,ae);let ne=[[-3,-2,1],[3,-2,-1],[1,3,2],[1,-3,-2],[1,-2,3],[-1,-2,-3]];return(z,T,E,u,w,N,_,G)=>{W(_,G),e.viewport(0,0,L,L),e.bindFramebuffer(e.FRAMEBUFFER,O);for(let k=0;k<6;k++){e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+k,Q,0);let q=ne[k].flatMap((Z)=>[0,1,2].map((C)=>Math.sign(Z)*T[(Math.abs(Z)-1)*3+C]));K(z,q,1,1,0,0,_,G)}e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,n.width,n.height),e.disable(e.DEPTH_TEST),e.bindVertexArray(null),e.useProgram(V.p),e.drawArrays(e.TRIANGLES,0,3)}}function Ae(e,a,i,f,o){let n=Math.PI/180,r=Math.sin(e*n),s=Math.cos(e*n),c=Math.sin(a*n),p=Math.cos(a*n),v=[-r*p,-c,s*p],l=Math.tan(i*n/2)/Math.min(f,o);return{forward:v,axes:[-s,0,-r,-r*c,p,s*c,...v],lx:f*l,ly:o*l}}var b=document.querySelector("canvas"),re=document.querySelector("#status"),y=(e)=>document.getElementById(e),j=Math.PI/180,F=(e,a,i)=>Math.min(i,Math.max(a,e)),ce=(e)=>Math.floor(e/60)+":"+String(Math.floor(e%60)).padStart(2,"0");async function ke(){let e=new URLSearchParams(location.search),a=e.get("render")==="1",i=a&&e.get("projection")==="360",f=new URL("./scene.json",location.href);for(let t of["path","still"])if(e.has(t))f.searchParams.set(t,e.get(t));let o=await fetch(f);if(!o.ok)throw Error("scene");let n=await o.json(),r=n.path,s=r?.frames.at(-1)?.t??0;if(a&&!r)throw Error("path");if(a)document.body.classList.add("movie");function c(){let t=Math.min(a?1:devicePixelRatio,(a?8192:4096)/Math.max(1,b.clientWidth,b.clientHeight));b.width=Math.max(1,Math.round(b.clientWidth*t)),b.height=Math.max(1,Math.round(b.clientHeight*t))}c();let p=b.getContext("webgl2",{alpha:!1,antialias:!i,preserveDrawingBuffer:a,powerPreference:"high-performance"});if(!p)throw Error("WebGL 2");let[v,l]=await Promise.all([ue("./surface.gz",n.quads*20),ue("./palette.gz",n.materials*1024)]),d=Re(p,n,new Uint16Array(v),new Uint8Array(l),i);y("heading").textContent=document.title=n.title,y("publisher").textContent=[n.publisher,n.contact].filter(Boolean).join(" · "),y("source").textContent=n.local?"3D   /   TEXTURAS LOCALES":r?"3D   /   RECORRIDO":"3D   /   ESCENA";let h=0,R=0,A=0,m=54,M=0,P=0,D=0,g=y("view"),S=y("zoom"),te=(t)=>[t.clientX,t.clientY],H=new Map,I=y("seek"),W=y("play"),K=y("speed"),L=y("settings"),V=y("tune"),Q=y("feedback"),ae=y("loop"),O=y("credits"),ne=0,z=0;function T(){document.body.classList.remove("quiet"),clearTimeout(ne),ne=window.setTimeout(()=>{if(document.body.classList.add("hinted"),(w||!r)&&L.hidden&&!O.open&&!document.querySelector("button:focus-visible,select:focus-visible,input:focus-visible,nav:hover"))document.body.classList.add("quiet")},2600)}function E(t){L.hidden=!t,V.setAttribute("aria-expanded",String(t)),T()}let u=F(Number(e.get("t"))||0,0,s),w=!!r&&!a&&(e.get("playing")==="1"||!e.has("playing")&&!matchMedia("(prefers-reduced-motion: reduce)").matches),N=0,_=-1/0,G=1,k=1;if(r){document.body.classList.add("flight"),y("transport").hidden=!1;for(let t of["seek","controls","rate","repeat"])y(t).hidden=!1;I.max=String(s),y("total").textContent=ce(s),b.setAttribute("aria-label","Recorrido 3D. Arrastra para mirar, usa la rueda para ampliar y pulsa Espacio para pausar.")}else{for(let t of n.views)g.add(new Option(t.name,String(g.length)));g.parentElement.hidden=n.views.length<2}function q(){let{width:t,height:U}=b,x=r&&se(r,u),B=(x?.yaw??0)+R,ee=i?0:F((x?.pitch??0)+A,-90,90);if(x)m=F(x.fov*k,6,100);let{forward:Me,axes:_e,lx:Pe,ly:Fe}=Ae(B,ee,m,t,U),de=n.views[h],Le=x?[x.x,x.y,x.z]:de.target.map((Ue,ge)=>Ue-Me[ge]*de.distance);if(d(Le,_e,Pe,Fe,M,P,r?u/s:0.23,r?.sky),a)return;if(S.value=String(m),S.style.setProperty("--played",(Number(S.max)-m)*100/(Number(S.max)-6)+"%"),y("magnification").textContent=(Math.tan(27*j)/Math.tan(m*j/2)).toFixed(1)+"×",!r){if(parent!==window)parent.postMessage({type:"world-view",index:h,yaw:R,pitch:A,fov:m,panX:M,panY:P},location.origin);return}I.value=String(u),I.style.setProperty("--played",100*u/s+"%"),y("elapsed").textContent=ce(u),I.setAttribute("aria-valuetext",ce(u)+" de "+ce(s));let le=w?"Pausar":u>=s?"Repetir":"Reproducir";if(W.setAttribute("aria-label",le),W.title=le+" (Espacio)",W.classList.toggle("playing",w),parent!==window&&(!w||performance.now()-_>200))parent.postMessage({type:"world-playback",t:u,playing:w},location.origin),_=performance.now()}if(a){Object.assign(window,{livecamMovie:{duration:s,projection:i?"360":"flat",draw:(t)=>{u=F(t,0,s),q()}}}),q(),re.hidden=!0;return}function Z(t){if(D=0,w){if(N)u=Math.min(s,u+Math.max(0,t-N)*0.001*G);if(N=t,u>=s)if(ae.checked)u=0;else w=!1,T()}if(q(),w)C()}function C(){if(!D)D=requestAnimationFrame(Z)}function J(){if(!r)return;if(!w&&u>=s)u=0;w=!w,T(),_=-1/0,N=0,C()}function oe(t){u=F(t,0,s),N=0,_=-1/0,C()}function Y(t){if(r)R=A=M=P=0,k=1,m=se(r,u).fov;else h=t,g.selectedIndex=t,{yaw:R,pitch:A,fov:m,panX:M,panY:P}=n.views[h];C()}function X(t=0,U=0,x=0){if(R=(R+t)%360,r){let B=se(r,u);if(A=F(A+U,-90-B.pitch,90-B.pitch),x)m=F(m+x,6,100),k=m/B.fov}else A=F(A+U,n.views[h].minPitch,83),m=F(m+x,6,82);C()}function me(t,U,x){let B=Math.tan(m*j/2);if(X(0,0,m*(x-1)),L.hidden)Q.hidden=!1,Q.textContent=(Math.tan(27*j)/Math.tan(m*j/2)).toFixed(1)+"×",clearTimeout(z),z=window.setTimeout(()=>Q.hidden=!0,750);let ee=(B-Math.tan(m*j/2))/Math.min(b.clientWidth,b.clientHeight);M=F(M+(2*t-b.clientWidth)*ee,-2,2),P=F(P+(b.clientHeight-2*U)*ee,-2,2)}let fe=!1;if(V.onclick=()=>E(L.hidden),y("about").onclick=()=>{if(E(!1),fe=w,w)J();O.showModal()},y("dismiss").onclick=()=>O.close(),O.onclose=()=>{if(fe)J();T()},document.addEventListener("pointermove",(t)=>{if(t.pointerType==="mouse")T()}),document.addEventListener("pointerdown",(t)=>{if(!L.hidden&&!L.contains(t.target)&&!V.contains(t.target))E(!1);T()}),document.addEventListener("focusin",T),document.addEventListener("keydown",T,!0),T(),W.onclick=J,I.oninput=()=>oe(I.valueAsNumber),K.onchange=()=>{G=Number(K.value),N=0},b.ondblclick=()=>Y(h),r)S.max="100";document.addEventListener("visibilitychange",()=>{N=0}),g.onchange=()=>Y(g.selectedIndex),S.oninput=()=>X(0,0,S.valueAsNumber-m),y("plus").onclick=()=>X(0,0,-m*0.22),y("minus").onclick=()=>X(0,0,m*0.28),y("home").onclick=()=>Y(h),y("full").hidden=!document.fullscreenEnabled,y("full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>y("full").hidden=!0),b.onpointerdown=(t)=>{if(t.button!==0)return;document.body.classList.add("hinted"),b.focus({preventScroll:!0}),b.setPointerCapture(t.pointerId),H.set(t.pointerId,te(t))},b.onlostpointercapture=(t)=>{H.delete(t.pointerId)},b.onpointermove=(t)=>{let U=H.get(t.pointerId);if(!U)return;if(H.set(t.pointerId,te(t)),H.size===2){let x=[...H].find(([ee])=>ee!==t.pointerId)[1],B=Math.hypot(x[0]-t.clientX,x[1]-t.clientY);if(B>3)me((t.clientX+x[0])/2,(t.clientY+x[1])/2,Math.hypot(x[0]-U[0],x[1]-U[1])/B)}else if(t.shiftKey){let x=2*Math.tan(m*j/2)/Math.min(b.clientWidth,b.clientHeight);M=F(M+(U[0]-t.clientX)*x,-2,2),P=F(P+(t.clientY-U[1])*x,-2,2),C()}else{let x=F(m*0.005,0.065,0.34);X((U[0]-t.clientX)*x,(t.clientY-U[1])*x)}},b.addEventListener("wheel",(t)=>{t.preventDefault(),me(t.clientX,t.clientY,Math.exp(F(t.deltaY*(t.deltaMode?0.05:0.0018),-0.32,0.32)))},{passive:!1}),window.onkeydown=(t)=>{if(O.open)return;if(t.key==="Escape"&&!L.hidden){E(!1),V.focus();return}if(t.key.toLowerCase()==="h"&&!t.altKey&&!t.ctrlKey&&!t.metaKey){E(!1),b.focus(),document.body.classList.add("quiet");return}if(t.target===g||t.target===S||t.target===I||t.target===K||t.altKey||t.ctrlKey||t.metaKey)return;if(r&&t.code==="Space"&&!(t.target instanceof HTMLButtonElement)){if(t.preventDefault(),!t.repeat)J();return}if(r&&t.shiftKey&&(t.key==="ArrowLeft"||t.key==="ArrowRight")){t.preventDefault(),oe(u+(t.key==="ArrowLeft"?-2:2));return}switch(t.key){case"Home":Y(h);break;case"ArrowLeft":X(-5);break;case"ArrowRight":X(5);break;case"ArrowUp":X(0,5);break;case"ArrowDown":X(0,-5);break;case"+":case"=":X(0,0,-m*0.15);break;case"-":X(0,0,m*0.18);break;default:return}t.preventDefault()},b.addEventListener("webglcontextlost",()=>{re.textContent="Se perdió la conexión con la GPU. Recarga la página.",re.hidden=!1}),new ResizeObserver(()=>{c(),C()}).observe(b);let ie=!r&&he(n,e);if(Y(ie?ie.index:n.initial),ie)({yaw:R,pitch:A,fov:m,panX:M,panY:P}=ie.camera);C(),re.hidden=!0,b.focus({preventScroll:!0})}ke().catch((e)=>{console.error(e),re.textContent=e.message==="scene"?"El recorrido no está disponible. Vuelve a generarlo en Studio.":e.message==="WebGL 2"?"Activa WebGL 2 en tu navegador para explorar la escena.":"No se pudo cargar el modelo 3D."});
