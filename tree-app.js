(() => {
"use strict";
const TAU = Math.PI * 2;
const MONO = 'Menlo, Consolas, "DejaVu Sans Mono", "Courier New", monospace';
const MESSAGE = "FELIZ NATAL " + new Date().getFullYear();

// ---------- random ----------
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ease=x=>{x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const easeOutBack=x=>{x=clamp(x,0,1);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};

// ---------- timeline (seconds) ----------
const T_GROW=[0.3,6.0], T_SNOW=[5.4,7.6], T_GARLAND=[6.6,9.4], T_BAUBLE=[8.4,10.4],
      T_LIGHTS=[9.4,11.0], T_GIFTS=[10.4,12.2], T_STAR=12.4, T_MSG=13.8;

// ---------- tree geometry ----------
const Y0=0.11, TOP=1.0, BASE_R=0.43, TIERS=8;
function env(y){ // outer radius of foliage at height y
  const hn=(y-Y0)/(TOP-Y0);
  if(hn<0||hn>1) return 0;
  const cone=BASE_R*Math.pow(1-hn,0.95);
  const ph=(hn*TIERS)%1;           // 0 at tier bottom -> 1 at tier top
  return cone*(0.80+0.26*(1-ph)*(1-ph)) + 0.012;
}

// particle storage
const MAX=32000;
const LIGHTS_N=210;
const P={x:new Float32Array(MAX),y:new Float32Array(MAX),z:new Float32Array(MAX),
  nx:new Float32Array(MAX),ny:new Float32Array(MAX),nz:new Float32Array(MAX),
  r:new Float32Array(MAX),g:new Float32Array(MAX),b:new Float32Array(MAX),
  kind:new Uint8Array(MAX),a:new Float32Array(MAX),c:new Float32Array(MAX),
  ch:new Uint8Array(MAX),grp:new Int16Array(MAX)};
let N=0;
const K={NEEDLE:0,TRUNK:1,SNOW:2,GARLAND:3,BAUBLE:4,LIGHT:5,GIFT:6,RIBBON:7};
function add(kind,x,y,z,nx,ny,nz,col,a,c,ch,grp){
  if(N>=MAX) return;
  const i=N++;const l=Math.hypot(nx,ny,nz)||1;
  P.x[i]=x;P.y[i]=y;P.z[i]=z;P.nx[i]=nx/l;P.ny[i]=ny/l;P.nz[i]=nz/l;
  P.r[i]=col[0];P.g[i]=col[1];P.b[i]=col[2];P.kind[i]=kind;P.a[i]=a||0;P.c[i]=c||0;
  P.ch[i]=ch||0;P.grp[i]=grp==null?-1:grp;
}

const GREENS=[[0.10,0.58,0.20],[0.14,0.70,0.24],[0.07,0.46,0.16],[0.24,0.74,0.28],[0.12,0.62,0.30]];
const BAUBLE_COLS=[[0.95,0.14,0.14],[1.0,0.74,0.18],[0.85,0.88,0.98],[0.95,0.14,0.14],[0.75,0.10,0.35]];
const LIGHT_COLS=[[1.0,0.86,0.45],[1.0,0.86,0.45],[1.0,0.35,0.28],[0.45,0.72,1.0],[0.55,1.0,0.55],[1.0,0.55,0.9]];
const baubles=[], gifts=[];

function build(){
  const R=mulberry32(7); N=0; baubles.length=0; gifts.length=0;
  // needles
  for(let i=0;i<8600;i++){
    const hn=1-Math.sqrt(R()); const y=Y0+hn*(TOP-Y0);
    const e=env(y); const rr=e*(0.50+0.50*Math.pow(R(),0.35));
    const a=R()*TAU; const x=Math.cos(a)*rr, z=Math.sin(a)*rr;
    const rf=rr/(e||1);
    add(K.NEEDLE,x,y,z,Math.cos(a),0.45,Math.sin(a),GREENS[(R()*GREENS.length)|0],rf,R(),(R()*255)|0);
  }
  // trunk
  for(let i=0;i<500;i++){
    const y=R()*(Y0+0.04); const a=R()*TAU; const rr=0.055;
    add(K.TRUNK,Math.cos(a)*rr,y,Math.sin(a)*rr,Math.cos(a),0,Math.sin(a),[0.48,0.29,0.13],1,R(),(R()*255)|0);
  }
  // snow on branch tips (on tier tops/outer edges)
  for(let i=0;i<1300;i++){
    const hn=1-Math.sqrt(R()); const ph=(hn*TIERS)%1; if(ph>0.42 && R()<0.85) continue;
    const y=Y0+hn*(TOP-Y0); const e=env(y); const rr=e*(0.93+0.10*R()); const a=R()*TAU;
    add(K.SNOW,Math.cos(a)*rr,y+0.006,Math.sin(a)*rr,Math.cos(a),0.9,Math.sin(a),[0.93,0.96,1.0],hn,R(),(R()*255)|0);
  }
  // tinsel garland: gold spiral drooping in swags
  const turns=3.6, segs=3600;
  for(let i=0;i<segs;i++){
    const s=i/segs; const hn=0.04+s*0.86; const y0=Y0+hn*(TOP-Y0);
    const ang=s*turns*TAU; const swag=0.03*(1-hn*0.6)*Math.abs(Math.sin(ang*2.5));
    const y=y0-swag; const rr=env(y)*1.04+0.008;
    const j=(R()-0.5)*0.018;
    add(K.GARLAND,Math.cos(ang)*rr,y+j,Math.sin(ang)*rr,Math.cos(ang),0.25,Math.sin(ang),[1.0,0.78,0.26],s,R(),(R()*255)|0);
  }
  // baubles
  for(let k=0;k<30;k++){
    const hn=0.05+0.82*Math.pow(R(),1.15); const y=Y0+hn*(TOP-Y0)-0.02;
    const a=k*2.39996+R()*0.4; const e=env(y)*0.98;
    const cx=Math.cos(a)*e, cz=Math.sin(a)*e; const rad=0.024+0.018*R()*(1-hn*0.5);
    const col=BAUBLE_COLS[(R()*BAUBLE_COLS.length)|0];
    baubles.push({x:cx,y,z:cz,born:T_BAUBLE[0]+R()*(T_BAUBLE[1]-T_BAUBLE[0])});
    const n=Math.round(70*rad/0.03);
    for(let i=0;i<n;i++){
      const u=R()*2-1, t=R()*TAU, s=Math.sqrt(1-u*u);
      const nx=s*Math.cos(t), ny=u, nz=s*Math.sin(t);
      add(K.BAUBLE,cx+nx*rad,y+ny*rad,cz+nz*rad,nx,ny,nz,col,0,R(),(R()*255)|0,k);
    }
  }
  // fairy lights on branch tips
  for(let i=0;i<LIGHTS_N;i++){
    const hn=0.03+0.9*(1-Math.sqrt(R())); const y=Y0+hn*(TOP-Y0); const a=R()*TAU;
    const rr=env(y)*1.03+0.01;
    add(K.LIGHT,Math.cos(a)*rr,y,Math.sin(a)*rr,Math.cos(a),0.3,Math.sin(a),LIGHT_COLS[(R()*LIGHT_COLS.length)|0],
        T_LIGHTS[0]+R()*(T_LIGHTS[1]-T_LIGHTS[0]),R()*TAU,(R()*255)|0);
  }
  // presents: boxes with a crossed ribbon and a bow
  const G=[ // angle, dist, w, d, h, rot, body, ribbon
    [0.55,0.50,0.17,0.15,0.15,0.30,[0.82,0.12,0.12],[1.0,0.80,0.25]],
    [2.35,0.48,0.15,0.15,0.13,0.80,[0.20,0.35,0.90],[1.0,0.80,0.25]],
    [3.70,0.52,0.20,0.16,0.11,0.10,[0.95,0.72,0.20],[0.85,0.12,0.12]],
    [5.20,0.47,0.14,0.14,0.19,0.55,[0.85,0.14,0.14],[0.20,0.70,0.30]],
    [1.35,0.55,0.11,0.11,0.09,0.20,[0.15,0.55,0.25],[0.90,0.15,0.15]],
    [4.45,0.56,0.12,0.12,0.10,0.90,[0.92,0.92,0.96],[0.85,0.12,0.12]],
  ];
  G.forEach((g,gi)=>{
    const [ang,dist,w,d,h,rot,body,rib]=g;
    const cx=Math.cos(ang)*dist, cz=Math.sin(ang)*dist; const cr=Math.cos(rot), sr=Math.sin(rot);
    gifts.push({born:T_GIFTS[0]+gi*0.3,h});
    const step=0.0105;
    const put=(lx,ly,lz,nx,ny,nz,isRib)=>{
      const x=cx+lx*cr-lz*sr, z=cz+lx*sr+lz*cr; const nnx=nx*cr-nz*sr, nnz=nx*sr+nz*cr;
      add(isRib?K.RIBBON:K.GIFT,x,ly,z,nnx,ny,nnz,isRib?rib:body,ly,Math.random(),(R()*255)|0,gi);
    };
    const rw=0.13;
    for(let u=-w/2;u<=w/2;u+=step) for(let v=0;v<=h;v+=step){ // faces +-z
      const isR=Math.abs(u)<w*rw; put(u,v,d/2,0,0,1,isR); put(u,v,-d/2,0,0,-1,isR);
    }
    for(let u=-d/2;u<=d/2;u+=step) for(let v=0;v<=h;v+=step){ // faces +-x
      const isR=Math.abs(u)<d*rw; put(w/2,v,u,1,0,0,isR); put(-w/2,v,u,-1,0,0,isR);
    }
    for(let u=-w/2;u<=w/2;u+=step) for(let v=-d/2;v<=d/2;v+=step){ // top
      const isR=Math.abs(u)<w*rw||Math.abs(v)<d*rw; put(u,h,v,0,1,0,isR);
    }
    for(let i=0;i<40;i++){ // bow
      const t=R()*TAU, s=R(); const lx=Math.cos(t)*0.035*s*(1+Math.abs(Math.cos(t))), lz=Math.sin(t)*0.012;
      put(lx,h+0.01+Math.abs(Math.sin(t))*0.022*s,lz,Math.cos(t),1,Math.sin(t),true);
    }
  });
}
build();

// ---------- background snow ----------
let flakes=[], sky=[];
function makeSnow(cols,rows){
  const R=mulberry32(99); flakes=[];
  const n=Math.round(cols*rows/28);
  for(let i=0;i<n;i++) flakes.push({x:R()*cols,y:R()*rows,v:0.6+R()*2.2,dr:(R()-0.5)*0.6,ph:R()*TAU,
    fg:R()<0.07,c:".'.:+*.+"[(R()*8)|0]});
  sky=[];
  const ns=Math.round(cols*rows/60);
  for(let i=0;i<ns;i++) sky.push({x:R()*cols,y:R()*rows*0.52,v:0.5+R()*1.5,ph:R()*TAU,c:".+*'."[(R()*5)|0]});
}

// ---------- canvas / grid ----------
const cv=document.getElementById('c'); const ctx=cv.getContext('2d',{alpha:false});
let W=0,H=0,DPR=1,CH=10,CW=6,COLS=0,ROWS=0;
let zbuf,cbuf,colR,colG,colB,glowList;
let glowSprite;
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,2);
  W=window.innerWidth;H=window.innerHeight;
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  CH=clamp(Math.min(H/82,W/52),6,13); CW=CH*0.6;
  COLS=Math.ceil(W/CW);ROWS=Math.ceil(H/CH);
  const n=COLS*ROWS;
  zbuf=new Float32Array(n);cbuf=new Uint8Array(n);colR=new Float32Array(n);colG=new Float32Array(n);colB=new Float32Array(n);
  makeSnow(COLS,ROWS);
  // glow sprite
  const gs=64; glowSprite=document.createElement('canvas'); glowSprite.width=glowSprite.height=gs;
  const g=glowSprite.getContext('2d'); const gr=g.createRadialGradient(gs/2,gs/2,0,gs/2,gs/2,gs/2);
  gr.addColorStop(0,'rgba(255,255,255,0.55)');gr.addColorStop(0.35,'rgba(255,255,255,0.15)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,gs,gs);
}
window.addEventListener('resize',resize);
resize();

// colour string cache (5 bits per channel)
const colCache=new Array(32768);
function colStr(r,g,b){
  const ri=clamp((r*31+0.5)|0,0,31),gi=clamp((g*31+0.5)|0,0,31),bi=clamp((b*31+0.5)|0,0,31);
  const k=(ri<<10)|(gi<<5)|bi; let s=colCache[k];
  if(!s){s=colCache[k]='rgb('+((ri*255/31)|0)+','+((gi*255/31)|0)+','+((bi*255/31)|0)+')';}
  return s;
}

// character ramps
const RAMP_NEEDLE=".:-~=+*xvo%#&@";
const RAMP_GOLD="-~=*o#@";
const RAMP_SNOW=".'*oO@";
const RAMP_SPHERE=".:o%#@@";
const RAMP_GIFT=":=+%#XX@";
const RAMP_RIB="=+*#@";
const RAMP_TRUNK=":|!H#";

function put(idx,depth,ch,r,g,b){
  if(depth>zbuf[idx]){zbuf[idx]=depth;cbuf[idx]=ch;colR[idx]=r;colG[idx]=g;colB[idx]=b;}
}

// light direction (camera space)
const LX=-0.45,LY=0.55,LZ=0.70; const LL=Math.hypot(LX,LY,LZ); const lx=LX/LL,ly=LY/LL,lz=LZ/LL;
const PITCH=0.16, CP=Math.cos(PITCH), SP=Math.sin(PITCH), DCAM=4.2;
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------- state ----------
let t=0, paused=false, last=performance.now(), acc=0, frames=0, lettersDrawn=0;

function render(){
  const n=COLS*ROWS; zbuf.fill(-1e9); cbuf.fill(0);
  glowList=[];
  const S=Math.min(H*0.62, W*0.96/1.30);
  const cx=W/2, gy=Math.min(H*0.80, H*0.52+S*0.50);
  const rot=t*(REDUCED?0.10:0.42);
  const cr=Math.cos(rot), sr=Math.sin(rot);

  const growF=ease((t-T_GROW[0])/(T_GROW[1]-T_GROW[0]))*1.06;
  const growY=Y0*0.2+growF*(TOP-Y0*0.2);
  const snowF=1.05-ease((t-T_SNOW[0])/(T_SNOW[1]-T_SNOW[0]))*1.12;
  const garF=ease((t-T_GARLAND[0])/(T_GARLAND[1]-T_GARLAND[0]));

  // project helper
  let sx=0,sy=0,sz=0;
  function proj(x,y,z){
    const x1=x*cr-z*sr, z1=x*sr+z*cr;
    const y2=y*CP-z1*SP, z2=y*SP+z1*CP;
    const f=DCAM/(DCAM-z2);
    sx=cx+x1*S*f; sy=gy-y2*S*f; sz=z2;
  }

  // ---- particles
  for(let i=0;i<N;i++){
    const k=P.kind[i]; let x=P.x[i],y=P.y[i],z=P.z[i];
    let r=P.r[i],g=P.g[i],b=P.b[i]; let ramp, bright, white=0;
    if(k===K.NEEDLE||k===K.TRUNK){
      if(y>growY) continue;
      const d=growY-y; if(growF<1.04 && d<0.05) white=1-d/0.05;
    } else if(k===K.SNOW){
      const hn=P.a[i]; if(hn<snowF) continue;
      if(snowF>-0.05 && hn-snowF<0.06) white=1;
    } else if(k===K.GARLAND){
      if(P.a[i]>garF) continue;
    } else if(k===K.BAUBLE){
      const bb=baubles[P.grp[i]]; const age=t-bb.born; if(age<0) continue;
      const s=easeOutBack(age/0.45); x=bb.x+(x-bb.x)*s; y=bb.y+(y-bb.y)*s; z=bb.z+(z-bb.z)*s;
    } else if(k===K.LIGHT){
      if(t<P.a[i]) continue;
    } else { // gifts
      const gg=gifts[P.grp[i]]; const age=t-gg.born; if(age<0) continue;
      const s=easeOutBack(age/0.5); y=y*s;
    }
    proj(x,y,z);
    const col=(sx/CW)|0, row=(sy/CH)|0;
    if(col<0||col>=COLS||row<0||row>=ROWS) continue;
    // lighting (normal rotated by y only, then tilt)
    const nx=P.nx[i],ny=P.ny[i],nz=P.nz[i];
    const nx1=nx*cr-nz*sr, nz1=nx*sr+nz*cr; const ny2=ny*CP-nz1*SP, nz2=ny*SP+nz1*CP;
    const dif=Math.max(0,nx1*lx+ny2*ly+nz2*lz);
    const facing=nz2; // toward camera
    let ch;
    if(k===K.NEEDLE){
      bright=(0.22+0.78*dif)*(0.45+0.55*P.a[i])*(0.75+0.25*Math.max(0,facing));
      const j=(P.c[i]-0.5)*0.25;
      ch=RAMP_NEEDLE.charCodeAt(clamp(Math.round((bright+j)*(RAMP_NEEDLE.length-1)),0,RAMP_NEEDLE.length-1));
      const m=0.55+bright*1.1; r*=m; g*=m; b*=m;
    } else if(k===K.TRUNK){
      bright=0.3+0.7*dif; ch=RAMP_TRUNK.charCodeAt(clamp(Math.round(bright*4),0,4)); r*=0.6+bright; g*=0.6+bright; b*=0.6+bright;
    } else if(k===K.SNOW){
      bright=0.45+0.55*dif; ch=RAMP_SNOW.charCodeAt(clamp(Math.round(bright*5+(P.c[i]-0.5)),0,5)); r*=bright+0.1; g*=bright+0.1; b*=bright+0.12;
    } else if(k===K.GARLAND){
      const sp=0.5+0.5*Math.sin(t*6+P.c[i]*40);
      bright=(0.5+0.5*dif)*(0.8+0.35*sp); ch=RAMP_GOLD.charCodeAt(clamp(Math.round(bright*6),0,6));
      r*=bright*1.15; g*=bright*1.15; b*=bright*1.1;
    } else if(k===K.BAUBLE){
      if(facing<-0.2) continue;
      // phong: diffuse + specular highlight
      const hx=lx, hy=ly, hz=lz+1; const hl=Math.hypot(hx,hy,hz);
      const spec=Math.pow(Math.max(0,(nx1*hx+ny2*hy+nz2*hz)/hl),24);
      bright=0.25+0.75*dif; ch=RAMP_SPHERE.charCodeAt(clamp(Math.round(bright*5),0,6));
      r=r*bright+spec; g=g*bright+spec; b=b*bright+spec;
      if(spec>0.5) ch=64;
    } else if(k===K.LIGHT){
      const tw=0.5+0.5*Math.sin(t*(2.2+P.c[i])+P.c[i]*7);
      const age=t-P.a[i]; const pop=clamp(age/0.25,0,1);
      bright=(0.5+0.5*tw*tw)*pop*(0.6+0.4*Math.max(0,facing+0.4));
      ch=bright>0.75?64:bright>0.5?42:111;
      r=Math.min(1,r*bright*1.3+0.1*bright); g=Math.min(1,g*bright*1.3+0.1*bright); b=Math.min(1,b*bright*1.3+0.1*bright);
      if(bright>0.5 && facing>-0.3) glowList.push(sx,sy,P.r[i],P.g[i],P.b[i],bright*0.85);
    } else if(k===K.GIFT){
      bright=0.25+0.75*dif; ch=RAMP_GIFT.charCodeAt(clamp(Math.round(bright*7+(P.c[i]-0.5)*0.8),0,7));
      r*=0.5+bright*0.8; g*=0.5+bright*0.8; b*=0.5+bright*0.8;
    } else { // ribbon
      bright=0.35+0.65*dif; ch=RAMP_RIB.charCodeAt(clamp(Math.round(bright*4),0,4));
      r*=0.6+bright*0.6; g*=0.6+bright*0.6; b*=0.6+bright*0.6;
    }
    if(white>0){ const wv=0.85*white; r=r+(0.95-r)*wv; g=g+(0.97-g)*wv; b=b+(1-b)*wv; if(white>0.5) ch=RAMP_SNOW.charCodeAt(3+((P.c[i]*3)|0)); }
    put(row*COLS+col,sz,ch,r,g,b);
  }

  // ---- warm light pool at the base of the tree
  if(t>T_LIGHTS[0]){
    proj(0,0.0,0);
    const lp=clamp((t-T_LIGHTS[0])/1.2,0,1);
    glowList.push(sx, sy+CH*0.7, 1, 0.70, 0.34, 0.40*lp);
    glowList.push(sx, sy-CH*1.4, 1, 0.80, 0.46, 0.26*lp);
  }

  // ---- growth cap (cross-section disc at the growth front, snowy)
  if(growF>0.0 && growF<1.04){
    const e=Math.max(env(growY), growY<Y0?0.055:0);
    const R=mulberry32(3);
    const cnt=Math.round(120+e*900);
    for(let i=0;i<cnt;i++){
      const a=R()*TAU, rr=e*Math.sqrt(R());
      proj(Math.cos(a)*rr,growY+0.004,Math.sin(a)*rr);
      const col=(sx/CW)|0,row=(sy/CH)|0; if(col<0||col>=COLS||row<0||row>=ROWS) continue;
      const v=0.75+0.25*R();
      put(row*COLS+col,sz,"@#%*o"[(R()*5)|0].charCodeAt(0),0.9*v,0.95*v,1.0*v);
    }
  }

  // ---- star (billboard)
  const starAge=t-T_STAR;
  if(starAge>0){
    proj(0,TOP+0.035,0);
    const scx=sx, scy=sy;
    const sc=easeOutBack(starAge/0.6);
    const Rs=0.085*S*sc, Ri=Rs*0.45;
    const flash=Math.max(0,1-starAge/1.4)*(REDUCED?0.35:1);
    const spin=Math.sin(t*0.8)*0.12;
    const pts=[];
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5+spin; const rr=i%2?Ri:Rs; pts.push(scx+Math.cos(a)*rr*1.0, scy+Math.sin(a)*rr);}
    const c0=Math.max(0,((scx-Rs)/CW)|0), c1=Math.min(COLS-1,((scx+Rs)/CW)|0);
    const r0=Math.max(0,((scy-Rs)/CH)|0), r1=Math.min(ROWS-1,((scy+Rs)/CH)|0);
    for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++){
      const px=(col+0.5)*CW, py=(row+0.5)*CH;
      let inside=false;
      for(let i=0,j=9;i<10;j=i++){const xi=pts[i*2],yi=pts[i*2+1],xj=pts[j*2],yj=pts[j*2+1];
        if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi)) inside=!inside;}
      if(!inside) continue;
      const dd=Math.hypot(px-scx,py-scy)/Rs;
      const v=clamp(1.15-dd*0.6+flash*0.5,0,1.4);
      const ch=dd<0.35?"@":dd<0.6?"#":dd<0.85?"*":"+";
      put(row*COLS+col,1e6,ch.charCodeAt(0),Math.min(1,1.0*v),Math.min(1,0.82*v),Math.min(1,0.25*v+flash*0.6));
    }
    glowList.push(scx,scy,1,0.85,0.35,0.9+flash*1.5);
    // rays: long during the flash, then a faint persistent shimmer
    const rays=8; const rayLen=Rs*(1.2+flash*7)+Rs*0.4*Math.sin(t*2);
    for(let k=0;k<rays;k++){
      const a=k*TAU/rays+t*0.15; const isMain=k%2===0;
      const len=rayLen*(isMain?1:0.55)*(k===6?1.7:1);
      const ca=Math.cos(a), sa=Math.sin(a);
      const ac=Math.abs(ca), as=Math.abs(sa);
      const chc=as>0.92?124:ac>0.92?45:(ca*sa<0?47:92);
      for(let d=Rs*0.9;d<len;d+=CH*0.55){
        const px=scx+ca*d, py=scy+sa*d; const col=(px/CW)|0,row=(py/CH)|0;
        if(col<0||col>=COLS||row<0||row>=ROWS) continue;
        const fall=1-(d-Rs*0.9)/(len-Rs*0.9+1e-6);
        const v=fall*(0.35+flash*0.8);
        const idx=row*COLS+col; if(zbuf[idx]>-1e8 && zbuf[idx]<1e5 && v<0.6) continue;
        put(idx,5e5,chc,Math.min(1,v*1.1),Math.min(1,v*0.9),Math.min(1,v*0.45));
      }
    }
  }

  // ---- ground
  const groundRow=Math.floor((gy+0.02*S)/CH);
  const gR=mulberry32(11);
  for(let row=groundRow;row<ROWS;row++){
    const depth=(row-groundRow)/Math.max(1,ROWS-groundRow);
    for(let col=0;col<COLS;col++){
      const rv=gR(); const idx=row*COLS+col;
      if(cbuf[idx]) continue;
      const den=0.35+0.45*depth;
      if(rv>den) continue;
      const v=0.10+0.14*depth+0.05*rv;
      const ch=rv<0.08?46:rv<0.5?45:rv<0.6?95:126;
      zbuf[idx]=-1e8; cbuf[idx]=ch; colR[idx]=v*0.75; colG[idx]=v*0.85; colB[idx]=v*1.15;
    }
  }

  // ---- sky stars
  for(let i=0;i<sky.length;i++){
    const st=sky[i];
    const col=st.x|0, row=st.y|0; const idx=row*COLS+col;
    if(idx<0||idx>=n||cbuf[idx]) continue;
    const tw=0.22+0.42*Math.pow(0.5+0.5*Math.sin(t*st.v+st.ph*3),2);
    const ch=Math.sin(t*st.v*0.7+st.ph)>0.85?'*':st.c;
    zbuf[idx]=-9e7; cbuf[idx]=ch.charCodeAt(0); colR[idx]=0.72*tw; colG[idx]=0.80*tw; colB[idx]=1.0*tw;
  }

  // ---- falling snow
  for(let i=0;i<flakes.length;i++){
    const f=flakes[i];
    const yy=((f.y+t*f.v*3)%ROWS+ROWS)%ROWS; const xx=((f.x+Math.sin(t*0.7+f.ph)*1.5+t*f.dr)%COLS+COLS)%COLS;
    const col=xx|0,row=yy|0; const idx=row*COLS+col;
    const tw=0.55+0.45*Math.sin(t*3+f.ph*5);
    if(f.fg){ put(idx,2e6,f.c.charCodeAt(0),0.9*tw,0.93*tw,1*tw); }
    else if(!cbuf[idx] || zbuf[idx]<=-1e8){ zbuf[idx]=-1e7; cbuf[idx]=f.c.charCodeAt(0); colR[idx]=0.65*tw; colG[idx]=0.70*tw; colB[idx]=0.80*tw; }
  }

  // ---- message
  const mAge=t-T_MSG; lettersDrawn=0;
  if(mAge>0){
    const spaced=MESSAGE.split("").join(" ");
    const mrow=Math.min(ROWS-3, Math.floor((gy+S*0.13)/CH)+1);
    const startCol=Math.floor((COLS-spaced.length)/2);
    const shown=Math.min(spaced.length, Math.floor(mAge/0.06));
    const MCOL=[[1,0.25,0.22],[1,0.8,0.3],[0.35,0.9,0.4]];
    let li=0;
    for(let i=0;i<shown;i++){
      const c=spaced[i]; if(c===" ") continue;
      const idx=mrow*COLS+startCol+i; const cc=MCOL[li++%3];
      const v=0.65+0.35*Math.sin(t*3-i*0.35);
      put(idx,3e6,c.charCodeAt(0),cc[0]*v,cc[1]*v,cc[2]*v);
      // clear a band around it for legibility
      for(const o of [-COLS,COLS]){const j=idx+o; if(j>=0&&j<n&&zbuf[j]<1e5){cbuf[j]=0;zbuf[j]=-1e9;}}
    }
    // clear blanks between letters too
    for(let i=-2;i<spaced.length+2;i++){const idx=mrow*COLS+startCol+i; if(idx>=0&&idx<n&&zbuf[idx]<1e5&&(i<0||i>=shown||spaced[i]===" ")){cbuf[idx]=0;zbuf[idx]=-1e9;}}
    if(!window.treeFinished && shown>=spaced.length){
      window.treeFinished=true;
      const tc=document.getElementById('treeContinue'); if(tc) tc.hidden=false;
    }
  }

  // ---------- draw ----------
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#05070d'; ctx.fillRect(0,0,W,H);
  // glows
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<glowList.length;i+=6){
    const s=CH*(2.2+glowList[i+5]*3.5);
    ctx.globalAlpha=clamp(glowList[i+5],0,1);
    ctx.drawImage(tintGlow(glowList[i+2],glowList[i+3],glowList[i+4]),glowList[i]-s/2,glowList[i+1]-s/2,s,s);
  }
  ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  ctx.font='bold '+(CH*0.98).toFixed(1)+'px '+MONO; ctx.textAlign='center'; ctx.textBaseline='middle';
  let lastCol='', count=0;
  for(let row=0;row<ROWS;row++){
    const y=(row+0.5)*CH;
    for(let col=0;col<COLS;col++){
      const idx=row*COLS+col; const ch=cbuf[idx]; if(!ch) continue;
      const cs=colStr(colR[idx],colG[idx],colB[idx]); if(cs!==lastCol){ctx.fillStyle=cs;lastCol=cs;}
      ctx.fillText(String.fromCharCode(ch),(col+0.5)*CW,y); count++;
    }
  }
  // HUD
  const hud=Math.max(10,Math.min(13,W/40));
  ctx.font=hud+'px '+MONO; ctx.textAlign='right'; ctx.textBaseline='top';
  ctx.fillStyle='#e8b04a'; ctx.fillText((paused?'❚❚ pausa':'●')+' '+t.toFixed(1)+' s',W-12,12);
  ctx.textAlign='left'; ctx.fillStyle='#5d6b82';
  const deg=Math.round((rot*180/Math.PI)%360);
  const lit=Math.round(clamp((t-T_LIGHTS[0])/(T_LIGHTS[1]-T_LIGHTS[0]),0,1)*LIGHTS_N);
  ctx.fillText(COLS<58 ? ('rotação '+deg+'°  luzes '+lit)
    : ('rotação '+deg+'°   luzes '+lit+'   caracteres '+count.toLocaleString('pt-PT')),12,12);
}

