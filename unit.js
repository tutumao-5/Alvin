// The selected lesson is a preview. Only publication changes the active task.
let previewId=0, classicTeacher=false
const unitCard=(rec=s)=>UNIT[rec.day-1]
const numLabel=n=>String(n).padStart(2,'0')
function validateDay(rec){
 if(rec.day==null)return true
 return Number.isInteger(rec.day)&&!!unitCard(rec)&&(!rec.responses||Array.isArray(rec.responses))&&(!rec.clues||Array.isArray(rec.clues))
}
function selectCard(id){
 previewId=id
 if(dlg.open)dlg.close()
 unitTeacher()
}
function unitMap(){
 pop('单元知识图谱',`<p>按先修关系选课。点课名查看，发布后才会改变学生任务。</p>`+
 weeks.map((name,w)=>'<h3>第 '+(w+1)+' 周 · '+name+'</h3>'+UNIT.slice(w*5,w*5+5).map(c=>
 `<button class="listbtn" onclick="selectCard(${c.id})">${numLabel(c.id)}　${c.name}<span>${c.pre.length?'先修 '+c.pre.map(numLabel).join(' / '):'起点'} ›</span></button>`).join('')).join(''))
}
function unitTeacher(){
 const c=UNIT[(previewId||s.day||1)-1]||UNIT[0],a=unitCard()
 const last=s.proof.at(-1),match=s.responses?.some(x=>Number(x)===a?.wrong)
 const action=!a?'当前为广场快速演示。':last?(last.ok?'课堂数值正确。请孩子指着图再讲一次依据。':'课堂作答有误。建议先复演，再请孩子说明哪一步改了。'):match?'曾出现 '+a.wrong+' '+a.unit+'。先核实思路。'+a.hint:s.complete?'已收到讲解，建议换情境独立试一题。':'先收集孩子的思路，再用课堂题验证。'
 main.innerHTML=`<div class="bar"><div><small>五年级上册　/　第六单元与自编拓展</small><h1>多边形的面积与有趣的密铺</h1></div>
 <div class="unit-tools"><button onclick="unitMap()">知识图谱</button><button onclick="materials()">↑　上传教材</button><button onclick="classicMode()">广场快速演示</button></div></div>
 <div class="cols staff unit-staff"><section>
 <div class="row"><h2>单元备课</h2><small>4 周 · 20 次任务</small></div>
 <div class="uweek">${weeks.map((name,w)=>`<button class="${w+1===c.week?'marked':''}" onclick="selectCard(${w*5+1})">第 ${w+1} 周</button>`).join('')}</div>
 <label class="upick">${weeks[c.week-1]}<select id="day" aria-label="选择课次" onchange="selectCard(+this.value)">
 ${weeks.map((w,i)=>`<optgroup label="第 ${i+1} 周 · ${w}">${UNIT.slice(i*5,i*5+5).map(q=>`<option value="${q.id}" ${q.id===c.id?'selected':''}>${numLabel(q.id)}　${q.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <div class="uhead"><small>${c.source}</small><h3>${c.goal}</h3></div>
 <div class="usplit">${unitDiagram(c.id)}<div><b>${c.place}</b><p>${c.task}</p></div></div>
 <div class="row umark"><button id="publish-day" class="primary" onclick="publishDay(${c.id})">${c.id===s.day?'重新发布':'发布第 '+numLabel(c.id)+' 课'}　→</button>
 ${c.id<20?`<button onclick="selectCard(${c.id+1})">预览下一课　›</button>`:''}</div>
 <details class="ulist"><summary>参考解法与典型错误</summary><p>${c.solution}</p><p>若回答 ${c.wrong} ${c.unit}，可能${c.misconception}请先问　${c.hint}</p><b>观察点</b>　${c.evidence}</details>
 <details class="ulist"><summary>专家提示与三种挑战</summary><p>提示　${c.hint}</p><p>类比　${c.example}</p><p>示范　${c.solution}</p>${challengeData(c).map(x=>'<p><b>'+x[0]+'</b>　'+x[1]+'<br>'+x[2]+'</p>').join('')}</details>
 <details class="ulist"><summary>课堂验证题与参考解法</summary><p>${c.check}</p><p>${c.review}</p></details>
 <p class="notice">建设用途　${c.project}</p>
 <small>先修　${c.pre.map(id=>`<button onclick="selectCard(${id})">${numLabel(id)} ${UNIT[id-1].name}</button>`).join(' ')||'单元起点'}</small>
 </section><div><section>
 <div class="row"><h2>已发布任务</h2><button onclick="archive()">历史任务</button></div>
 <h3>${a?'第 '+numLabel(a.id)+' 课 · ':''}${esc(s.title)}</h3>
 <div class="notice">${action}</div>
 <p>${a?a.check:checks[s.lesson??recommended()][1]}</p><button onclick="go('课堂')">进入本课验证　↗</button>
 </section><section><div class="row"><h2>学习证据</h2><button onclick="download()">导出记录</button></div>
 <p class="caution">只记录本机操作。求助、答对和建成广场都不能单独证明掌握。</p>
 ${a?'<p><b>听孩子讲</b>　'+a.evidence+'</p>':''}
 ${report()}</section></div></div>`
}
function archiveActive(){
 const {history,undo,...rest}=s
 if(s.logs.length||s.proof.length||s.note||s.media?.length||s.tiles.length){
  if(!confirm('将当前任务的记录存入历史，切换学生和课堂任务？'))return false
  history.unshift({...rest,date:new Date().toLocaleDateString()})
 }
 return true
}
function classicMode(){
 if(s.day){
  if(!archiveActive())return
  s={...fresh(),still:s.still,history:s.history}
  save()
 }
 classicTeacher=true;teacher()
}
function newDay(c){
 return {...fresh(),day:c.id,title:c.name,responses:[],clues:[]}
}
function publishDay(id){
 if(!archiveActive())return
 const c=UNIT[id-1],art=s.stage===4&&id!==19?{tiles:s.tiles,color:s.color,builtDate:s.builtDate,stage:4,count:true}:{}
 s={...newDay(c),...art,still:s.still,history:s.history}
 previewId=id
 roamReset();log('教师发布 · '+numLabel(id)+' '+c.name);go('学生');msg('已同步学生任务和课堂验证题')
}
function unitLesson(){
 const c=unitCard()
 main.innerHTML=`<div class="bar"><b>课堂独立验证　/　第 ${numLabel(c.id)} 课</b><div><button onclick="go('教师')">返回教师端</button> <button onclick="fullscreen()">全屏</button></div></div>
 <section class="project"><small>换个情境 · 先独立想，再讲给同学听</small><h1>${c.check}</h1>
 <form id="check"><input aria-label="课堂答案" type="number" step="any" required placeholder="填数"> ${c.measure}　<button class="primary">提交答案</button></form>
 <div id="result"></div><button id="reveal">教师揭晓</button></section>`
 $('#check').onsubmit=e=>{
  e.preventDefault()
  const value=e.target.elements[0].value,ok=Number(value)===c.result
  s.proof.push({q:0,value,ok,time:new Date().toLocaleString()});save()
  e.target.hidden=true;$('#result').innerText='已记录 '+value+' '+c.measure+'。说说你为什么这样算。'
 }
 $('#reveal').onclick=()=>{
  $('#check').hidden=true;$('#reveal').hidden=true
  $('#result').innerHTML='<h2>'+c.review+'</h2><button onclick="unitLesson()">再试一次</button>'
 }
}
function unitWork(){
 try{localStorage.setItem(inviteKey,'accepted')}catch{}
 const c=unitCard(),paving=s.day===19&&s.answered&&s.stage===3
 const help=s.clues?.length?'求助过也没关系。说说你借用了哪条提示，自己又是怎么检查的。':''
 const teaching=s.complete?'我收到你的讲解啦！还有个问题想请教你。':paving?'先做出双色的四格花纹，再教我怎么重复。':s.answered?c.simple:c.ask
 const art=s.day===19&&s.answered?tiles():unitDiagram(c.id)
 main.innerHTML=`<div class="bar"><button onclick="go('学生')">‹　回到小镇</button><b>第 ${numLabel(c.id)} 课　/　${c.place}</b><button onclick="challenge()">挑战屋　✦</button></div>
 <div class="cols unit-work"><section><small>第 ${c.week} 周 · ${weeks[c.week-1]}</small>
 <h2>${c.name}</h2><p class="utask">${c.task}</p>${art}
 ${!s.answered?`<form id="solve" class="actions"><input aria-label="我的答案" type="number" required step="any" placeholder="填数"> ${c.unit}　<button class="primary">给艾文看</button></form>`:
 paving?`<p>点亮左上角绿框里的四块砖，再点一次就能换色。横向、纵向都要重复这个图案。</p><div class="actions"><button onclick="undo()">撤销</button><button onclick="repeatTiles()">重复铺排</button><button class="primary" onclick="finish()">验收广场</button></div>`:
 `<div class="notice">✓　${c.id===11?'约 ':''}${c.answer} ${c.unit}　·　${s.complete?'已交讲解，试试挑战屋吧。':'结果对了！再讲讲为什么吧。'}</div>`}
 <div id="feedback" role="status"></div>
 ${s.complete?`<h3>给小镇的贡献</h3><p>${c.project}</p><button onclick="go('学生')">回小镇看看　→</button>`:''}</section>
 <section class="talk"><div class="alvin">${bot(s.complete)}<b>艾文</b></div><p>${teaching}</p>
 ${s.complete?`<button onclick="unitChallenge(0)">${c.why}</button><p>${esc(s.explanation||'你的图已经收好啦。')}</p><button onclick="diary()">成长日记</button>`:
 `<button onclick="unitExpert()">✦　求助专家</button> <button onclick="board()">✎　黑板</button> <label class="btn">照片<input type="file" accept="image/*" hidden onchange="photo(this)"></label>
 <textarea aria-label="我的讲解" id="words" placeholder="可以写一写、画一画，或拍下你的方法。" oninput="s.note=this.value;save()">${esc(s.note||'')}</textarea>
 <small id="usupport">${help}</small>
 <button class="usend" onclick="turnIn()">发送讲解给艾文</button>`}
 ${evidence()}</section></div>`
 if(!s.answered)$('#solve').onsubmit=e=>{
   e.preventDefault()
   const value=Number(e.target.elements[0].value)
   ;(s.responses??=[]).push(value)
   log('家庭作答 · '+value+' '+c.unit+(value===c.answer?' · 数值正确':' · 再试'))
   if(value!==c.answer){
    feedback((value===c.wrong?'一起检查一下。':'再想一想。')+c.hint)
    e.target.elements[0].select();return
   }
   s.answered=true
   if(c.id===19){s.count=true;s.stage=3}
   draw()
 }
}
function turnIn(){
 if(!s.answered)return msg('讲解已存为草稿，先把答案给艾文看吧。')
 if(s.day===19&&s.stage!==4)return msg('先把广场铺好，再一起讲给艾文。')
 const note=s.note?.trim()
 if(!note&&!s.media?.length)return msg('写一下理由，或者用黑板、照片教艾文。')
 s.complete=true;s.explanation=note||'';s.note=''
 log('讲解 · '+(note||'请看提交的图示'))
 draw();msg('艾文收到啦！')
}
function validateMosaic(){
 const first=[0,1,6,7].map(i=>s.tiles[i])
 if(new Set(first).size<2)return feedback('第一组试试两种颜色吧。再点一块就能换色。')
 if(!Array.from({length:36},(_,i)=>s.tiles[i]===first[i%2+2*(Math.floor(i/6)%2)]).every(Boolean))
  return feedback('砖都铺上了，花纹还没对齐。检查前四格，再试试重复铺排。')
 s.builtDate=new Date().toDateString();s.undo=[];s.stage=4
 log('验收 · 36 块覆盖，2 × 2 双色图案重复 9 次。配色 '+(s.color+1)+' · 样片 '+first.join(''))
 draw();msg('广场铺好啦！讲讲你的铺法吧。')
}
function unitExpert(){
 const c=unitCard(),names=['一点提示','同类例子','完整示范']
 pop('专家小屋','<p>可以求助。看完试着换一种说法教艾文。</p>'+names.map((name,i)=>`<button onclick="showClue(${i})">${name}</button> `).join('')+'<p id="tip"></p>')
 window.showClue=i=>{
  const detail=[c.hint,c.example,c.solution][i]
  ;(s.clues??=[]).push(i)
  log('求助专家 · '+names[i]+' · '+detail)
  $('#tip').innerText=detail
  if($('#usupport'))$('#usupport').innerText='可以说说你用了哪条提示，又是怎么检查的。'
 }
}
function challengeData(c){
 return [['十万个为什么',c.why,c.reasoning],['小小艾文',c.simple,c.evidence],['艾文出错啦','我算出 '+c.wrong+' '+c.unit+'。你能找到问题吗？',c.misconception+c.solution]]
}
function unitChallenges(){
 pop('挑战屋',challengeData(unitCard()).map(([name],i)=>`<button class="listbtn" onclick="unitChallenge(${i})">${name}<span>${s.practice.includes(i)?'讲过了':'试一试'} ›</span></button>`).join(''))
}
function unitChallenge(i){
 const c=unitCard(),[name,q,solution]=challengeData(c)[i]
 pop(name,`<details><summary>回顾原题</summary><p>${c.task}</p>${unitDiagram(c.id)}</details><p>${q}</p><textarea id="explain" placeholder="用自己的话讲给我听"></textarea><button id="teachMore">讲完，看看参考</button><div id="answer"></div>`)
 $('#teachMore').onclick=()=>{
  const answer=$('#explain').value.trim()
  if(!answer)return msg('先写下你的解释。')
  if(!s.practice.includes(i))s.practice.push(i)
  log('挑战 · '+name+' · '+answer)
  $('#teachMore').disabled=true
  $('#answer').innerText=(i===1?'检查一下　':'参考思路　')+solution
 }
}
function unitBook(){
 const c=unitCard()
 pop('知识手册',`<h3>${c.name}</h3><p>${c.goal}</p>${unitDiagram(c.id)}<p>${c.hint}</p>
 <h3>回忆一下</h3><p>${c.pre.map(id=>UNIT[id-1].goal).join('。')||'每格有多大？数过的地方别重复数。'}</p>
 <h3>小镇建设清单</h3>${weeks.map((w,i)=>'<p>第 '+(i+1)+' 周 · '+w+'　'+new Set([s,...s.history].filter(r=>r.complete&&unitCard(r)?.week===i+1).map(r=>r.day)).size+' / 5 次讲解</p>').join('')}`)
}

