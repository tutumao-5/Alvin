// 每张图都用本地矢量绘制。网页与打印卡共用。
function unitDiagram(n) {
 const ink='#245160',mint='#b6eee1',sun='#ffda82',red='#d76640',paper='#fbfdfb'
 const text=(x,y,t,c=ink,size=15)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" stroke="none" text-anchor="middle" font-size="'+size+'">'+t+'</text>'
 const path=(d,fill='none',stroke=ink,dash='')=>'<path d="'+d+'" stroke="'+stroke+'" fill="'+fill+'" stroke-dasharray="'+dash+'"/>'
 const rect=(x,y,w,h,f=mint,st=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" stroke="'+st+'"/>'
 const grid=(x,y,w,h,a,fill=()=>mint,b=a)=>Array.from({length:w*h},(_,i)=>rect(x+i%w*a,y+Math.floor(i/w)*b,a,b,fill(i),'#63908d')).join('')
 const height=(x,y,h)=>path('M'+x+' '+y+'v'+h,'none',red,'5 3')+path('M'+x+' '+(y+h)+'h10v-10h-10','none',red)
 const para=(b,h,l)=>{
  const x=74+240*Math.sqrt(l*l-h*h)/b,y=164-240*h/b
  return path('M74 164L'+x+' '+y+'h240L314 164Z',mint)+height(x,y,164-y)+text(194,190,'底 '+b+' 米')+text(214,108,'高 '+h+' 米',red)+text(76,95,l+' 米')
 }
 const trap=(top,btm,h)=>path('M55 162L133 58H'+top+'L'+btm+' 162Z',mint)+height(133,58,104)+text(190,114,h,red)
 const fields=['花圃方格','与底垂直的高','剪拼方向','农田的底和高','一平方千米示意','两面全等三角旗','同一条平行线上的旗尖','梯形的两底和高','花台的高','缺角花园','池塘边界','空隙与重叠','正五边形内角示意','三角形配对','重复单元','广场测量','两座花台','整砖试排','广场配色','扩建前后']
 let d=''
 switch(n){
 case 1:d=grid(119,24,5,3,50,i=>i<13?mint:paper)+path('M269 124h100v50H269Z','none',red,'4 4')+text(244,197,'每格 1 平方米');break
 case 2:d=para(8,4,5);break
 case 3:d=para(10,4,5)+path('M74 164L146 68V164Z',sun)+path('M314 164H386V68','none',red,'5 5')+text(268,26,'沿高剪开，向右移动 →',red);break
 case 4:d=path('M78 170L152 30H362L288 170Z',mint)+height(152,30,140)+text(181,194,'300 米')+text(203,105,'200 米',red);break
 case 5:d=grid(89,30,10,10,15,i=>i===0?sun:mint)+text(164,21,'1 千米')+text(48,110,'1 千米')+text(343,91,'每小格边长 100 米')+text(343,122,'一小格是 1 公顷',red);break
 case 6:d=path('M80 170L153 30H377L304 170Z',sun)+path('M80 170L153 30L304 170Z',mint)+height(153,30,140)+text(192,194,'底 8 分米')+text(201,143,'5 分米',red)+text(270,65,'第二面');break
 case 7:d=path('M40 36H442','none',red,'6 4')+path('M104 168L214 36L324 168Z',mint)+path('M104 168L357 36L324 168','none',ink,'6 4')+height(214,36,132)+text(227,24,'旗尖沿这条线移动 →',red)+text(214,193,'10 分米')+text(254,139,'6 分米',red);break
 case 8:d=trap(272,402,'3 米')+text(202,42,'4 米')+text(229,189,'10 米');break
 case 9:d=trap(237,263,'高 ？')+text(185,42,'4 米')+text(159,189,'8 米')+text(386,106,'24 平方米');break
 case 10:d=path('M110 26H260V76H360V176H110Z',mint)+path('M260 26H360V76','none',red,'5 3')+text(234,197,'10 米')+text(82,113,'6 米')+text(310,18,'4 米',red)+text(389,56,'2 米',red);break
 case 11:d=path('M90 50Q115 26 140 50T190 50T240 50T290 50T340 50T390 50V175H90Z','#99d8f3')+grid(90,25,6,3,50,()=> 'none')+text(240,197,'每格 1 平方米 · 曲线为水边');break
 case 12:d=grid(105,23,4,3,52,i=>i===6?paper:i===1?sun:mint)+text(183,55,'×2',red,19)+text(374,83,'叠了两块',red)+path('M212 47H373V63','none',red)+text(209,199,'每块砖正好盖一格');break
 case 13:{
 const pt=(a,r)=>[209+r*Math.cos(a*Math.PI/180),100+r*Math.sin(a*Math.PI/180)].join(' ')
 for(let i=0;i<3;i++){
 let a=-72+i*108
 d+=path('M209 100L'+pt(a,55)+' '+pt(a+36,89)+' '+pt(a+72,89)+' '+pt(a+108,55)+'Z',[mint,sun,'#d5dcfb'][i])
 d+=text(...pt(a+54,51).split(' ').map((s,j)=>+s+j*4),'108°',ink,12)
 }
 d+=text(209,63,'?',red,18)+text(364,91,'一圈 360°')+text(364,119,'还差多少度？',red);break
 }
 case 14:d=path('M32 143L75 56L148 143Z',mint)+path('M75 56H191L148 143Z',sun)+text(114,172,'两块拼一组')+text(216,107,'→')+'<g transform="matrix(1 0 -.4 1 288 52)">'+grid(0,0,3,2,48,()=>mint,48)+[0,1,2,3,4,5].map(i=>path('M'+(i%3*48)+' '+Math.floor(i/3)*48+'h48v48Z',sun)).join('')+'</g>'+text(341,173,'沿两条边平移（局部）');break
 case 15:d=grid(62,62,2,2,37,i=>[1,2].includes(i)?sun:mint)+text(99,165,'一组')+text(181,106,'→')+grid(238,13,6,6,30,i=>i<2||i===6||i===7?([1,6].includes(i)?sun:mint):paper);break
 case 16:d=para(12,6,7.5);break
 case 17:d=path('M28 150L90 96L190 150Z',sun)+height(90,96,54)+text(91,86,'高 2 米',red)+text(109,176,'底 6 米')+path('M235 150L275 96H375L435 150Z',mint)+height(275,96,54)+text(325,83,'4 米')+text(335,176,'8 米')+text(326,129,'高 2 米',red)+text(235,37,'两处绿地都在广场外');break
 case 18:case 19:d='<g transform="matrix(1 0 -.375 .5 160 40)">'+grid(0,0,6,6,40,i=>n===18?(i===30?sun:paper):[0,7].includes(i)?sun:[1,6].includes(i)?mint:paper)+'</g>'+text(233,189,n===18?'一块砖 · 底 2 米，高 1 米':'试一试你自己的配色');break
 case 20:d=path('M26 150L63.5 100H163.5L126 150Z',sun)+text(91,175,'12 米 × 6 米')+text(181,111,'→')+path('M190 150L265 50H465L390 150Z',mint)+text(336,175,'底和高都变成 2 倍');break
 }
 return '<svg class="unit-art" role="img" aria-label="'+fields[n-1]+'示意图" viewBox="0 0 480 210" stroke-width="1.7" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">'+d+'</svg>'
}