// tinted glow sprites cache
const glowCache=new Map();
function tintGlow(r,g,b){
  const k=((r*7)|0)*64+((g*7)|0)*8+((b*7)|0);
  let c=glowCache.get(k); if(c) return c;
  c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
  x.drawImage(glowSprite,0,0); x.globalCompositeOperation='source-in';
  x.fillStyle='rgb('+((r*255)|0)+','+((g*255)|0)+','+((b*255)|0)+')'; x.fillRect(0,0,64,64);
  glowCache.set(k,c); return c;
}

// ---------- loop (30 fps) ----------
const STEP=1/30;
function loop(now){
  if(window.treeDismissed){return}
  let dt=(now-last)/1000; last=now; if(dt>0.25) dt=0.25;
  acc+=dt;
  if(acc>=STEP){
    if(!paused) t+=acc;
    acc=0; render();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(t0=>{last=t0;loop(t0);});

// ---------- controls ----------
const bP=document.getElementById('bPause');
function togglePause(){paused=!paused; bP.textContent=paused?'[ seguir ]':'[ pausa ]';}
function restart(){t=0; if(paused) togglePause();}
function shot(){
  render(); const a=document.createElement('a'); a.download='arvore-de-natal.png';
  try{a.href=cv.toDataURL('image/png');a.click();}catch(e){}
}
bP.onclick=togglePause;
document.getElementById('bRestart').onclick=restart;
document.getElementById('bShot').onclick=shot;
window.addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();togglePause();}
  else if(e.key==='r'||e.key==='R') restart();
  else if(e.key==='s'||e.key==='S') shot();
});
document.addEventListener('visibilitychange',()=>{last=performance.now();});
})();
