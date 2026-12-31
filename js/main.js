'use strict';
import { HEROES, ENEMIES, BOSS } from '../data/characters.js';
import { ROLES } from '../data/roles.js';
import { RARITY_TIERS, rarityOf } from '../data/rarity.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { EVENTS } from '../data/events.js';
import { STORY_CHAPTERS } from '../data/story.js';
import { RAIDS } from '../data/raids.js';
import { SUMMON_BANNER } from '../data/summon.js';
import { performSummon } from '../systems/summon-system.js';
import { loadSave, saveGame } from './save.js';

const enemySpritePaths=[...ENEMIES.map(e=>e.asset),BOSS.asset];
const spriteImages=[...HEROES.map(()=>null),...enemySpritePaths.map(src=>{const img=new Image();img.src=src;return img;})];
const heroNormalImages={},heroAwakenImages={};
const backgroundImage=new Image();backgroundImage.onload=()=>queueResizeCanvas();backgroundImage.src='./assets/backgrounds/japanese-town-night.webp?v=20261231-ui55';
HEROES.forEach(h=>{const normal=new Image();normal.src=h.assetNormal;heroNormalImages[h.id]=normal;const awaken=new Image();awaken.src=h.assetAwaken;heroAwakenImages[h.id]=awaken;});
const heroDefs=HEROES;
const enemyTypes=ENEMIES;
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
let W=1280,H=720,portrait=false,unit=1,charH=158,fxScale=1;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const fmt=n=>Math.floor(n).toLocaleString('id-ID');
function layoutPositions(){
 const heroSlots=portrait?[[.24,.60],[.43,.66],[.34,.54],[.17,.69]]:[[.17,.78],[.27,.80],[.36,.78],[.22,.74]];
 heroes.forEach((h,i)=>{h.homeX=W*heroSlots[i][0];h.homeY=H*heroSlots[i][1];if(!h.attackAnim){h.x=h.homeX;h.y=h.homeY;}});
 const enemySlots=portrait?[[.69,.55],[.85,.60],[.69,.66],[.87,.69],[.58,.60],[.58,.70],[.79,.50],[.76,.72]]:[[.67,.76],[.78,.79],[.88,.76],[.72,.72],[.84,.72],[.62,.80],[.92,.80],[.78,.69]];
 enemies.forEach((e,i)=>{const slot=e.boss?(portrait?[.76,.63]:[.79,.79]):enemySlots[i%enemySlots.length];e.homeX=W*slot[0];e.homeY=H*slot[1];e.x=e.homeX;e.y=e.homeY;});
}
function resizeCanvas(){
 const stage=document.getElementById('stage'),rect=stage.getBoundingClientRect();
 W=Math.max(320,rect.width);H=Math.max(320,rect.height);portrait=H>W;document.documentElement.dataset.orientation=portrait?'portrait':'landscape';
 const dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);canvas.dataset.dpr=dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';
 unit=clamp(Math.min(W,H)/420,.72,1.35);fxScale=unit;
 charH=clamp(Math.min(W,H)*(portrait?.28:.31),88,150);
 layoutPositions();
}
let resizeQueued=false;
function queueResizeCanvas(){
 if(resizeQueued)return;resizeQueued=true;
 requestAnimationFrame(()=>{resizeQueued=false;resizeCanvas();setTimeout(resizeCanvas,90);setTimeout(resizeCanvas,280);});
}
window.addEventListener('resize',queueResizeCanvas);
window.addEventListener('orientationchange',queueResizeCanvas);
screen.orientation?.addEventListener?.('change',queueResizeCanvas);
document.addEventListener('fullscreenchange',queueResizeCanvas);
if(window.visualViewport)window.visualViewport.addEventListener('resize',queueResizeCanvas);

const save=loadSave();
let wave=save.wave||1,best=save.best||1,gems=save.gems??500,diamonds=save.diamonds??165549,coins=save.coins||0;
let xp=save.xp||2199,playerLv=save.playerLv||13,xpNeed=2513;
let pity=save.pity||0,totalSummons=save.totalSummons||0;
let awakenDisplay=save.awakenDisplay||{};
let teamIds=Array.isArray(save.teamIds)&&save.teamIds.length===4?save.teamIds:['raka-api','mira-pasang','seno-bayang','bimo-rimba'];
let rosterProgress=save.rosterProgress||{};
let selectedTeamSlot=0;
let paused=false,speed=1,auto=true,between=1.2,shake=0,time=0;

let enemies=[],projectiles=[],particles=[],floaters=[],effects=[],flash=0;
let roster=heroDefs.map(d=>{const pr=rosterProgress[d.id]||{};return {...d,characterId:d.id,lv:pr.lv||d.lv,atk:pr.atk||d.atk,maxHp:pr.maxHp||d.maxHp,stars:pr.stars||d.stars,starProgress:pr.starProgress||0,displayAwaken:!!awakenDisplay[d.id]};});
let heroes=[];
function makeActiveHeroes(keepState=false){
 const old={};heroes.forEach(h=>old[h.characterId]={hpRatio:h.maxHp?h.hp/h.maxHp:1,skill:h.skill,dead:h.dead});
 heroes=teamIds.map((id,i)=>{const d=roster.find(h=>h.id===id)||roster[i];const st=keepState?old[d.id]:null;
  return {...d,characterId:d.id,id:i,displayAwaken:!!awakenDisplay[d.id],hp:st?Math.max(1,d.maxHp*st.hpRatio):d.maxHp,homeX:0,homeY:0,x:0,y:0,cool:rand(.1,.7),skill:st?st.skill:rand(20,70),attackAnim:0,hurt:0,dead:st?!!st.dead:false};});
 layoutPositions();
}
makeActiveHeroes();


function persist(){roster.forEach(h=>rosterProgress[h.id]={lv:h.lv,atk:h.atk,maxHp:h.maxHp,stars:h.stars,starProgress:h.starProgress||0});saveGame({wave,best,gems,diamonds,coins,xp,playerLv,pity,totalSummons,awakenDisplay,teamIds,rosterProgress});}
function banner(text,ms=1300){const b=$('banner');b.textContent=text;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,ms);}
let toastTimer;
function toast(text){const t=$('toast');t.textContent=text;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,2200);}

