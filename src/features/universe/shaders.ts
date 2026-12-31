// Shader output and palette inputs are in display space. Noise fields have no color transform.
export const vertex = `
varying vec2 vUv;
varying vec3 n,eye;
void main(){
 vUv=uv;
 vec4 pos=modelMatrix*vec4(position,1.);
 n=normalize(mat3(modelMatrix)*normal);
 eye=cameraPosition-pos.xyz;
 gl_Position=projectionMatrix*viewMatrix*pos;
}`;
export const surface = `
uniform sampler2D fields;
uniform vec3 base,lightColor,sun;
uniform float kind,activity,phase,hero,detail;
varying vec2 vUv;
varying vec3 n,eye;
void main(){
 vec3 N=normalize(n);
 vec3 V=hero>0.5?vec3(0.,0.,1.):normalize(eye);
 vec3 S=normalize(sun);
 vec2 q=vUv+vec2(phase,0.);
 vec3 f=texture2D(fields,q).rgb;
 vec3 g=texture2D(fields,q*vec2(3.,1.)+vec2(.2,.0)).rgb;
 vec3 h=vec3(.5);
 if(detail>.5)h=texture2D(fields,q*vec2(9.,4.)).rgb;
 float t=f.r*.8+g.g*.16+h.b*.04;
 float dust=f.g*.74+g.r*.18+h.r*.08;
 float wave=sin(110.*q.y+f.b*7.+g.b*2.);
 float rock=0.24+t*.9+0.32*(g.g-.5)+0.26*(h.r-.5);
 vec3 c=base*rock;
 float lava=0.;
 if(kind==0.){
  c=mix(base*.33,lightColor,clamp(rock*.8-.03,0.,1.))*(.6+g.b*.68);
 }else if(kind==1.){
  c=mix(base*vec3(.25,.51,.84),base*1.2,smoothstep(.34,.62,t));
  c=mix(c,lightColor,smoothstep(.52,.7,dust)*.94);
 }else if(kind==2.){
  c=mix(base*.42,lightColor,clamp(.1+.65*t+wave*.06+.15*f.b,0.,1.));
 }else if(kind==3.){
  float s=f.b*.56+g.b*.09+t*.16+.12*sin(43.*q.y+f.g*4.+g.b*.6)+.035*wave+.09*h.b;
  c=mix(base*.27,base*1.13,smoothstep(.13,.64,s));
  c=mix(c,lightColor,smoothstep(.47,.79,s));
 }else if(kind==4.){
  c=mix(vec3(.21,.38,.58),vec3(.93,.98,1.),smoothstep(.2,.72,rock*.59+dust*.4));
 }else if(kind==5.){
  lava=1.-smoothstep(.0,.046,abs(t-.47));
  c=mix(base*.21,base*.6,dust)+lava*lightColor;
 }else if(kind==6.){
  c=mix(base,vec3(.58),.42)*rock*(.6+g.b*.64);
 }else{
  c=mix(base*.35,lightColor,floor(t*6.)/6.)*(.46+dust);
 }
 if(hero>1.5){
  // Wind-sheared ocean, bright shorelines and a separate layer of clouds
  float storm=f.g*.51+f.b*.27+g.g*.14+h.g*.08;
  float land=t+.05*(g.r-.5);
  c=mix(base*vec3(.18,.36,.62),base*.96,smoothstep(.21,.67,land));
  c=mix(c,lightColor*.84,smoothstep(.57,.73,land)*.75);
  c=mix(c,vec3(.85,.92,1.),smoothstep(.498,.694,storm)*.92);
  c+=vec3(.07,.13,.19)*smoothstep(.59,.71,storm);
  c*=.79+.3*h.g+.12*g.g;
 }
 float d=dot(N,S);
 float day=smoothstep(-.33,.89,d);
 float edge=pow(1.-max(0.,dot(V,N)),2.65);
 float rim=pow(1.-max(0.,dot(V,N)),6.);
 vec3 tint=mix(base,vec3(.67,.83,1.),.45);
 vec3 result=c*(.052+.12*activity+day*1.01)+vec3(.004,.009,.03);
 result+=vec3(.96,.47,.18)*lava*.23;
 result+=tint*edge*(.18+day*.98+activity*.15)+vec3(.7,.88,1.)*rim*day*.83;
 if(hero>1.5){
  result+=day*vec3(.29,.55,.98)*pow(1.-max(0.,dot(V,N)),1.35)*.48;
  result+=vec3(1.,.76,.53)*pow(max(d,0.),6.)*.32;
 }
 gl_FragColor=vec4(result,1.);
 gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(gl_FragColor));
}`;
export const bands = `
varying vec2 vUv;
uniform float hero;
uniform vec3 tint;
void main(){
 vec2 p=vUv-.5;
 float r=length(p)*2.;
 float f=(sin(r*383.)*.075+sin(r*1040.)*.13+sin(r*561.)*.12+sin(r*1650.)*.09)*(1.-smoothstep(.001,.008,fwidth(r)))+.07*sin(r*201.);
 float a=.18+f+.26*smoothstep(.645,.77,r)+.19*smoothstep(.75,.84,r);
 a*=smoothstep(.57,.68,r)*(1.-smoothstep(.91,.955,r));
 if(r>.859&&r<.879)a*=.12;
 if(r>.91&&r<.917)a*=.21;
 if(r>.967&&r<.971)a=.38;
 if(r>.985&&r<.987)a=.16;
 if(r<.605&&r>.598)a=.18;
 vec3 c=mix(tint,vec3(.82,.88,1.),.66);
 if(hero>.5)c=mix(vec3(.52,.72,1.),vec3(1.,.88,.77),smoothstep(-.08,.42,-p.x));
 gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(vec4(c,clamp(a,0.,.91))));
}`;
export const fire = `
uniform sampler2D fields;
uniform float time;
uniform bool cool;
varying vec2 vUv;
varying vec3 n,eye;
void main(){
 vec2 uv=vUv+vec2(time*.013,0.);
 vec3 f=texture2D(fields,uv).rgb;
 float g=texture2D(fields,uv*vec2(4.,2.)+f.rg*.045+time*.008).g;
 float v=dot(normalize(n),normalize(eye));
 vec3 c=mix(vec3(1.,.36,.04),vec3(1.,.98,.72),smoothstep(.18,.82,.32*f.r+.42*g+.42*v));
 gl_FragColor=vec4(c+vec3(.38,.25,.04)*pow(1.-max(0.,v),4.),1.);
 if(cool) gl_FragColor.rgb=gl_FragColor.bgr*vec3(.72,1.,1.18);
 gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(gl_FragColor));
}`;
export const halo = `
varying vec2 vUv;
uniform float strength,time;
uniform vec3 tint;
void main(){
 vec2 p=vUv-.5;
 float dist=length(p)*2.;
 float phi=atan(p.y,p.x);
 float ray=sin(phi*24.+time)*sin(phi*17.-time*.5)*sin(phi*56.+time*.1);
 float a=exp(-dist*8.)*.9+exp(-dist*3.)*.16+exp(-dist*(16.+ray*2.1))*2.6;
 a+=exp(-abs(p.y)*165.)*exp(-abs(p.x)*6.)*.32;
 gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(vec4(tint,strength*a*(1.-smoothstep(.62,1.,dist)))));
}`;
