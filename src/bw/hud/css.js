// v1.120.27t Bleach-world HUD styles: red / black ink. Every rule is scoped to body.bwOn.bwhOn, so the ninja-world HUD never sees any of it.
import { splat, stroke } from './icons.js';
const B = 'body.bwOn.bwhOn ';
const BRUSH = `'Kaushan Script','Yuji Syuku','Anton','Impact','Futura-CondensedExtraBold','Arial Black',sans-serif`;
const JP = `'Yuji Syuku','Hiragino Mincho ProN','Yu Mincho','Noto Serif JP','IPAMincho','IPAGothic','WenQuanYi Zen Hei',serif`;
export function buildCss() {
  const sp1 = stroke(11, 600, 90, '#8f0d14', 0.92), sp1b = splat(3, 600, 120, 14, '#b3121a', 0.5), sk = stroke(23, 600, 40, '#7a0b11', 0.85), sp2 = splat(5, 360, 200, 22, '#7a0b11', 0.4), sp3 = splat(29, 300, 160, 16, '#8f0d14', 0.35);
  return `
#bwhRoot{position:fixed;inset:0;pointer-events:none;z-index:36;color:#f2ece6;font:13px system-ui,-apple-system,'Segoe UI',sans-serif;display:none;text-shadow:0 1px 2px #000}
${B}#bwhRoot{display:block}
${B}#bwHud .bwChip,${B}#bwHud .bwBtns,${B}#bwMini,${B}#bwBanner,${B}#srHud,${B}#srBar,${B}#srTrack{display:none!important}
${B}#bwHint{bottom:calc(196px + env(safe-area-inset-bottom))}
body.bwOn.bwhOn.bwhQuiet #bwhRoot{opacity:0;transition:opacity .4s}
#bwhRoot button{pointer-events:auto;cursor:pointer;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
#bwhRoot svg{display:block;width:100%;height:100%}
.bwhInk{filter:url(#bwhInk)}
/* top-left buttons */
#bwhLT,#bwhLB,#bwhRT{position:absolute;display:flex;flex-direction:column;gap:10px}
#bwhLT{left:calc(12px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));align-items:flex-start}
#bwhLB{left:calc(12px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));align-items:flex-start}
#bwhRT{right:calc(12px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));align-items:flex-end}
#bwhTop{position:relative;display:flex;gap:6px}
#bwhTop button{width:56px;background:none;border:0;padding:0;display:flex;flex-direction:column;align-items:center;gap:7px}
#bwhTop button i{display:block;width:44px;height:44px;padding:9px;box-sizing:border-box;background:radial-gradient(circle at 50% 40%,#2a0b0d 0%,#0b0607 70%);border:2px solid #8f141a;transform:rotate(45deg) scale(.82);box-shadow:0 0 0 1px #000,0 3px 10px #000a,inset 0 0 10px #000}
#bwhTop button i svg{transform:rotate(-45deg) scale(1.15)}
#bwhTop button:hover i,#bwhTop button:focus-visible i{border-color:#ff3b2f;box-shadow:0 0 12px #e0261d88,0 0 0 1px #000}
#bwhTop button b{font:700 9.5px/1 system-ui;letter-spacing:.12em;text-transform:uppercase;opacity:.9}
/* location banner (top centre) */
#bwhLoc{position:absolute;left:50%;top:calc(4px + env(safe-area-inset-top));transform:translateX(-50%);width:min(560px,46vw);text-align:center;padding:6px 0 10px;background:${sp1} center 62%/100% 64% no-repeat,${sp1b} center/100% 100% no-repeat}
#bwhLoc .in{transition:opacity .45s,transform .45s}#bwhLoc.chg .in{opacity:0;transform:translateY(-10px)}
#bwhLoc .kj{font:900 23px/1.1 ${JP};letter-spacing:.6em;padding-left:.6em;color:#ff4a3d;text-shadow:0 0 6px #000,0 0 2px #000,0 2px 0 #000}
#bwhLoc .tt{font:400 clamp(26px,3.3vw,44px)/1.05 ${BRUSH};letter-spacing:.07em;text-transform:uppercase;color:#f6f1ea;-webkit-text-stroke:1px #5a0a0e;text-shadow:3px 3px 0 #a30f16,0 0 14px #000,0 2px 2px #000;transform:skewX(-6deg);display:inline-block}
#bwhLoc .sb{font:700 10.5px/1.2 system-ui;letter-spacing:.32em;text-transform:uppercase;opacity:.92;margin-top:2px}
#bwhLoc .st{display:block;height:7px;width:72%;margin:3px auto 0;background:linear-gradient(90deg,transparent,#c0141c 12%,#ff3b2f 50%,#c0141c 88%,transparent);clip-path:polygon(0 50%,8% 10%,50% 0,92% 15%,100% 55%,90% 90%,50% 100%,10% 85%)}
body.bwhBoss #bwhLoc{opacity:0}
/* minimap (top right) */
#bwhMap{position:relative;width:184px}
#bwhMap .hd{display:flex;justify-content:space-between;font:700 10px system-ui;letter-spacing:.12em;text-transform:uppercase;margin:0 2px 4px;opacity:.9}
#bwhMap .hd i{font-style:normal;color:#ff6a5f}
#bwhMap .fr{position:relative;width:184px;height:184px;border:3px solid #a3121a;box-shadow:0 0 0 2px #000,0 4px 16px #000c,inset 0 0 18px #000;background:#0b0708}
#bwhMap .fr::before,#bwhMap .fr::after{content:'';position:absolute;width:26px;height:26px;border:3px solid #ff3b2f;pointer-events:none}
#bwhMap .fr::before{left:-7px;top:-7px;border-right:0;border-bottom:0}#bwhMap .fr::after{right:-7px;bottom:-7px;border-left:0;border-top:0}
#bwhMap canvas{width:100%;height:100%;display:block}
#bwhMap .zn{font:800 11px system-ui;letter-spacing:.14em;text-transform:uppercase;text-align:center;margin-top:5px;color:#f2ece6}
#bwhMap .n{position:absolute;top:3px;left:50%;transform:translateX(-50%);font:900 11px system-ui;color:#ff3b2f;text-shadow:0 0 3px #000}
/* current quest (right) */
#bwhQuest{position:relative;width:292px;background:linear-gradient(90deg,#120607d9,#080405e6);border:1px solid #6d0f14;border-right:3px solid #c0141c;box-shadow:0 4px 18px #000b;padding:0 0 8px}
#bwhQuest button.hd{display:flex;align-items:center;gap:8px;width:100%;background:linear-gradient(90deg,#5a0a0e,#22070900);border:0;padding:6px 10px;text-align:left}
#bwhQuest .bang{width:20px;height:20px;flex:none;display:flex;align-items:center;justify-content:center;background:#e0261d;color:#fff;font:900 14px Georgia,serif;transform:rotate(45deg);box-shadow:0 0 8px #e0261d}
#bwhQuest .bang span{transform:rotate(-45deg)}
#bwhQuest .hd b{font:800 12px system-ui;letter-spacing:.2em;text-transform:uppercase;flex:1}#bwhQuest .hd em{font-style:normal;opacity:.7;font-size:11px}
#bwhQuest .bd{padding:6px 12px 0;font-size:12.5px;line-height:1.35;max-height:220px;overflow:hidden}
#bwhQuest .bd b{display:flex;align-items:center;gap:4px;color:#ffb3a8;font-size:13.5px;margin:4px 0 3px;letter-spacing:.02em}
#bwhQuest .bd .tr{opacity:.92;margin-top:3px;padding-left:2px;display:flex;align-items:center;gap:4px}#bwhQuest .bd .tr.d{opacity:.45;text-decoration:line-through}
#bwhQuest .srQx{pointer-events:auto;margin-left:auto;background:#a3121a;color:#fff;border:0;border-radius:3px;padding:1px 6px;font:700 11px system-ui;cursor:pointer;flex:none;min-width:22px;min-height:20px}#bwhQuest .srQx:hover{background:#e0261d}
body.touchUi #bwhQuest .srQx{padding:3px 7px;min-width:26px;min-height:24px;font-size:12px}
#bwhQuest.min .bd{display:none}#bwhQuest .none{opacity:.6;font-style:italic}
/* diamond list (right) */
#bwhSide{position:relative;margin-right:4px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
#bwhSide button{display:flex;align-items:center;gap:10px;background:none;border:0;padding:0}
#bwhSide button b{font:800 10.5px system-ui;letter-spacing:.16em;text-transform:uppercase;opacity:.92}
#bwhSide button i{width:36px;height:36px;padding:7px;box-sizing:border-box;transform:rotate(45deg);background:#0b0607;border:2px solid #a3121a;box-shadow:0 0 0 1px #000,0 2px 8px #000a}
#bwhSide button i svg{transform:rotate(-45deg)}#bwhSide button:hover i{border-color:#ff3b2f}
/* system log (bottom left, above the card) */
#bwhLog{position:relative;width:350px;background:#0a0506b8;border:1px solid #5a0a0e;border-left:3px solid #a3121a}
#bwhLog .tb{display:flex;gap:2px;border-bottom:1px solid #5a0a0e}#bwhLog .tb span{font:800 10px system-ui;letter-spacing:.14em;text-transform:uppercase;padding:4px 10px;background:#5a0a0e;color:#fff}
#bwhLog .ln{padding:4px 9px 6px;font-size:12px;line-height:1.35;min-height:16px}#bwhLog .ln div{opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bwhLog .ln div:not(:last-child){opacity:.55}
#bwhLog .ln div::before{content:'[System] ';color:#ff6a5f;font-weight:700}
/* character card (bottom left) */
#bwhCard{position:relative;box-sizing:border-box;width:372px;display:flex;gap:10px;padding:10px 12px 10px 10px;background:${sp2} right/120% 140% no-repeat,linear-gradient(100deg,#160708f2,#0a0506e6 70%,#0a050680);border:1px solid #6d0f14;border-top:3px solid #c0141c;box-shadow:0 6px 20px #000c}
#bwhCard .pt{width:96px;height:96px;flex:none;border:2px solid #c0141c;box-shadow:0 0 0 2px #000,0 0 14px #a3121a66;overflow:hidden;align-self:center}
#bwhCard .rt{flex:1;min-width:0}
#bwhCard .nm{display:flex;align-items:baseline;gap:8px}#bwhCard .nm b{font:900 18px/1.1 system-ui;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bwhCard .nm i{font:900 14px ${JP};color:#ff3b2f;font-style:normal;letter-spacing:.1em}
#bwhCard .lv{font:700 11.5px system-ui;color:#ffb3a8;margin:2px 0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bwhCard .br{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:2px 6px;margin-top:3px}
#bwhCard .br small{font:800 9px system-ui;letter-spacing:.12em;opacity:.85}
#bwhCard .bar{position:relative;height:12px;background:#000c;border:1px solid #ffffff26;clip-path:polygon(0 0,100% 0,98.5% 100%,0 100%)}
#bwhCard .bar>i{position:absolute;left:0;top:0;bottom:0;transition:width .15s}#bwhCard .bar>em{position:absolute;right:6px;top:-1px;font:700 10px/14px system-ui;font-style:normal;text-shadow:0 0 3px #000,0 0 2px #000}
#bwhCard .hp>i{background:linear-gradient(90deg,#7a0b11,#e0261d 70%,#ff6a5f)}#bwhCard .ra>i{background:linear-gradient(90deg,#123a8a,#3a7aff 70%,#9fe0ff)}
#bwhCard .pz>i{background:linear-gradient(90deg,#3d1e6e,#a26bff 70%,#e3d4ff)}#bwhCard .xp{height:6px}#bwhCard .xp>i{background:linear-gradient(90deg,#8a6a1c,#e8d9a0)}#bwhCard .xp>em{top:-5px}
/* hotbar (bottom centre) */
#bwhBar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(46px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:flex-end}
#bwhBar button{position:relative;width:56px;background:none;border:0;padding:0;display:flex;flex-direction:column;align-items:center;gap:3px}
#bwhBar .ic{position:relative;width:54px;height:54px;padding:7px;box-sizing:border-box;background:radial-gradient(circle at 50% 35%,#2b0d10,#0a0506 75%);border:2px solid #a3121a;box-shadow:0 0 0 1px #000,0 4px 12px #000b,inset 0 0 12px #000;overflow:hidden}
#bwhBar .ic .cd{position:absolute;left:0;right:0;bottom:0;background:#000b;display:flex;align-items:center;justify-content:center;font:800 15px system-ui}
#bwhBar .k{position:absolute;left:-5px;top:-7px;z-index:2;min-width:18px;height:18px;padding:0 3px;box-sizing:border-box;background:#e0261d;color:#fff;font:900 11px/18px system-ui;text-align:center;box-shadow:0 0 0 1px #000}
#bwhBar .nm{font:700 9.5px/1.15 system-ui;letter-spacing:.03em;text-align:center;max-width:64px;height:22px;overflow:hidden;opacity:.92}
#bwhBar button.off .ic{filter:grayscale(.75) brightness(.55)}#bwhBar button.lock .ic::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(45deg,#0000 0 6px,#0007 6px 9px)}
#bwhBar button.lock .k{background:#444}#bwhBar button.shk .ic{border-color:var(--c,#ff3b2f);box-shadow:0 0 12px var(--c,#ff3b2f),0 0 0 1px #000}
#bwhBar button:active .ic,#bwhBar button.hit .ic{transform:scale(.92);border-color:#fff}
/* shikai bar */
#bwhShk{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom));width:min(600px,calc(100vw - 720px));height:32px;display:flex;align-items:center;gap:12px;padding:0 14px;box-sizing:border-box;background:${sk} 6% center/34% 120% no-repeat,linear-gradient(90deg,#0a0506e6,#1a0709f0 50%,#0a0506e6);border:1px solid #6d0f14;border-bottom:3px solid #c0141c}
#bwhShk .ttl{font:400 21px/1 ${BRUSH};letter-spacing:.08em;color:#fff;text-shadow:2px 2px 0 #a30f16,0 0 8px #000;transform:skewX(-6deg)}
#bwhShk .mt{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}#bwhShk .mt small{font:700 9.5px system-ui;letter-spacing:.1em;text-transform:uppercase;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bwhShk .mt .bar{height:5px;background:#000c;border:1px solid #ffffff22}#bwhShk .mt .bar i{display:block;height:100%;background:linear-gradient(90deg,#a3121a,#ff6a5f,#fff)}
#bwhShk .ky{font:800 11px system-ui;white-space:nowrap;opacity:.95}#bwhShk .ky b{display:inline-block;background:#e0261d;padding:1px 6px;margin-right:5px}
#bwhShk.on{border-bottom-color:var(--c,#ff3b2f);box-shadow:0 0 16px var(--c,#ff3b2f)}#bwhShk.no .ttl{opacity:.5}
/* watermark */
#bwhMark{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));text-align:right;opacity:.9}
#bwhMark b{display:block;font:400 54px/0.95 ${BRUSH};letter-spacing:.04em;color:#f6f1ea;-webkit-text-stroke:1px #000;text-shadow:4px 4px 0 #a30f16,0 0 18px #000;transform:skewX(-8deg) rotate(-3deg)}
#bwhMark small{display:block;font:800 10px system-ui;letter-spacing:.5em;color:#ff6a5f;margin-top:2px}
/* panels */
#bwhPanel{position:fixed;inset:0;z-index:60;background:#000a;display:flex;align-items:center;justify-content:center;pointer-events:auto}
#bwhPanel .bx{width:min(560px,92vw);max-height:84vh;overflow:auto;background:${sp2} right top/70% 60% no-repeat,linear-gradient(160deg,#170809,#070304);border:1px solid #6d0f14;border-top:4px solid #c0141c;padding:16px 18px;color:#f2ece6;font:14px system-ui;box-shadow:0 10px 40px #000}
#bwhPanel h2{margin:0 0 10px;font:400 30px/1 ${BRUSH};letter-spacing:.06em;text-transform:uppercase;text-shadow:3px 3px 0 #a30f16}
#bwhPanel h3{font:800 12px system-ui;letter-spacing:.18em;text-transform:uppercase;color:#ff6a5f;margin:14px 0 6px}
#bwhPanel .q{border-left:3px solid #a3121a;padding:6px 10px;margin:6px 0;background:#ffffff08}#bwhPanel .q.d{opacity:.5;border-color:#555}#bwhPanel .q .qh{display:flex;align-items:center;gap:8px}#bwhPanel .q .qh b{flex:1}#bwhPanel .q b{display:block}#bwhPanel .q small{display:block;opacity:.8;margin-top:2px}#bwhPanel .qb{background:#a3121a;color:#fff;border:0;border-radius:3px;padding:4px 9px;font:700 11px system-ui;cursor:pointer}#bwhPanel .qb.go{background:#2d6a4f}
#bwhPanel .row{display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px solid #ffffff12}#bwhPanel .row span:last-child{opacity:.85;text-align:right}
#bwhPanel .x{float:right;position:relative;z-index:3;background:#a3121a;border:0;color:#fff;font:800 13px system-ui;padding:6px 12px;cursor:pointer}
/* mid-size screens */
@media (max-width:1380px){#bwhBar{gap:5px}#bwhBar button{width:47px}#bwhBar .ic{width:45px;height:45px;padding:6px}#bwhBar .nm{font-size:8px;max-width:50px}#bwhCard{width:300px;padding:8px 10px 8px 8px}#bwhCard .pt{width:72px;height:72px}#bwhCard .br{grid-template-columns:54px 1fr}#bwhLog{width:300px}#bwhMark b{font-size:38px}#bwhShk{width:min(560px,calc(100vw - 680px))}#bwhQuest{width:262px}}
@media (max-width:1180px){#bwhLog,#bwhMark{display:none}#bwhBar{left:auto;right:12px;transform:none}#bwhShk{left:auto;right:12px;transform:none;width:min(520px,52vw)}}
@media (max-height:760px){#bwhMark{display:none}#bwhQuest .bd{max-height:130px}#bwhLT,#bwhRT,#bwhLB{gap:7px}#bwhCtl .cr{padding:1px 0;font-size:11.5px}#bwhCtl kbd{line-height:15px}#bwhLog .ln div:not(:last-child){display:none}#bwhMap,#bwhMap .fr{width:160px}#bwhMap .fr{height:160px}}
/* touch / phones: keep the middle clear; the Soul Reaper touch buttons stay the controls */
body.bwOn.bwhOn.touchUi #bwhBar,body.bwOn.bwhOn.touchUi #bwhLog,body.bwOn.bwhOn.touchUi #bwhMark,body.bwOn.bwhOn.touchUi #bwhSide,body.bwOn.bwhOn.touchUi #bwhShk{display:none}
body.touchUi #bwhLT{top:calc(58px + env(safe-area-inset-top));left:calc(8px + env(safe-area-inset-left));gap:8px}body.touchUi #bwhRT{top:calc(58px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));gap:8px}body.touchUi #bwhTop{gap:2px}
body.touchUi #bwhTop button{width:38px}body.touchUi #bwhTop button i{width:34px;height:34px;padding:7px}body.touchUi #bwhTop button b{display:none}
body.touchUi #bwhLoc{width:min(300px,74vw);padding:1px 0 3px;top:calc(2px + env(safe-area-inset-top))}body.touchUi #bwhLoc .kj{font-size:10px;letter-spacing:.4em}body.touchUi #bwhLoc .tt{font-size:19px;-webkit-text-stroke:.5px #5a0a0e;text-shadow:2px 2px 0 #a30f16,0 0 8px #000}body.touchUi #bwhLoc .sb{font-size:7.5px;letter-spacing:.16em;margin-top:0}body.touchUi #bwhLoc .st{height:4px;margin-top:1px}
body.touchUi #bwhMap{width:100px}body.touchUi #bwhMap .fr{width:100px;height:100px;border-width:2px}body.touchUi #bwhMap .hd{display:none}body.touchUi #bwhMap .zn{font-size:9px}
body.touchUi #bwhMap .fr::before,body.touchUi #bwhMap .fr::after{width:14px;height:14px;border-width:2px}
body.touchUi #bwhQuest{width:min(176px,44vw)}body.touchUi #bwhQuest .bd{font-size:10.5px;line-height:1.25;max-height:84px;padding:3px 8px 0}body.touchUi #bwhQuest .bd b{font-size:11px;margin:2px 0}body.touchUi #bwhQuest .bd .tr.d{display:none}body.touchUi #bwhQuest{padding-bottom:5px}body.touchUi #bwhQuest button.hd{padding:4px 8px}body.touchUi #bwhQuest .hd b{font-size:10px}
body.touchUi #bwhCard{width:min(176px,44vw);padding:6px 8px;gap:6px;border-top-width:2px}
body.touchUi #bwhCard .pt{width:40px;height:40px;align-self:flex-start}body.touchUi #bwhCard .nm b{font-size:13px}body.touchUi #bwhCard .nm i{display:none}body.touchUi #bwhCard .lv{font-size:9.5px;margin:1px 0 2px}
body.touchUi #bwhCard .br{grid-template-columns:1fr;gap:1px}body.touchUi #bwhCard .br small,body.touchUi #bwhCard .br .pz,body.touchUi #bwhCard .br .pzl{display:none}body.touchUi #bwhCard .bar{height:8px}body.touchUi #bwhCard .xp{height:4px}body.touchUi #bwhCard .xp>em{display:none}body.touchUi #bwhCard .bar>em{font-size:8px;line-height:9px}
@media (max-height:460px){body.touchUi #bwhQuest .bd{display:none}body.touchUi #bwhCard .xp,body.touchUi #bwhCard .xpl{display:none}}

/* controls card (left, where the mockup's party panel sits: this world is solo) */
#bwhCtl{position:relative;box-sizing:border-box;width:258px;background:linear-gradient(90deg,#120607e0,#08040580);border:1px solid #5a0a0e;border-left:3px solid #c0141c;box-shadow:0 4px 16px #0009}
#bwhCtl button.hd{display:flex;justify-content:space-between;align-items:center;width:100%;background:linear-gradient(90deg,#5a0a0e,#22070900);border:0;padding:5px 10px}
#bwhCtl .hd b{font:800 11.5px system-ui;letter-spacing:.2em;text-transform:uppercase}#bwhCtl .hd em{font:700 10px system-ui;font-style:normal;opacity:.75}
#bwhCtl .bd{padding:4px 8px 7px}#bwhCtl.min .bd{display:none}
#bwhCtl .cr{display:flex;align-items:center;gap:8px;padding:2.5px 0;font-size:12.5px}
#bwhCtl kbd{min-width:30px;padding:1px 5px;box-sizing:border-box;text-align:center;font:800 11.5px/17px system-ui;background:#e0261d;color:#fff;box-shadow:0 0 0 1px #000,inset 0 -2px 0 #7a0b11}
#bwhCtl .cr span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bwhCtl .cr i{font-style:normal;font-size:10px;opacity:.75;white-space:nowrap}
#bwhCtl .cr.lk{opacity:.5}#bwhCtl .cr.lk kbd{background:#3a3a3a;box-shadow:0 0 0 1px #000}
#bwhTq{display:none}
body.bwOn.bwhOn.touchUi #bwhCtl{display:none}
body.touchUi #bwhTq{display:flex;position:relative;flex-direction:column;gap:6px}
body.touchUi #bwhTq button{width:62px;height:40px;border:1px solid #6d0f14;border-left:3px solid #e0261d;background:#0a0506d9;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;touch-action:manipulation}
body.touchUi #bwhTq button b{font:800 11px system-ui;letter-spacing:.06em;text-transform:uppercase}body.touchUi #bwhTq button small{font-size:9px;opacity:.8}
body.touchUi #bwhTq button.lk{opacity:.5;border-left-color:#555}
/* ===== the Bleach menu theme: body.bwTheme (set while in the Bleach world, removed on the way out). Same menus and buttons, a Soul Society skin.
   Other Bleach UI can use the class and these vars: --bw-ink --bw-ink2 --bw-red --bw-red-hi --bw-red-lo --bw-line --bw-paper --bw-gold --bw-brush --bw-jp, and .bwhInk (brush edge filter). */
body.bwTheme{--bw-ink:#0a0506;--bw-ink2:#170809;--bw-red:#c0141c;--bw-red-hi:#ff3b2f;--bw-red-lo:#5a0a0e;--bw-line:#6d0f14;--bw-paper:#f2ece6;--bw-gold:#e8d9a0;--bw-brush:${BRUSH};--bw-jp:${JP}}
body.bwTheme .modal,body.bwTheme .bwPanel,body.bwTheme #bwhPanel{background:radial-gradient(circle at 50% 30%,rgba(70,4,10,.45),rgba(0,0,0,.84))}
body.bwTheme .card,body.bwTheme .bwBox{background:${sp2} right top/70% 50% no-repeat,linear-gradient(160deg,#170809f8,#070304f8);border:1px solid var(--bw-line);border-top:4px solid var(--bw-red);border-radius:2px;box-shadow:0 0 0 1px #000,0 24px 70px #000d}
body.bwTheme .card header{background:linear-gradient(90deg,var(--bw-red-lo),transparent 75%);border-bottom:1px solid var(--bw-line)}
body.bwTheme .card header h2,body.bwTheme .bwBox h2{font:400 27px/1.05 var(--bw-brush);letter-spacing:.06em;text-transform:uppercase;color:var(--bw-paper);text-shadow:3px 3px 0 #a30f16,0 0 10px #000;filter:url(#bwhInk);margin:0 0 12px}
body.bwTheme .card header h2{margin:0}body.bwTheme .card header h2::before{display:none}
body.bwTheme .btn,body.bwTheme .bwBox button,body.bwTheme #bwHud button{border-radius:2px;background:linear-gradient(180deg,#1f0a0d,#0b0506);border:1px solid var(--bw-line);border-left:3px solid var(--bw-red);color:var(--bw-paper);letter-spacing:.04em}
body.bwTheme .btn:hover,body.bwTheme .bwBox button:hover,body.bwTheme .bwBox button:focus-visible{border-color:var(--bw-red-hi);background:linear-gradient(180deg,#3a0b10,#140608);box-shadow:0 0 12px #e0261d55}
body.bwTheme .btn.primary,body.bwTheme #bwResume{background:linear-gradient(180deg,#d0161f,#7a0b11);border-color:#ff6a5f;text-shadow:0 1px 0 #3a0006}
body.bwTheme .tabs{border-bottom-color:var(--bw-line)}body.bwTheme .tabs button{border-radius:2px}body.bwTheme .tabs button.on{background:var(--bw-red);color:#fff}
body.bwTheme .chip{border-radius:2px;border-color:var(--bw-line)}body.bwTheme .chip.on{background:var(--bw-red);border-color:var(--bw-red-hi)}
body.bwTheme .bwTrav b{font:800 12px system-ui;letter-spacing:.18em;text-transform:uppercase;color:var(--bw-red-hi)}
body.bwTheme #bwMapCv{border:3px solid #a3121a;box-shadow:0 0 0 2px #000;border-radius:0}
body.bwTheme #worldPick .wCard{border-radius:2px;border-color:var(--bw-line);background:radial-gradient(circle at 50% 35%,#5a0a0e,#0a0506 72%)}
body.bwTheme #worldPick .wCard:hover,body.bwTheme #worldPick .wCard.on{border-color:var(--bw-red-hi);box-shadow:0 0 22px #e0261d66}body.bwTheme #worldPick .wCard.on::after{color:var(--bw-red-hi)}
body.bwTheme #worldPick .wCard b{font:400 26px var(--bw-brush);letter-spacing:.05em;text-transform:uppercase}
body.bwTheme #srTalk{border-radius:2px;border:1px solid var(--bw-line);border-top:3px solid var(--bw-red);background:linear-gradient(180deg,#170809f2,#070304f7)}
body.bwTheme #srTalk .who{font:400 20px var(--bw-brush);letter-spacing:.06em;text-transform:uppercase;text-shadow:2px 2px 0 #a30f16}
body.bwTheme #srTalk button{border-radius:2px;border-left:3px solid var(--bw-red)}
body.bwTheme #toasts .toast,body.bwTheme #bwToast div{border-radius:2px;background:#0a0506e6;border:1px solid var(--bw-line);border-left:3px solid var(--bw-red)}
body.bwTheme #bwToast{top:calc(110px + env(safe-area-inset-top))}
`; }