function spawnWave(){
 heroes.forEach(h=>{if(h.dead||h.hp<h.maxHp*.35){h.dead=false;h.hp=Math.max(h.hp,h.maxHp*.35);}});
 enemies=[];projectiles=[];
 const bossWave=wave%5===0;
 const count=bossWave?3:Math.min(3+Math.ceil(wave/2),8);
 for(let i=0;i<count;i++){
  const type=enemyTypes[(wave+i)%enemyTypes.length];
  const scaleHp=1+(wave-1)*.16,scaleAtk=1+(wave-1)*.09;
  enemies.push({name:type.name,x:W*.75,y:H*.6,homeX:W*.75,homeY:H*.6,
   hp:type.hp*scaleHp,maxHp:type.hp*scaleHp,atk:type.atk*scaleAtk,rate:rand(1.05,1.45),cool:rand(.4,1.2),
   color:type.color,hair:type.hair,cloth:type.cloth,skin:'#f2c49b',scale:type.scale,cat:!!type.cat,sprite:type.sprite,boss:false,attackAnim:0,hurt:0,slow:0});
 }
 if(bossWave){
  const hp=5200*(1+(wave-5)*.13);
  enemies.push({name:'RAJA BAYANG',x:W*.79,y:H*.7,homeX:W*.79,homeY:H*.7,hp,maxHp:hp,atk:150*(1+(wave-5)*.07),rate:1.25,cool:1,
   color:'#dc2626',hair:'#f8fafc',cloth:'#111827',skin:'#d6c2b2',scale:1.55,sprite:8,boss:true,attackAnim:0,hurt:0,slow:0});
  banner('⚠ BOSS WAVE '+wave+' ⚠',1700);
 }else banner('READY... SET... WAVE '+wave,1200);
 layoutPositions();updateUI();
}

function aliveHeroes(){return heroes.filter(h=>!h.dead);}
function nearestEnemy(x,y){let bestE=null,bd=1e9;for(const e of enemies){if(e.hp<=0)continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;bestE=e;}}return bestE;}
function damageEnemy(e,dmg,color='#fff',crit=false){
 if(!e||e.hp<=0)return;
 e.hp-=dmg;e.hurt=.18;
 floaters.push({x:e.x+rand(-18,18)*unit,y:e.y-charH*.72,text:(crit?'CRIT ':'')+fmt(dmg),color,life:.85,vy:-48});
 burst(e.x,e.y-charH*.32,color,crit?16:7);
 if(e.hp<=0){
  const reward=e.boss?350:45+wave*4;coins+=reward;xp+=e.boss?90:18;
  floaters.push({x:e.x,y:e.y-charH*.92,text:'+'+reward+' 🪙',color:'#fde68a',life:1.1,vy:-35});
  burst(e.x,e.y-charH*.32,e.color,34);
  if(e.boss){gems+=120;banner('BOSS KALAH! +120 ◆',1600);shake=10;}
 }
}
function damageHero(h,dmg){
 if(h.dead)return;h.hp-=dmg;h.hurt=.18;
 floaters.push({x:h.x+rand(-15,15)*unit,y:h.y-charH*.72,text:'-'+fmt(dmg),color:'#fca5a5',life:.8,vy:-42});
 if(h.hp<=0){h.hp=0;h.dead=true;banner(h.name+' TUMBANG!',1200);burst(h.x,h.y-charH*.32,'#f8fafc',28);}
}
function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:rand(-150,150),vy:rand(-190,40),life:rand(.35,.85),color,size:rand(3,8)});}


