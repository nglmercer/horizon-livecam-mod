function de(e,n){let i=n.get("index");if(!i||!/^\d+$/.test(i))return;let f=Number(i),s=e.views[f];if(!s)return;let o={yaw:s.yaw,pitch:s.pitch,fov:s.fov,panX:0,panY:0};for(let[r,c,h]of[["yaw",-360,360],["pitch",s.minPitch,83],["fov",6,82],["panX",-2,2],["panY",-2,2]]){let v=n.get(r);if(!v&&(r==="panX"||r==="panY"))continue;if(!v||!Number.isFinite(Number(v))||Number(v)<c||Number(v)>h)return;o[r]=Number(v)}return{index:f,camera:o}}function he(e,n){return e*n<=0?0:2*e*n/(e+n)}function re(e,n){let i=e.frames,f=0,s=i.length-1;if(n<=0)return{...i[0]};if(n>=i[s].t)return{...i[s]};while(s-f>1){let x=s+f>>1;if(i[x].t>n)s=x;else f=x}let o=i[f],r=i[s],c=i[f-1],h=i[s+1],v=r.t-o.t,b=(n-o.t)/v,m=(x)=>{let w=r[x]-o[x];if(!e.smooth)return o[x]+b*w;let A=c?he((o[x]-c[x])/(o.t-c.t),w/v):0,T=h?he(w/v,(h[x]-r[x])/(h.t-r.t)):0;return o[x]+w*b*b*(3-2*b)+v*b*(1-b)*((1-b)*A-b*T)};return{t:n,x:m("x"),y:m("y"),z:m("z"),yaw:m("yaw"),pitch:m("pitch"),fov:m("fov")}}function Ue(e){let n=new Uint8Array(e*e*2),i=new Float32Array(e*e),f=76119;for(let s=0;s<2;s++){i.fill(0);let o=0;for(let r=4,c=1;r<=128;r*=2,c*=0.55){let h=new Float32Array(r*r);for(let m=0;m<h.length;m++)f=Math.imul(f,1664525)+1013904223>>>0,h[m]=f/4294967296;let v=r/e,b=(m)=>m*m*(3-2*m);for(let m=0;m<e;++m){let x=Math.floor(m*v),w=x*r,A=(x+1)%r*r,T=b(m*v-x);for(let a=0;a<e;++a){let E=Math.floor(a*v),R=(E+1)%r,S=b(a*v-E),U=h[w+E]*(1-S)+h[w+R]*S,I=h[A+E]*(1-S)+h[A+R]*S;i[m*e+a]+=(U*(1-T)+I*T)*c}}o+=c}for(let r=0;r<i.length;r++)n[r*2+s]=Math.round(i[r]*255/o)}return n}function pe(e,n,i){e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texImage2D(e.TEXTURE_2D,0,e.RG8,256,256,0,e.RG,e.UNSIGNED_BYTE,Ue(256)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.generateMipmap(e.TEXTURE_2D);for(let s of[n,i])e.useProgram(s),e.uniform1i(e.getUniformLocation(s,"weather"),1);e.activeTexture(e.TEXTURE0)}var ve=`
uniform float phase;
uniform float cloudTime;
uniform sampler2D weather;

// The atmosphere, reflected sky and sunlit faces share one lighting state.
vec3 sunDirection() {
  vec2 bearing=normalize(vec2(1.,mix(-2.,.723,smoothstep(.205,1.,phase))));
  return normalize(vec3(bearing.x,.69-.614*phase,bearing.y));
}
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
`,be=`#version 300 es
precision highp float;
in vec2 screen;
uniform mat3 axes;
uniform vec2 lens;
uniform vec2 shift;
out vec4 color;
${ve}

void main() {
  vec3 d=normalize(axes*vec3(screen*lens+shift,1.));
  vec3 sun=sunDirection();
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
}`,xe=`#version 300 es
precision highp float;
uniform highp sampler2DArray atlas;
uniform vec3 eye;
uniform vec2 extent;
in vec3 tex;
in vec3 world;
in float light;
flat in int material;
flat in vec3 faceNormal;
out vec4 color;
${ve}
void main(){
  vec4 px=texture(atlas,tex);
  if (material!=2 && px.a<.44) discard;
  vec3 delta=world-eye;
  float dist=length(delta);
  vec3 ray=delta/max(.01,dist);
  vec3 sun=sunDirection();
  float warm=goldenHour();
  float mu=dot(ray,sun);

  // Project the same weather system onto the terrain, independent of the
  // viewer's orientation. A low mip level softens the moving penumbra.
  vec2 coord=((world.xz-extent*.5)*.106+wind()+sun.xz*(height/max(.3,sun.y)))/grid;
  float shadow=smoothstep(.436,.60,textureLod(weather,coord,2.6).r);
  float facing=max(0.,dot(faceNormal,sun));
  vec3 ambient=mix(vec3(.18,.21,.34),vec3(.24,.19,.332),warm);
  vec3 fill=mix(vec3(1.018,1.025,1.036),vec3(1.04,.837,.79),warm);
  vec3 lighting=mix(ambient,fill,light);
  lighting+=vec3(1.,.77,.411)*(.21+.39*warm)*facing*light;
  lighting*=1.-vec3(.188,.166,.102)*shadow;
  lighting*=mix(.90,1.035,smoothstep(.36,.95,light));
  vec3 rgb=px.rgb*lighting;
  float grazing=1.-abs(dot(faceNormal,ray));
  rgb+=sunColor(warm)*grazing*grazing*.14*facing*light;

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
    rgb+=sunColor(warm)*smoothstep(.9925,.9999,alignment)*1.45;
  }
  vec2 edge=abs(world.xz/extent*2.-1.);
  float fade=smoothstep(.72,.997,max(edge.x,edge.y));
  float fog=smoothstep(19.,max(55.,min(extent.x,extent.y)*.69),dist);
  vec3 mist=horizon(warm,mu);
  rgb=mix(rgb,mist,fog*(.63+.14*smoothstep(.54,1.,mu)));
  rgb+=sunColor(warm)*(.052+.21*fog)/(1.+24.*max(0.,1.-mu));
  color=vec4(mix(rgb,clearSky(ray.y,mu,warm),fade),material==2?mix(px.a,1.,fade):1.);
}`;async function ie(e,n){let i=await fetch(e,{mode:"same-origin",credentials:"omit"});if(!i.ok||!i.body)throw Error(e);let f=await i.arrayBuffer(),s=new DataView(f),r=f.byteLength>=18&&s.getUint16(0)===8075&&s.getUint8(2)===8&&s.getUint32(f.byteLength-4,!0)===n?await new Response(new Blob([f]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():f;if(r.byteLength!==n)throw Error(e);return r}var ye=`#version 300 es
out vec2 screen;
void main() {
  screen=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(screen,1.,1.);
}`,Ie=`#version 300 es
precision highp float;
layout(location=0) in uvec3 lo;
layout(location=1) in uvec3 hi;
layout(location=2) in uvec4 info;
uniform vec3 eye;
uniform mat3 axes;
uniform vec2 lens;
uniform vec2 shift;
out vec3 tex;
out vec3 world;
out float light;
flat out vec3 faceNormal;
flat out int material;
void main() {
  vec3 a=vec3(lo)/16., b=vec3(hi)/16.;
  uint face=info.x;
  int axis=int(face/2u);
  faceNormal=vec3(0.);
  if(axis<3) faceNormal[axis]=(face&1u)==0u?1.:-1.;
  material=int(info.z&255u);
  vec2 st=vec2(gl_VertexID&1,gl_VertexID>>1);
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
  float ao=float((occlusion >> (2u*uint(st.x+2.*st.y)))&3u);
  light=(float(info.w)/255.)*(1.-.09*ao);
  world=p;
  vec3 pos=(p-eye)*axes;
  // Perspective with near and far planes at 0.08 and 768 local blocks.
  gl_Position=vec4((pos.xy-pos.z*shift)/lens,1.00020835*pos.z-.16001667,pos.z);
  if(material==0 && axis<3 && (eye[axis]-p[axis])*((face&1u)==0u?1.:-1.) < 0.)
    gl_Position=vec4(3.,3.,3.,1.);
}`;function we(e,n,i,f,s){let o=e.canvas;function r(D,M){let u=e.createProgram();for(let[B,V]of[[e.VERTEX_SHADER,D],[e.FRAGMENT_SHADER,M]]){let g=e.createShader(B);if(e.shaderSource(g,V),e.compileShader(g),!e.getShaderParameter(g,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(g)??"shader");e.attachShader(u,g),e.deleteShader(g)}if(e.linkProgram(u),!e.getProgramParameter(u,e.LINK_STATUS))throw Error(e.getProgramInfoLog(u)??"link");return{p:u,cloudTime:e.getUniformLocation(u,"cloudTime"),phase:e.getUniformLocation(u,"phase"),shift:e.getUniformLocation(u,"shift"),axes:e.getUniformLocation(u,"axes"),lens:e.getUniformLocation(u,"lens")}}let c=r(ye,be),h=r(Ie,xe);pe(e,c.p,h.p);let v=e.getUniformLocation(h.p,"eye");if(e.useProgram(h.p),e.uniform2f(e.getUniformLocation(h.p,"extent"),n.size[0],n.size[2]),n.materials>e.getParameter(e.MAX_ARRAY_TEXTURE_LAYERS))throw Error("atlas");let b=e.TEXTURE_2D_ARRAY;e.bindTexture(b,e.createTexture()),e.texImage3D(b,0,e.RGBA8,16,16,n.materials,0,e.RGBA,e.UNSIGNED_BYTE,f),e.texParameteri(b,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(b,e.TEXTURE_MIN_FILTER,e.NEAREST_MIPMAP_LINEAR),e.generateMipmap(b);let m=n.quads-n.water;e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,i,e.STATIC_DRAW);function x(D){let M=e.createVertexArray();e.bindVertexArray(M);for(let u=0;u<3;u++)e.enableVertexAttribArray(u),e.vertexAttribIPointer(u,u===2?4:3,e.UNSIGNED_SHORT,20,D*20+u*6),e.vertexAttribDivisor(u,1);return M}let w=x(0),A=n.water?x(m):null;e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA);function T(D,M,u,B,V,g,F,k){function C({p:H,phase:W,cloudTime:j,shift:z,axes:Y,lens:y}){e.useProgram(H),e.uniform1f(W,k?k.start+(k.end-k.start)*F:F),e.uniform1f(j,F*(k?.wind??1)),e.uniformMatrix3fv(Y,!1,M),e.uniform2f(y,u,B),e.uniform2f(z,V,g)}if(!s)e.viewport(0,0,o.width,o.height);if(e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.DEPTH_TEST),C(h),e.uniform3fv(v,D),e.bindVertexArray(w),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,m),e.depthFunc(e.LEQUAL),e.bindVertexArray(null),C(c),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),A)C(h),e.bindVertexArray(A),e.enable(e.BLEND),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,n.water),e.disable(e.BLEND)}if(!s)return T;if(o.width!==o.height*2)throw Error("360 requires 2:1");let a=Math.ceil(o.width/Math.PI),E=r(ye,`#version 300 es
precision highp float;
uniform samplerCube globe;
in vec2 screen;
out vec4 color;
void main() {
  vec2 a=screen*vec2(3.14159265,1.57079633);
  color=texture(globe,vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y)));
}`),R=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_CUBE_MAP,R),e.texStorage2D(e.TEXTURE_CUBE_MAP,1,e.RGBA8,a,a),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAG_FILTER,e.LINEAR),e.useProgram(E.p),e.uniform1i(e.getUniformLocation(E.p,"globe"),2);let S=e.createRenderbuffer();e.bindRenderbuffer(e.RENDERBUFFER,S),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,a,a);let U=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,U),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,S);let I=[[-3,-2,1],[3,-2,-1],[1,3,2],[1,-3,-2],[1,-2,3],[-1,-2,-3]];return(D,M,u,B,V,g,F,k)=>{e.viewport(0,0,a,a),e.bindFramebuffer(e.FRAMEBUFFER,U);for(let C=0;C<6;C++){e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+C,R,0);let H=I[C].flatMap((W)=>[0,1,2].map((j)=>Math.sign(W)*M[(Math.abs(W)-1)*3+j]));T(D,H,1,1,0,0,F,k)}e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,o.width,o.height),e.disable(e.DEPTH_TEST),e.bindVertexArray(null),e.useProgram(E.p),e.drawArrays(e.TRIANGLES,0,3)}}function Ee(e,n,i,f,s){let o=Math.PI/180,r=Math.sin(e*o),c=Math.cos(e*o),h=Math.sin(n*o),v=Math.cos(n*o),b=[-r*v,-h,c*v],m=Math.tan(i*o/2)/Math.min(f,s);return{forward:b,axes:[-c,0,-r,-r*h,v,c*h,...b],lx:f*m,ly:s*m}}var d=document.querySelector("canvas"),J=document.querySelector("#status"),p=(e)=>document.getElementById(e),q=Math.PI/180,P=(e,n,i)=>Math.min(i,Math.max(n,e)),ne=(e)=>Math.floor(e/60)+":"+String(Math.floor(e%60)).padStart(2,"0");async function Se(){let e=new URLSearchParams(location.search),n=e.get("render")==="1",i=n&&e.get("projection")==="360",f=new URL("./scene.json",location.href);for(let t of["path","still"])if(e.has(t))f.searchParams.set(t,e.get(t));let s=await fetch(f);if(!s.ok)throw Error("scene");let o=await s.json(),r=o.path,c=r?.frames.at(-1)?.t??0;if(n&&!r)throw Error("path");if(n)document.body.classList.add("movie");function h(){let t=Math.min(n?1:devicePixelRatio,(n?8192:4096)/Math.max(1,d.clientWidth,d.clientHeight));d.width=Math.max(1,Math.round(d.clientWidth*t)),d.height=Math.max(1,Math.round(d.clientHeight*t))}h();let v=d.getContext("webgl2",{alpha:!1,antialias:!i,preserveDrawingBuffer:n,powerPreference:"high-performance"});if(!v)throw Error("WebGL 2");let[b,m]=await Promise.all([ie("./surface.gz",o.quads*20),ie("./palette.gz",o.materials*1024)]),x=we(v,o,new Uint16Array(b),new Uint8Array(m),i);p("heading").textContent=document.title=o.title,p("publisher").textContent=[o.publisher,o.contact].filter(Boolean).join(" · "),p("source").textContent=o.local?"3D   /   TEXTURAS LOCALES":r?"3D   /   RECORRIDO":"3D   /   ESCENA";let w=0,A=0,T=0,a=54,E=0,R=0,S=0,U=p("view"),I=p("zoom"),D=(t)=>[t.clientX,t.clientY],M=new Map,u=p("seek"),B=p("play"),V=p("speed"),g=p("settings"),F=p("tune"),k=p("feedback"),C=p("loop"),H=p("credits"),W=0,j=0;function z(){document.body.classList.remove("quiet"),clearTimeout(W),W=window.setTimeout(()=>{if(document.body.classList.add("hinted"),(_||!r)&&g.hidden&&!H.open&&!document.querySelector("button:focus-visible,select:focus-visible,input:focus-visible,nav:hover"))document.body.classList.add("quiet")},2600)}function Y(t){g.hidden=!t,F.setAttribute("aria-expanded",String(t)),z()}let y=P(Number(e.get("t"))||0,0,c),_=!!r&&!n&&(e.get("playing")==="1"||!e.has("playing")&&!matchMedia("(prefers-reduced-motion: reduce)").matches),O=0,Z=-1/0,se=1,oe=1;if(r){document.body.classList.add("flight"),p("transport").hidden=!1;for(let t of["seek","controls","rate","repeat"])p(t).hidden=!1;u.max=String(c),p("total").textContent=ne(c),d.setAttribute("aria-label","Recorrido 3D. Arrastra para mirar, usa la rueda para ampliar y pulsa Espacio para pausar.")}else{for(let t of o.views)U.add(new Option(t.name,String(U.length)));U.parentElement.hidden=o.views.length<2}function ae(){let{width:t,height:L}=d,l=r&&re(r,y),X=(l?.yaw??0)+A,K=i?0:P((l?.pitch??0)+T,-90,90);if(l)a=P(l.fov*oe,6,100);let{forward:ge,axes:Ae,lx:Re,ly:Me}=Ee(X,K,a,t,L),fe=o.views[w],Pe=l?[l.x,l.y,l.z]:fe.target.map((Le,_e)=>Le-ge[_e]*fe.distance);if(x(Pe,Ae,Re,Me,E,R,r?y/c:0.23,r?.sky),n)return;if(I.value=String(a),I.style.setProperty("--played",(Number(I.max)-a)*100/(Number(I.max)-6)+"%"),p("magnification").textContent=(Math.tan(27*q)/Math.tan(a*q/2)).toFixed(1)+"×",!r){if(parent!==window)parent.postMessage({type:"world-view",index:w,yaw:A,pitch:T,fov:a,panX:E,panY:R},location.origin);return}u.value=String(y),u.style.setProperty("--played",100*y/c+"%"),p("elapsed").textContent=ne(y),u.setAttribute("aria-valuetext",ne(y)+" de "+ne(c));let le=_?"Pausar":y>=c?"Repetir":"Reproducir";if(B.setAttribute("aria-label",le),B.title=le+" (Espacio)",B.classList.toggle("playing",_),parent!==window&&(!_||performance.now()-Z>200))parent.postMessage({type:"world-playback",t:y,playing:_},location.origin),Z=performance.now()}if(n){Object.assign(window,{livecamMovie:{duration:c,projection:i?"360":"flat",draw:(t)=>{y=P(t,0,c),ae()}}}),ae(),J.hidden=!0;return}function Te(t){if(S=0,_){if(O)y=Math.min(c,y+Math.max(0,t-O)*0.001*se);if(O=t,y>=c)if(C.checked)y=0;else _=!1,z()}if(ae(),_)G()}function G(){if(!S)S=requestAnimationFrame(Te)}function ee(){if(!r)return;if(!_&&y>=c)y=0;_=!_,z(),Z=-1/0,O=0,G()}function ce(t){y=P(t,0,c),O=0,Z=-1/0,G()}function Q(t){if(r)A=T=E=R=0,oe=1,a=re(r,y).fov;else w=t,U.selectedIndex=t,{yaw:A,pitch:T,fov:a,panX:E,panY:R}=o.views[w];G()}function N(t=0,L=0,l=0){if(A=(A+t)%360,r){let X=re(r,y);if(T=P(T+L,-90-X.pitch,90-X.pitch),l)a=P(a+l,6,100),oe=a/X.fov}else T=P(T+L,o.views[w].minPitch,83),a=P(a+l,6,82);G()}function ue(t,L,l){let X=Math.tan(a*q/2);if(N(0,0,a*(l-1)),g.hidden)k.hidden=!1,k.textContent=(Math.tan(27*q)/Math.tan(a*q/2)).toFixed(1)+"×",clearTimeout(j),j=window.setTimeout(()=>k.hidden=!0,750);let K=(X-Math.tan(a*q/2))/Math.min(d.clientWidth,d.clientHeight);E=P(E+(2*t-d.clientWidth)*K,-2,2),R=P(R+(d.clientHeight-2*L)*K,-2,2)}let me=!1;if(F.onclick=()=>Y(g.hidden),p("about").onclick=()=>{if(Y(!1),me=_,_)ee();H.showModal()},p("dismiss").onclick=()=>H.close(),H.onclose=()=>{if(me)ee();z()},document.addEventListener("pointermove",(t)=>{if(t.pointerType==="mouse")z()}),document.addEventListener("pointerdown",(t)=>{if(!g.hidden&&!g.contains(t.target)&&!F.contains(t.target))Y(!1);z()}),document.addEventListener("focusin",z),document.addEventListener("keydown",z,!0),z(),B.onclick=ee,u.oninput=()=>ce(u.valueAsNumber),V.onchange=()=>{se=Number(V.value),O=0},d.ondblclick=()=>Q(w),r)I.max="100";document.addEventListener("visibilitychange",()=>{O=0}),U.onchange=()=>Q(U.selectedIndex),I.oninput=()=>N(0,0,I.valueAsNumber-a),p("plus").onclick=()=>N(0,0,-a*0.22),p("minus").onclick=()=>N(0,0,a*0.28),p("home").onclick=()=>Q(w),p("full").hidden=!document.fullscreenEnabled,p("full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>p("full").hidden=!0),d.onpointerdown=(t)=>{if(t.button!==0)return;document.body.classList.add("hinted"),d.focus({preventScroll:!0}),d.setPointerCapture(t.pointerId),M.set(t.pointerId,D(t))},d.onlostpointercapture=(t)=>{M.delete(t.pointerId)},d.onpointermove=(t)=>{let L=M.get(t.pointerId);if(!L)return;if(M.set(t.pointerId,D(t)),M.size===2){let l=[...M].find(([K])=>K!==t.pointerId)[1],X=Math.hypot(l[0]-t.clientX,l[1]-t.clientY);if(X>3)ue((t.clientX+l[0])/2,(t.clientY+l[1])/2,Math.hypot(l[0]-L[0],l[1]-L[1])/X)}else if(t.shiftKey){let l=2*Math.tan(a*q/2)/Math.min(d.clientWidth,d.clientHeight);E=P(E+(L[0]-t.clientX)*l,-2,2),R=P(R+(t.clientY-L[1])*l,-2,2),G()}else{let l=P(a*0.005,0.065,0.34);N((L[0]-t.clientX)*l,(t.clientY-L[1])*l)}},d.addEventListener("wheel",(t)=>{t.preventDefault(),ue(t.clientX,t.clientY,Math.exp(P(t.deltaY*(t.deltaMode?0.05:0.0018),-0.32,0.32)))},{passive:!1}),window.onkeydown=(t)=>{if(H.open)return;if(t.key==="Escape"&&!g.hidden){Y(!1),F.focus();return}if(t.key.toLowerCase()==="h"&&!t.altKey&&!t.ctrlKey&&!t.metaKey){Y(!1),d.focus(),document.body.classList.add("quiet");return}if(t.target===U||t.target===I||t.target===u||t.target===V||t.altKey||t.ctrlKey||t.metaKey)return;if(r&&t.code==="Space"&&!(t.target instanceof HTMLButtonElement)){if(t.preventDefault(),!t.repeat)ee();return}if(r&&t.shiftKey&&(t.key==="ArrowLeft"||t.key==="ArrowRight")){t.preventDefault(),ce(y+(t.key==="ArrowLeft"?-2:2));return}switch(t.key){case"Home":Q(w);break;case"ArrowLeft":N(-5);break;case"ArrowRight":N(5);break;case"ArrowUp":N(0,5);break;case"ArrowDown":N(0,-5);break;case"+":case"=":N(0,0,-a*0.15);break;case"-":N(0,0,a*0.18);break;default:return}t.preventDefault()},d.addEventListener("webglcontextlost",()=>{J.textContent="Se perdió la conexión con la GPU. Recarga la página.",J.hidden=!1}),new ResizeObserver(()=>{h(),G()}).observe(d);let te=!r&&de(o,e);if(Q(te?te.index:o.initial),te)({yaw:A,pitch:T,fov:a,panX:E,panY:R}=te.camera);G(),J.hidden=!0,d.focus({preventScroll:!0})}Se().catch((e)=>{console.error(e),J.textContent=e.message==="scene"?"El recorrido no está disponible. Vuelve a generarlo en Studio.":e.message==="WebGL 2"?"Activa WebGL 2 en tu navegador para explorar la escena.":"No se pudo cargar el modelo 3D."});
