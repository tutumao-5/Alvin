// Local articulated character renderer. Same dimensions and colors as the Blender asset.
// Orthographic camera and smooth vertex normals on tapered superellipsoids.
const fs=require('fs'),zlib=require('zlib'),path=require('path')
const folder=path.join(__dirname,'../assets/walk')
fs.mkdirSync(folder,{recursive:true})
const {PI,sin,cos,abs,max,min,hypot,pow}=Math
const ss=3,W=180*ss,H=208*ss
const depth=new Float32Array(W*H),pixels=new Uint8ClampedArray(W*H*4)
const ivory=[255,242,218],mint=[32,164,156],teal=[15,126,122],black=[21,31,51],gold=[255,180,16],cyan=[146,255,228],rose=[255,141,118]
const rot=(a,b,angle)=>[a*cos(angle)-b*sin(angle),a*sin(angle)+b*cos(angle)]
const sp=(v,e)=>Math.sign(v)*pow(abs(v),e)
let yaw=0,tilt=0,headYaw=0,bob=0,lean=0
function vertex(x,y,z,nx,ny,nz,head,color,bright){
 if(head){
   ;[x,z]=rot(x,z,tilt);[nx,nz]=rot(nx,nz,tilt)
   ;[x,y]=rot(x,y,headYaw);[nx,ny]=rot(nx,ny,headYaw)
   z+=2.872+bob;x+=lean
 }
 ;[x,y]=rot(x,y,yaw);[nx,ny]=rot(nx,ny,yaw)
 ;[y,z]=rot(y,z,-.19);[ny,nz]=rot(ny,nz,-.19)
 const l=hypot(nx,ny,nz)||1
 nx/=l;ny/=l;nz/=l
 const key=max(0,-.46*nx-.6*ny+.65*nz)
 const rim=pow(1-abs(ny),3)
 const val=.65+.31*key+.143*nz+rim*.12
 const spec=pow(max(0,-.28*nx-.883*ny+.355*nz),color===black?48:24)*(color===black?74:36)
 const tint=color===black?1:0
 const scale=H/5.18
 return [W/2+x*scale,H*.946-z*scale,-y,...color.map((c,i)=>bright?c:c*(val+tint*.02)+spec+(rim*13+(i-1)*3))]
}
function tri(a,b,c){
 const dx1=b[0]-a[0],dy1=b[1]-a[1],dx2=c[0]-a[0],dy2=c[1]-a[1],den=dx1*dy2-dy1*dx2
 if(abs(den)<1e-6)return
 const left=max(0,Math.ceil(min(a[0],b[0],c[0]))),right=min(W-1,max(a[0],b[0],c[0]))
 const bottom=min(H-1,max(a[1],b[1],c[1]))
 for(let y=max(0,Math.ceil(min(a[1],b[1],c[1])));y<=bottom;y++)
 for(let x=left;x<=right;x++){
   const u=((x-a[0])*dy2-(y-a[1])*dx2)/den,v=((y-a[1])*dx1-(x-a[0])*dy1)/den
   if(u<-.0001||v<-.0001||u+v>1.0001)continue
   const w=1-u-v,z=w*a[2]+u*b[2]+v*c[2],k=y*W+x
   if(z<depth[k])continue
   depth[k]=z
   for(let i=0;i<3;i++)pixels[4*k+i]=w*a[i+3]+u*b[i+3]+v*c[i+3]
   pixels[4*k+3]=255
 }
}
function ball(head,c,x,y,z,a,b=a,h=a,e=1,lit=false,angle=0){
 let prev=[],n=a>.67?44:16
 for(let j=0;j<=n/2;j++){
   const lat=PI*(2*j/n-.5),r=sp(cos(lat),e),d=sp(sin(lat),e),row=[]
   for(let i=0;i<=n;i++){
     let t=i*2*PI/n,ca=sp(cos(t),e),sa=sp(sin(t),e)
     let [xx,zz]=rot(a*r*ca,h*d,angle),[nx,nz]=rot(sp(r*ca,(2-e)/e)/a,sp(d,(2-e)/e)/h,angle)
     row.push(vertex(x+xx,y+b*r*sa,z+zz,nx,sp(r*sa,(2-e)/e)/b,nz,head,c,lit))
     if(i&&j){tri(prev[i-1],prev[i],row[i]);tri(prev[i-1],row[i],row[i-1])}
   }
   prev=row
 }
}
const tube=(head,col,from,to,r,n=8,bright=false)=>{
 for(let k=0;k<=n;k++)ball(head,col,...from.map((v,i)=>v+(to[i]-v)*k/n),r,r,r,1,bright)
}
function pose(i){
 const idle=i===24,dir=i<12?1:-1,t=(i%12)/12
 const swing=idle?0:cos(t*PI*2)
 yaw=idle?-.17:dir*1.05;headYaw=idle?0:-dir*.34
 tilt=idle?-.135:sin(t*2*PI)*.052;bob=idle?0:.092*sin(t*PI*2)**2;lean=.053*sin(t*2*PI)
 const B=ball.bind(null,false),D=ball.bind(null,true)
 B(teal,0,.62,1.23+bob,.713,.416,.65,.58)
 B(mint,0,.841,1.40+bob,.7,.245,.435,.56)
 B(gold,0,1.095,1.22+bob,.08)
 B(ivory,0,0,1.16+bob,.808,.623,.798,.78)
 B(teal,0,0,1.896+bob,.829,.698,.2,.73)
 B(teal,-.23,-.64,1.46+bob,.162,.076,.422,.43,false,-.24)
 B(gold,.328,-.592,1.391+bob,.13,.063,.12,.58)
 for(const a of [-1,1]){
   B(teal,.591*a,-.41,1.46+bob,.088,.094,.363,.68,false,a*.36)
   const f=(t+(a<0?.5:0))%1,forward=idle?0:f<.5?.408-1.632*f:-.408*cos((f-.5)*2*PI)
   const lift=idle?0:.245*max(0,-sin(f*PI*2))
   const x=.428*a
   tube(false,ivory,[x,0,.68+bob],[x,-forward,.277+lift],.236,6)
   B(mint,x,-.11-forward,.135+lift,.341,.449,.113,.56)
   B(ivory,x,-.11-forward,.261+lift,.347,.451,.213,.72)
   const hand=idle&&a<0?[a*1.168,-.34,1.83]:[a*1.00,-.14+.45*swing*a,1.086+bob+.131*swing*swing]
   tube(false,ivory,[a*.615,0,1.582+bob],hand,.168)
   B(ivory,...hand,.227,.224,.268,.9)
   B(ivory,hand[0]-.098*a,hand[1]-.15,hand[2]+.105,.116)
   if(a>0){
     const [x,y,z]=hand,p=[x-.065,y+.085,z-.038],q=[x+.637,y+.085,z+.131],r=[x-.216,y+.085,z+.616]
     for(const [a,b] of [[p,q],[p,r],[q,r]])tube(false,gold,a,b,.064,14)
   }
 }
 D(ivory,0,0,0,1.32,.944,.954,.7)
 D([209,190,162],0,-.63,0,1.157,.375,.792,.71)
 D(black,0,-.65,0,1.12,.398,.757,.71)
 for(const a of [1,-1]){
   D([21,87,92],1.289*a,0,0,.167,.537,.538,.76)
   D(mint,1.385*a,0,0,.178,.485,.482,.72)
   D(teal,1.496*a,0,0,.082,.362,.36,.78)
   D(cyan,.455*a,-1.035,.044,.092,.053,.215,.77,true)
   for(const [x,z] of [[0,.067],[.065,0],[-.065,0],[0,-.067]])D(rose,a*(.78+x),-1+.21*x,z-.191,.032,.027,.032,.4,true)
 }
 for(let j=-6;j<=6;j++)D(cyan,.024*j,-1.055,-.194+.002*j*j,.03,.03,.03,1,true)
 const pts=[[0,0,.92],[-.16,0,1.278],[-.14,0,1.399],[.24,0,1.48]]
 for(let i=0;i<3;i++)tube(true,teal,pts[i],pts[i+1],.086)
 D(gold,.33,0,1.48,.222)
}
function u32(v){const q=Buffer.alloc(4);q.writeUInt32BE(v>>>0);return q}
function chunk(s,d){
 const data=Buffer.concat([Buffer.from(s),d]);let crc=-1
 for(const n of data){crc^=n;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return Buffer.concat([u32(d.length),data,u32(~crc)])
}
function png(){
 const lines=[]
 for(let y=0;y<H;y+=ss){
   let line=[0]
   for(let x=0;x<W;x+=ss){
     let r=0,g=0,b=0,n=0
     for(let dy=0;dy<ss;dy++)for(let dx=0;dx<ss;dx++){
       const k=((y+dy)*W+x+dx)*4
       if(pixels[k+3]){r+=pixels[k];g+=pixels[k+1];b+=pixels[k+2];n++}
     }
     line.push(r/(n||1),g/(n||1),b/(n||1),255*n/ss/ss)
   }
   lines.push(Buffer.from(line))
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(W/ss),u32(H/ss),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(Buffer.concat(lines))),chunk('IEND',Buffer.alloc(0))])
}
for(let i=0;i<25;i++){
 depth.fill(-100);pixels.fill(0);pose(i)
 fs.writeFileSync(path.join(folder,String(i+1).padStart(2,'0')+'.png'),png())
}