function addEffect(type,x,y,color,opts={}){effects.push({type,x,y,color,life:opts.life||.7,maxLife:opts.life||.7,delay:opts.delay||0,size:opts.size||1,angle:opts.angle||0,target:opts.target||null,sprite:opts.sprite});}
function impactFX(x,y,kind,color,big=false,crit=false){
 const z=big?1.8:(crit?1.35:1);
 addEffect('ring',x,y+28,color,{life:.55,size:z});
 addEffect('burst',x,y,color,{life:.55,size:z});
 if(kind==='fire'){addEffect('pillar',x,y+35,'#f97316',{life:.8,size:z});addEffect('flames',x,y,color,{life:.75,size:z});}
 if(kind==='ice'){addEffect('iceSpikes',x,y+38,'#7dd3fc',{life:.9,size:z});addEffect('snow',x,y,'#e0f2fe',{life:.8,size:z});}
 if(kind==='dagger'||kind==='slash'){addEffect('slashX',x,y,color,{life:.45,size:z});addEffect('afterimage',x,y,color,{life:.5,size:z});}
 if(kind==='leaf'){addEffect('tornado',x,y+35,'#4ade80',{life:.95,size:z});addEffect('leaves',x,y,'#86efac',{life:.9,size:z});}
 if(kind==='dark'){addEffect('darkPillar',x,y+38,'#7c3aed',{life:1,size:z});addEffect('slashX',x,y,'#ef4444',{life:.6,size:z});shake=Math.max(shake,7);}
 if(crit){flash=Math.max(flash,.16);shake=Math.max(shake,4);}
 burst(x,y,color,big?42:(crit?26:16));
}
function castFX(from,kind,color,big=false){
 const dir=from.id!==undefined?1:-1;
 addEffect('castRing',from.x,from.y+4,color,{life:big?1:.65,size:big?1.7:1});
 addEffect('aura',from.x,from.y-charH*.4,color,{life:big?.9:.55,size:big?1.7:1});
 addEffect('muzzle',from.x+dir*48*unit,from.y-charH*.52,color,{life:.38,size:big?1.8:1,angle:dir>0?0:Math.PI});
 if(big)flash=Math.max(flash,.12);
}
function shoot(from,target,dmg,color,kind,crit=false,effect=null,big=false){
 castFX(from,kind,color,big);projectiles.push({x:from.x+(from.id!==undefined?42:-42)*unit,y:from.y-charH*.52,target,dmg,color,kind,crit,effect,big,speed:big?500:650,fromHero:from.id!==undefined,trail:[],spin:rand(0,6)});
 burst(from.x+(from.id!==undefined?42:-42)*unit,from.y-charH*.52,color,big?22:8);
}
function useSkill(h){
 if(h.dead||h.skill<100||paused)return false;
 h.skill=0;h.attackAnim=.45;
 const skill=SKILLS[h.skillId];if(h.skillId==='ledakan-bara'){banner(skill.icon+' '+skill.name.toUpperCase()+'!',900);shake=9;enemies.slice().forEach((e,i)=>{addEffect('meteor',e.x,e.y-charH*.38,skill.color,{life:.95,delay:i*.09,size:1.5});shoot(h,e,h.atk*skill.multiplier,skill.color,skill.kind,true,null,true);});}
 if(h.skillId==='gelombang-beku'){banner(skill.icon+' '+skill.name.toUpperCase()+'!',900);addEffect('beam',h.x+45*unit,h.y-charH*.52,'#7dd3fc',{life:.8,size:1.6,target:nearestEnemy(h.x,h.y)});enemies.slice().forEach((e,i)=>{addEffect('iceSpikes',e.x,e.y+38,'#7dd3fc',{life:1.05,delay:i*.07,size:1.45});shoot(h,e,h.atk*skill.multiplier,skill.color,skill.kind,false,skill.effect,true);});}
 if(h.skillId==='tebasan-bayang'){banner(skill.icon+' '+skill.name.toUpperCase()+'!',900);addEffect('clone',h.x,h.y,skill.color,{life:.85,size:1.25,sprite:h.characterId});enemies.filter(e=>e.hp>0).sort((a,b)=>b.hp-a.hp).slice(0,skill.targets).forEach((e,i)=>{addEffect('slashX',e.x,e.y-charH*.38,'#c4b5fd',{life:.65,delay:i*.1,size:1.7});shoot(h,e,h.atk*skill.multiplier,skill.color,skill.kind,true,null,true);});}
 if(h.skillId==='pukulan-rimba'){banner(skill.icon+' '+skill.name.toUpperCase()+'!',900);aliveHeroes().forEach(a=>{a.hp=Math.min(a.maxHp,a.hp+a.maxHp*skill.healRatio);floaters.push({x:a.x,y:a.y-charH*.85,text:'+HP',color:'#86efac',life:1,vy:-35});addEffect('healBeam',a.x,a.y+35,skill.color,{life:1,size:1.25});burst(a.x,a.y-charH*.38,skill.color,18);});const e=nearestEnemy(h.x,h.y);if(e)shoot(h,e,h.atk*skill.multiplier,skill.color,skill.kind,false,null,true);}
 if(!['ledakan-bara','gelombang-beku','tebasan-bayang','pukulan-rimba'].includes(h.skillId)){
  banner(skill.icon+' '+skill.name.toUpperCase()+'!',950);shake=Math.max(shake,6);
  if(skill.healRatio)aliveHeroes().forEach(a=>{a.hp=Math.min(a.maxHp,a.hp+a.maxHp*skill.healRatio);floaters.push({x:a.x,y:a.y-charH*.85,text:'+HP',color:'#86efac',life:1,vy:-35});addEffect('healBeam',a.x,a.y+35,skill.color,{life:1,size:1.2});});
  let targets=enemies.filter(e=>e.hp>0);
  if(skill.targets!=='all')targets=targets.sort((a,b)=>b.hp-a.hp).slice(0,skill.targets||1);
  targets.forEach((e,i)=>{addEffect(skill.kind==='ice'?'iceSpikes':skill.kind==='dark'?'darkPillar':skill.kind==='leaf'?'tornado':'slashX',e.x,e.y-charH*.35,skill.color,{life:.9,delay:i*.07,size:1.45});shoot(h,e,h.atk*skill.multiplier,skill.color,skill.kind,skill.targets!== 'all',skill.effect||null,true);});
 }
 updateCards();return true;
}

function update(dt){
 time+=dt;
 if(shake>0)shake=Math.max(0,shake-dt*28);flash=Math.max(0,flash-dt);
 for(const e of effects){if(e.delay>0)e.delay-=dt;else e.life-=dt;}effects=effects.filter(e=>e.life>0);
 if(between>0){between-=dt;if(between<=0)spawnWave();}
 const hs=aliveHeroes();
 if(!paused&&between<=0){
  for(const h of heroes){
   if(h.dead)continue;
   h.cool-=dt;h.skill=clamp(h.skill+dt*11,0,100);h.attackAnim=Math.max(0,h.attackAnim-dt);h.hurt=Math.max(0,h.hurt-dt);
   h.x=h.homeX;h.y=h.homeY;
   const target=nearestEnemy(h.x,h.y);
   if(target&&h.cool<=0){
    h.cool=h.rate;h.attackAnim=.28;
    const crit=Math.random()<.16,dmg=h.atk*rand(.88,1.14)*(crit?1.8:1);
    shoot(h,target,dmg,h.color,SKILLS[h.skillId].kind,crit);
   }
   if(auto&&h.skill>=100)useSkill(h);
  }
  for(const e of enemies){
   if(e.hp<=0)continue;
   e.cool-=dt;e.attackAnim=Math.max(0,e.attackAnim-dt);e.hurt=Math.max(0,e.hurt-dt);e.slow=Math.max(0,e.slow-dt);
   e.x=e.homeX;e.y=e.homeY;
   const targets=aliveHeroes();if(!targets.length)break;
   const target=targets[Math.floor(Math.random()*targets.length)];
   if(e.cool<=0){e.cool=e.rate*(e.slow>0?1.7:1);e.attackAnim=.3;shoot(e,target,e.atk*rand(.85,1.15),e.color,e.boss?'dark':(e.cat?'ice':'slash'),false,null,e.boss);}
  }
  drawEffects('air');
 for(const p of projectiles){
   if(!p.target||p.target.hp<=0||p.target.dead){p.life=0;continue;}
   const dx=p.target.x-p.x,dy=(p.target.y-charH*.42)-p.y,d=Math.hypot(dx,dy)||1;
   p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>14)p.trail.pop();p.x+=dx/d*p.speed*dt;p.y+=dy/d*p.speed*dt;p.angle=Math.atan2(dy,dx);p.spin+=dt*18;
   particles.push({x:p.x+rand(-8,8),y:p.y+rand(-8,8),vx:rand(-45,45),vy:rand(-45,45),life:.34,color:p.color,size:p.big?8:6});
   if(d<28){
    impactFX(p.target.x,p.target.y-charH*.42,p.kind,p.color,p.big,p.crit);
    if(p.fromHero){if(p.effect==='slow')p.target.slow=3;damageEnemy(p.target,p.dmg,p.color,p.crit);}
    else damageHero(p.target,p.dmg);
    p.life=0;
   }
  }
  projectiles=projectiles.filter(p=>p.life!==0);
  enemies=enemies.filter(e=>e.hp>0);
  if(enemies.length===0&&aliveHeroes().length){
   const reward=80+wave*18;coins+=reward;xp+=45+wave*3;
   if(wave%5===0)diamonds+=25;
   banner('WAVE '+wave+' MENANG! +'+reward+' 🪙',1450);
   wave++;best=Math.max(best,wave);between=1.7;
   heroes.forEach(h=>{if(!h.dead)h.hp=Math.min(h.maxHp,h.hp+h.maxHp*.12);h.x=h.homeX;h.y=h.homeY;});
   levelCheck();persist();updateUI();
  }
  if(!aliveHeroes().length){
   banner('TIM KALAH — BANGKIT LAGI!',1800);
   heroes.forEach(h=>{h.dead=false;h.hp=h.maxHp;h.skill=35;h.x=h.homeX;h.y=h.homeY;});
   wave=Math.max(1,wave-1);between=1.8;persist();updateUI();
  }
 }
 for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;}
 particles=particles.filter(p=>p.life>0);
 for(const f of floaters){f.life-=dt;f.y+=f.vy*dt;}
 floaters=floaters.filter(f=>f.life>0);
}

function levelCheck(){
 while(xp>=xpNeed){xp-=xpNeed;playerLv++;xpNeed=Math.floor(xpNeed*1.12);gems+=100;banner('LEVEL UP! Lv '+playerLv,1500);}
}

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function drawBackground(){
 if(backgroundImage.complete&&backgroundImage.naturalWidth){
  const scale=Math.max(W/backgroundImage.naturalWidth,H/backgroundImage.naturalHeight);
  const w=backgroundImage.naturalWidth*scale,h=backgroundImage.naturalHeight*scale;
  const x=(W-w)/2,y=portrait?(H-h)*.18:(H-h)/2;
  ctx.imageSmoothingEnabled=true;ctx.drawImage(backgroundImage,x,y,w,h);ctx.imageSmoothingEnabled=false;
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'rgba(5,8,28,.18)');shade.addColorStop(.58,'rgba(5,8,28,0)');shade.addColorStop(1,'rgba(20,8,4,.20)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  return;
 }
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#101a3d');g.addColorStop(.62,'#33204a');g.addColorStop(1,'#5b2a1c');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawCharacter(x,y,opt){
 const s=opt.scale||1,dir=opt.dir||1,bob=Math.sin(time*7+(opt.phase||0))*3;
 const lunge=(opt.attackAnim>0?Math.sin(opt.attackAnim/.3*Math.PI)*18*dir:0);
 x+=lunge;y+=bob;
 ctx.save();ctx.translate(x,y);ctx.scale(dir*s,s);
 // shadow
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,8,42,11,0,0,Math.PI*2);ctx.fill();
 if(opt.boss){ctx.strokeStyle='rgba(239,68,68,.75)';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,-62,72+Math.sin(time*6)*5,0,Math.PI*2);ctx.stroke();}
 if(opt.cat){
  rect(-34,-58,68,42,opt.cloth);rect(-28,-92,56,48,opt.skin);
  ctx.fillStyle=opt.hair;ctx.beginPath();ctx.moveTo(-28,-88);ctx.lineTo(-18,-116);ctx.lineTo(-4,-90);ctx.moveTo(28,-88);ctx.lineTo(18,-116);ctx.lineTo(4,-90);ctx.fill();
  rect(-17,-72,8,12,'#111827');rect(10,-72,8,12,'#111827');rect(-5,-54,10,5,'#ec4899');
  rect(-30,-16,18,18,opt.cloth);rect(14,-16,18,18,opt.cloth);
 }else{
  // legs
  rect(-24,-42,19,42,opt.cloth);rect(7,-42,19,42,opt.cloth);
  rect(-28,-5,26,9,'#111827');rect(5,-5,26,9,'#111827');
  // body
  rect(-31,-91,62,55,opt.cloth);rect(-31,-91,62,12,opt.color);rect(-7,-91,14,55,'rgba(255,255,255,.18)');
  // arms
  const armSwing=opt.attackAnim>0?-18:Math.sin(time*7+(opt.phase||0))*5;
  ctx.save();ctx.translate(-31,-82);ctx.rotate((18+armSwing)*Math.PI/180);rect(-10,0,19,48,opt.skin);rect(-12,-4,23,24,opt.color);ctx.restore();
  ctx.save();ctx.translate(31,-82);ctx.rotate((-28-armSwing)*Math.PI/180);rect(-9,0,19,48,opt.skin);rect(-11,-4,23,24,opt.color);
  // weapon in front hand
  if(opt.weapon==='sword'){ctx.rotate(-.7);rect(4,38,8,58,'#e5e7eb');rect(-2,34,20,8,'#f59e0b');}
  if(opt.weapon==='staff'){rect(7,12,7,92,'#92400e');ctx.fillStyle=opt.color;ctx.beginPath();ctx.arc(11,5,15,0,Math.PI*2);ctx.fill();}
  if(opt.weapon==='dagger'){ctx.rotate(-.8);rect(5,38,7,38,'#e5e7eb');}
  ctx.restore();
  // head + hair
  rect(-27,-137,54,50,opt.skin);
  rect(-31,-143,62,24,opt.hair);rect(-34,-128,13,48,opt.hair);rect(22,-128,13,42,opt.hair);
  for(let i=0;i<5;i++){ctx.fillStyle=opt.hair;ctx.beginPath();ctx.moveTo(-28+i*14,-140);ctx.lineTo(-20+i*14,-162-(i%2)*9);ctx.lineTo(-9+i*14,-140);ctx.fill();}
  if(opt.hat){rect(-42,-148,84,12,'#f59e0b');rect(-25,-174,50,30,'#fbbf24');rect(-25,-151,50,8,'#dc2626');}
  rect(-16,-112,8,13,'#111827');rect(10,-112,8,13,'#111827');rect(-7,-94,16,5,'#7f1d1d');
  if(opt.boss){rect(-38,-158,16,42,'#111827');rect(24,-158,16,42,'#111827');}
 }
 if(opt.hurt>0){ctx.globalAlpha=.45;rect(-42,-150,84,150,'#fff');ctx.globalAlpha=1;}
 ctx.restore();
}
const spriteBoundsCache=new WeakMap();
function spriteBounds(img){
 if(spriteBoundsCache.has(img))return spriteBoundsCache.get(img);
 let b={x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
 try{
  const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const d=g.getImageData(0,0,c.width,c.height).data;let minX=c.width,minY=c.height,maxX=-1,maxY=-1;
  for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++){if(d[(yy*c.width+xx)*4+3]>12){if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;if(yy<minY)minY=yy;if(yy>maxY)maxY=yy;}}
  if(maxX>=minX&&maxY>=minY)b={x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
 }catch(e){}
 spriteBoundsCache.set(img,b);return b;
}
function drawSprite(index,x,y,height,dir,attackAnim,hurt,phase=0,imgOverride=null,awaken=false){
 const img=imgOverride||spriteImages[index];
 if(!img||!img.complete||!img.naturalWidth)return false;
 const b=spriteBounds(img);
 const lunge=attackAnim>0?Math.sin(attackAnim/.3*Math.PI)*8*unit*dir:0;
 const w=height*b.w/b.h;
 const cast=attackAnim>0?Math.sin(attackAnim/.3*Math.PI):0;ctx.save();ctx.translate(x+lunge,y);ctx.scale(1+cast*.05,1-cast*.03);
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(0,3*unit,w*.36,10*unit,0,0,Math.PI*2);ctx.fill();
 if(awaken){ctx.strokeStyle='rgba(250,204,21,.9)';ctx.lineWidth=3*unit;ctx.beginPath();ctx.ellipse(0,2*unit,w*.44,13*unit,0,0,Math.PI*2);ctx.stroke();}
 if(hurt>0)ctx.filter='brightness(2.2) saturate(.35)';else if(cast>.15)ctx.filter='drop-shadow(0 0 10px rgba(255,220,120,.9))';
 ctx.drawImage(img,b.x,b.y,b.w,b.h,-w/2,-height,w,height);
 ctx.restore();return true;
}
function hpBar(x,y,w,hp,max,color){
 rect(x-w/2-2,y-2,w+4,11*unit,'#111827');rect(x-w/2,y,w*clamp(hp/max,0,1),7*unit,color);
 ctx.fillStyle='#fff';ctx.font='bold '+Math.max(9,11*unit)+'px Arial';ctx.textAlign='center';ctx.fillText(fmt(Math.max(0,hp)),x,y-5*unit);
}

function drawEffects(layer){
 for(const e of effects){
  if(e.delay>0)continue;
  const ground=['castRing','ring','pillar','darkPillar','iceSpikes','tornado','healBeam'].includes(e.type);
  if((layer==='ground')!==ground)continue;
  const t=1-e.life/e.maxLife,a=clamp(e.life/e.maxLife,0,1),z=Math.min(e.size,1.15);
  ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=a;if(e.type!=='beam')ctx.scale(fxScale,fxScale);
  if(e.type==='castRing'||e.type==='ring'){
   const rx=(e.type==='castRing'?52:34)*(0.45+t*.85)*z,ry=rx*.28;
   ctx.strokeStyle=e.color;ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,rx*.72,ry*.72,0,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<8;i++){const ang=time*5+i*Math.PI/4;rect(Math.cos(ang)*rx-4,Math.sin(ang)*ry-4,8,8,e.color);}
  }else if(e.type==='aura'){
   ctx.strokeStyle=e.color;ctx.lineWidth=5;
   for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,42-i*38-t*18,(48-i*7)*z,(18-i*2)*z,0,0,Math.PI*2);ctx.stroke();}
   for(let i=0;i<10;i++){const ang=i*2.4+time*7;rect(Math.cos(ang)*48*z-4,Math.sin(ang)*58*z-4,8,8,i%2?'#fff':e.color);}
  }else if(e.type==='muzzle'||e.type==='burst'){
   ctx.rotate(e.angle);ctx.fillStyle=e.color;const r=(18+t*38)*z;
   for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r,-7*z);ctx.lineTo(r*.72,0);ctx.lineTo(r,7*z);ctx.closePath();ctx.fill();ctx.restore();}
   ctx.fillStyle='#fff';ctx.fillRect(-9*z,-9*z,18*z,18*z);
  }else if(e.type==='pillar'||e.type==='darkPillar'||e.type==='healBeam'){
   const h=(120+Math.sin(t*Math.PI)*95)*z,w=(34+Math.sin(t*Math.PI)*24)*z;
   const grad=ctx.createLinearGradient(0,0,0,-h);grad.addColorStop(0,e.color);grad.addColorStop(.65,'#fff');grad.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-w*.35,-h);ctx.lineTo(0,-h-28*z);ctx.lineTo(w*.35,-h);ctx.lineTo(w,0);ctx.closePath();ctx.fill();
   for(let i=0;i<12;i++)rect(rand(-w,w),-rand(0,h),7,7,i%2?'#fff':e.color);
  }else if(e.type==='flames'||e.type==='snow'||e.type==='leaves'){
   for(let i=0;i<18;i++){const ang=i*2.399,dist=(18+t*72)*z,xx=Math.cos(ang)*dist,yy=Math.sin(ang)*dist*.65-t*45*z;
    ctx.fillStyle=i%3?'#fff':e.color;
    if(e.type==='leaves'){ctx.save();ctx.translate(xx,yy);ctx.rotate(ang+time*8);ctx.fillRect(-11*z,-4*z,22*z,8*z);ctx.restore();}
    else ctx.fillRect(xx-5*z,yy-5*z,10*z,10*z);}
  }else if(e.type==='iceSpikes'){
   for(let i=-2;i<=2;i++){const h=(58-Math.abs(i)*10)*(0.35+t*.85)*z,w=17*z,x=i*24*z;
    ctx.fillStyle=i%2?'#bae6fd':'#38bdf8';ctx.beginPath();ctx.moveTo(x-w,0);ctx.lineTo(x,-h);ctx.lineTo(x+w,0);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x-4*z,0);ctx.lineTo(x,-h);ctx.lineTo(x+5*z,0);ctx.closePath();ctx.fill();}
  }else if(e.type==='slashX'){
   ctx.rotate(-.65+t*.25);ctx.lineCap='round';
   for(const off of[-24,24]){ctx.strokeStyle=e.color;ctx.lineWidth=17*z;ctx.beginPath();ctx.moveTo(-62*z,off*z);ctx.quadraticCurveTo(0,(off-28)*z,68*z,(off-8)*z);ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=6*z;ctx.beginPath();ctx.moveTo(-58*z,off*z);ctx.quadraticCurveTo(0,(off-28)*z,64*z,(off-8)*z);ctx.stroke();}
  }else if(e.type==='afterimage'||e.type==='clone'){
   ctx.globalAlpha=a*.42;ctx.fillStyle=e.color;
   for(const off of[-42,42]){ctx.beginPath();ctx.ellipse(off*z,-62*z,34*z,68*z,0,0,Math.PI*2);ctx.fill();}
   if(e.type==='clone'&&heroNormalImages[e.sprite]?.complete){const img=heroNormalImages[e.sprite],h=158*z,w=h*img.naturalWidth/img.naturalHeight;ctx.globalAlpha=a*.38;ctx.drawImage(img,-w/2-48*z,-h,w,h);ctx.drawImage(img,-w/2+48*z,-h,w,h);}
  }else if(e.type==='tornado'){
   for(let i=0;i<7;i++){const yy=-i*22*z,rx=(58-i*5)*z*(0.65+t*.45);ctx.strokeStyle=i%2?'#bbf7d0':e.color;ctx.lineWidth=8*z;ctx.beginPath();ctx.ellipse(Math.sin(time*12+i)*10,yy,rx,15*z,0,0,Math.PI*2);ctx.stroke();}
  }else if(e.type==='meteor'){
   const xx=-190*(1-t),yy=-230*(1-t);ctx.strokeStyle='#fdba74';ctx.lineWidth=13*z;ctx.beginPath();ctx.moveTo(xx-90,yy-105);ctx.lineTo(xx,yy);ctx.stroke();
   ctx.fillStyle='#f97316';ctx.beginPath();ctx.arc(xx,yy,17*z,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(xx,yy,8*z,0,Math.PI*2);ctx.fill();
   if(t>.82)addEffect('ring',e.x,e.y+82,'#f97316',{life:.35,size:1.3});
  }else if(e.type==='beam'&&e.target){
   const dx=e.target.x-e.x,dy=(e.target.y-charH*.42)-e.y;ctx.strokeStyle=e.color;ctx.lineWidth=8*z*a;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke();
   ctx.strokeStyle='#fff';ctx.lineWidth=3*z*a;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke();
  }
  ctx.restore();
 }
}
function draw(){
 const dpr=Number(canvas.dataset.dpr||1);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;
 ctx.save();
 if(shake)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 drawBackground();
 drawEffects('ground');
 const units=[
  ...heroes.map(h=>({kind:'hero',o:h,y:h.y})),
  ...enemies.map(e=>({kind:'enemy',o:e,y:e.y}))
 ].sort((a,b)=>a.y-b.y);
 for(const u of units){
  const o=u.o;
  if(u.kind==='hero'){
   if(o.dead)ctx.globalAlpha=.55;
   if(!drawSprite(o.id,o.x,o.y,charH,1,o.attackAnim,o.hurt,o.id*1.7,o.displayAwaken?heroAwakenImages[o.characterId]:heroNormalImages[o.characterId],o.displayAwaken))drawCharacter(o.x,o.y,{...o,dir:1,phase:o.id*1.7,hat:o.id===0,scale:charH/158});
   ctx.globalAlpha=1;hpBar(o.x,o.y-charH-10*unit,74*unit,o.hp,o.maxHp,'#22c55e');
  }else{
   const spriteH=o.boss?charH*1.45:(o.cat?charH*.75:charH*.95);
   if(!drawSprite(o.sprite,o.x,o.y,spriteH,-1,o.attackAnim,o.hurt,o.x*.01))drawCharacter(o.x,o.y,{...o,dir:-1,phase:o.x*.01,weapon:'sword',scale:spriteH/158});
   hpBar(o.x,o.y-spriteH-10*unit,(o.boss?130:74)*unit,o.hp,o.maxHp,o.boss?'#ef4444':'#f97316');
   if(o.boss){ctx.fillStyle='#fecaca';ctx.font='900 '+Math.max(12,17*unit)+'px Arial';ctx.textAlign='center';ctx.fillText(o.name,o.x,o.y-spriteH-28*unit);}
  }
 }
 drawEffects('air');
 for(const p of projectiles){
  p.trail.forEach((tp,i)=>{ctx.globalAlpha=(1-i/p.trail.length)*.55;ctx.fillStyle=p.color;const ts=(p.big?20:14)*unit*(1-i/(p.trail.length+3));ctx.fillRect(tp.x-ts/2,tp.y-ts/2,ts,ts);});ctx.globalAlpha=1;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);const z=(p.big?1.25:.9)*unit;ctx.scale(z,z);
  ctx.fillStyle=p.color;
  if(p.kind==='dagger'||p.kind==='slash'||p.kind==='dark'){ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-14,-7);ctx.lineTo(-6,0);ctx.lineTo(-14,7);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-2,-2,16,4);}
  else if(p.kind==='leaf'){ctx.beginPath();ctx.moveTo(20,0);ctx.quadraticCurveTo(0,-18,-20,0);ctx.quadraticCurveTo(0,18,20,0);ctx.fill();ctx.strokeStyle='#14532d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-17,0);ctx.lineTo(18,0);ctx.stroke();}
  else{ctx.fillRect(-13,-13,26,26);ctx.fillRect(-18,-7,36,14);ctx.fillRect(-7,-18,14,36);ctx.fillStyle='#fff';ctx.fillRect(-6,-6,12,12);}
  ctx.restore();
 }
 for(const p of particles){ctx.globalAlpha=clamp(p.life*1.6,0,1);rect(p.x,p.y,p.size*unit,p.size*unit,p.color);}
 ctx.globalAlpha=1;
 ctx.textAlign='center';
 for(const f of floaters){ctx.globalAlpha=clamp(f.life*1.5,0,1);ctx.font='900 '+Math.max(14,22*unit)+'px Arial Black,Arial';ctx.lineWidth=5*unit;ctx.strokeStyle='#000';ctx.strokeText(f.text,f.x,f.y);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);}
 ctx.globalAlpha=1;
 if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash*1.7})`;ctx.fillRect(0,0,W,H);}
 if(paused){ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';ctx.font='900 '+clamp(W*.09,34,72)+'px Arial Black,Arial';ctx.textAlign='center';ctx.fillText('PAUSED',W/2,H/2);}
 ctx.restore();
}

function buildCards(){
 const wrap=$('cards');wrap.innerHTML='';
 heroes.forEach(h=>{
  const b=document.createElement('button');b.className='card';b.id='card'+h.id;
  b.innerHTML=`<div class="portrait ${h.displayAwaken?'awaken':''}"><img alt="${h.name}" src="${h.displayAwaken?h.assetAwaken:h.assetNormal}"></div>
   <div class="hero-name">${h.element} ${h.name}<span class="hero-lv">Lv${h.lv}</span></div>
   <div class="hero-role">${ROLES[h.role].icon} ${ROLES[h.role].name}${h.subRole?' / '+ROLES[h.subRole].name:''} • ${h.displayAwaken?'✦ AWAKEN':'NORMAL'}</div>
   <div class="stars" style="color:${rarityOf(h.stars).color}">${'★'.repeat(h.stars)}${'☆'.repeat(7-h.stars)} ${rarityOf(h.stars).name}</div>
   <div class="hpbar"><div class="hpfill"></div><div class="bartext"></div></div>
   <div class="skillbar"><div class="skillfill"></div><div class="bartext"></div></div>
   <div class="skilltext"></div>`;
  b.onclick=()=>{if(!useSkill(h))toast(SKILLS[h.skillId].name+' belum siap — '+Math.floor(h.skill)+'%');};
  wrap.appendChild(b);
 });
 updateCards();
}
function updateCards(){
 heroes.forEach(h=>{
  const c=$('card'+h.id);if(!c)return;
  c.classList.toggle('ready',h.skill>=100&&!h.dead);c.classList.toggle('dead',h.dead);
  c.querySelector('.hpfill').style.width=clamp(h.hp/h.maxHp*100,0,100)+'%';
  c.querySelectorAll('.bartext')[0].textContent=fmt(Math.max(0,h.hp))+' / '+fmt(h.maxHp);
  c.querySelector('.skillfill').style.width=clamp(h.skill,0,100)+'%';
  c.querySelectorAll('.bartext')[1].textContent=h.skill>=100?'READY!':Math.floor(h.skill)+'%';
  c.querySelector('.skilltext').textContent='✦ '+SKILLS[h.skillId].name;
 });
}
function updateUI(){
 $('waveNum').textContent=wave;$('bestWave').textContent=best;
 $('bossText').textContent=wave%5===0?'BOSS NOW!':'BOSS IN '+(5-wave%5);
 $('gems').textContent=fmt(gems);const coinsTop=$('coinsTop');if(coinsTop)coinsTop.textContent=fmt(coins);
 $('playerLv').textContent=playerLv;$('xpText').textContent=fmt(xp)+' / '+fmt(xpNeed)+' XP';
 $('xpFill').style.width=clamp(xp/xpNeed*100,0,100)+'%';
 $('power').textContent=fmt(heroes.reduce((s,h)=>s+h.atk*8+h.maxHp*.35,0));
 $('summonBtn').innerHTML='<span class="crystal" aria-hidden="true"></span><br>SUMMON<small>'+SUMMON_BANNER.cost+' ◆ • PITY '+pity+'/'+SUMMON_BANNER.hardPity+'</small>';
 updateCards();
}

$('fullBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen({navigationUI:'hide'});try{screen.orientation?.unlock?.();}catch{}}queueResizeCanvas();}catch(e){toast('Browser ini belum mengizinkan layar penuh');}};
$('pauseBtn').onclick=()=>{paused=!paused;$('pauseBtn').textContent=paused?'▶ LANJUT':'❚❚  PAUSE';};
$('speedBtn').onclick=()=>{speed=speed===1?2:speed===2?3:1;$('speedBtn').innerHTML='≫&nbsp; '+speed+'×';toast('Kecepatan '+speed+'×');};
$('autoBtn').onclick=()=>{auto=!auto;$('autoBtn').classList.toggle('off',!auto);toast(auto?'AUTO skill menyala':'AUTO skill mati — klik kartu hero untuk skill');};
$('plusBtn').onclick=()=>{gems+=50;toast('+50 ◆ bonus CEO');updateUI();persist();};
$('summonBtn').onclick=()=>{
 if(gems<SUMMON_BANNER.cost){toast('◆ kurang. Menangkan wave / boss untuk dapat ◆');return;}
 gems-=SUMMON_BANNER.cost;
 const result=performSummon({heroes:roster,banner:SUMMON_BANNER,pity});
 pity=result.pity;totalSummons++;
 const h=roster[result.heroIndex];
 h.lv++;h.atk=Math.floor(h.atk*1.12);h.maxHp=Math.floor(h.maxHp*1.08);
 let starUp=false;
 if(h.stars<7){h.starProgress=(h.starProgress||0)+1;const need=h.stars+1;if(h.starProgress>=need){h.starProgress=0;h.stars++;starUp=true;h.atk=Math.floor(h.atk*1.15);h.maxHp=Math.floor(h.maxHp*1.12);}}
 const active=heroes.find(x=>x.characterId===h.id);
 if(active){active.lv=h.lv;active.atk=h.atk;active.maxHp=h.maxHp;active.stars=h.stars;active.starProgress=h.starProgress;active.hp=h.maxHp;active.skill=100;burst(active.x,active.y-charH*.55,'#fde68a',45);}
 banner((result.guaranteed?'✦ PITY! ':'✦ ')+h.name+' '+h.stars+'★ '+rarityOf(h.stars).name+' Lv'+h.lv+(starUp?' — BINTANG NAIK!':'')+' ✦',1800);
 buildCards();updateUI();persist();
};
function openModal(title,body){$('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modal').classList.add('open');}
$('modalClose').onclick=()=>$('modal').classList.remove('open');
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>{
 const m=b.dataset.menu;
 if(m==='Play'){paused=false;$('pauseBtn').textContent='PAUSE';toast('Pertarungan berjalan!');return;}
 if(m==='Heroes'){
  const slotButtons=teamIds.map((id,i)=>{const h=roster.find(x=>x.id===id);return `<button data-slot="${i}" class="${i===selectedTeamSlot?'selected':''}">Slot ${i+1}: ${h?h.name:id}</button>`;}).join(' ');
  const cards=roster.map(h=>{const inTeam=teamIds.includes(h.id);const img=h.displayAwaken?h.assetAwaken:h.assetNormal;
   return `<div class="roster-card ${inTeam?'in-team':''}"><img src="${img}" alt="${h.name}"><b>${h.no}. ${h.name}</b><span>${h.className} → ${h.awakenName}</span><span>${ROLES[h.role].icon} ${ROLES[h.role].name}${h.subRole?' / '+ROLES[h.subRole].name:''} • ${'★'.repeat(h.stars)} ${rarityOf(h.stars).name}${h.limited?' • LIMITED':''}</span><span>Lv${h.lv} • HP ${fmt(h.maxHp)} • ATK ${h.atk}</span><span>✦ ${SKILLS[h.skillId].name}</span><span>${h.displayAwaken?'✦ AWAKEN':'NORMAL'}${inTeam?' • DI TIM':''}</span><div><button data-team="${h.id}">Masuk Slot ${selectedTeamSlot+1}</button> <button data-awaken="${h.id}">${h.displayAwaken?'Normal':'Awaken'}</button></div></div>`;}).join('');
  openModal('HEROES CEO — 30 KARAKTER',`<p>Pilih slot tim, lalu tekan <b>Masuk Slot</b> pada karakter. Role: ${Object.values(ROLES).map(r=>r.icon+' '+r.name).join(' • ')}<br>Rarity: ${Object.values(RARITY_TIERS).map(r=>'★'.repeat(r.stars)+' '+r.name).join(' • ')}</p><p>${slotButtons}</p><div class="roster-grid">${cards}</div>`);
  document.querySelectorAll('[data-slot]').forEach(btn=>btn.onclick=()=>{selectedTeamSlot=Number(btn.dataset.slot);document.querySelector('[data-menu="Heroes"]').click();});
  document.querySelectorAll('[data-team]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.team;const existing=teamIds.indexOf(id);if(existing>=0&&existing!==selectedTeamSlot){teamIds[existing]=teamIds[selectedTeamSlot];}teamIds[selectedTeamSlot]=id;makeActiveHeroes(true);persist();buildCards();updateUI();document.querySelector('[data-menu="Heroes"]').click();});
  document.querySelectorAll('[data-awaken]').forEach(btn=>btn.onclick=()=>{const h=roster.find(x=>x.id===btn.dataset.awaken);h.displayAwaken=!h.displayAwaken;awakenDisplay[h.id]=h.displayAwaken;makeActiveHeroes(true);persist();buildCards();document.querySelector('[data-menu="Heroes"]').click();});
 }
 else if(m==='Bag')openModal('BAG',`<p>🪙 Koin: <b>${fmt(coins)}</b></p><p>◆ Permata: <b>${fmt(gems)}</b></p><p>💎 Diamond: <b>${fmt(diamonds)}</b></p>`+ITEMS.map(i=>`<p>${i.icon} <b>${i.name}</b> — ${i.description}</p>`).join(''));
 else if(m==='Pets')openModal('PETS','<p>🥚 Telur pet belum menetas.</p><p>Nanti pet bisa membantu hero menyerang dan memberi bonus HP.</p>');
 else if(m==='Guild')openModal('GUILD & RAID','<p>♜ Guild CEO</p><p>Anggota: CEO, Thanatos, Oroboros, wan, Anthares.</p>'+RAIDS.map(r=>`<p>${r.icon} <b>${r.name}</b> — ${r.description}<br>Hadiah: ${r.reward}</p>`).join(''));
 else if(m==='Shop')openModal('SUMMON',`<p>✦ <b>${SUMMON_BANNER.name}</b></p><p>Biaya: ${SUMMON_BANNER.cost} ◆ • Pity: <b>${pity}/${SUMMON_BANNER.hardPity}</b></p><p>Rate: ${Object.values(RARITY_TIERS).map(r=>'★'.repeat(r.stars)+' '+r.name+' '+((SUMMON_BANNER.rates[r.stars]||0)*100)+'%').join(' • ')}</p><p>Karakter limited Divine dijamin saat pity penuh. Duplikat menambah level dan progres bintang sampai 7★ Divine.</p><p>Semua mata uang di versi ini gratis dari bermain. Tidak ada pembelian uang asli.</p>`);
 else openModal('EVENT & STORY',EVENTS.map(e=>`<p>${e.icon} <b>${e.name}</b> — ${e.description}</p>`).join('')+STORY_CHAPTERS.map(c=>`<p>📖 <b>${c.title}</b> — ${c.summary}</p>`).join(''));
});

resizeCanvas();buildCards();updateUI();banner('READY... SET...',1200);
let last=performance.now(),uiTimer=0;
function loop(now){
 const raw=Math.min(.05,(now-last)/1000);last=now;
 if(!paused)update(raw*speed);
 else {particles=[];floaters=floaters.filter(f=>(f.life-=raw)>0);}
 draw();
 uiTimer+=raw;if(uiTimer>.15){uiTimer=0;updateUI();}
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
