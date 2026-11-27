export const CSS = `
body:has(#vxShop.show) .mpUi{visibility:hidden}
.dialog{z-index:40}
.vxQ{display:block;margin-top:.3rem;padding-top:.3rem;border-top:1px solid rgba(214,170,90,.25)}
.vxQ b{color:#e9c46a!important}
.vxQ .vxT{color:#ffb3a8;font-variant-numeric:tabular-nums}
.vxPanel{display:flex;flex-direction:column;gap:.8rem;padding:.2rem .1rem}
.vxHero{position:relative;border:1px solid rgba(214,170,90,.35);border-radius:14px;padding:.9rem 1rem;background:linear-gradient(135deg,rgba(20,18,22,.92),rgba(40,16,18,.85));overflow:hidden}
.vxHero:after{content:attr(data-k);position:absolute;right:.6rem;top:-.4rem;font:900 5.2rem/1 serif;color:rgba(233,196,106,.09);pointer-events:none}
.vxHero h3{margin:0;font-size:1.15rem;letter-spacing:.06em;color:#f3e3c0}
.vxHero .vxSub{color:#c9b38a;font-size:.8rem;margin-top:.15rem}
.vxHero .vxTags{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.55rem}
.vxTag{font-size:.7rem;padding:.15rem .5rem;border-radius:999px;border:1px solid rgba(214,170,90,.4);color:#e9c46a;background:rgba(0,0,0,.25)}
.vxTag.home{border-color:#c8323c;color:#ff9a9a}
.vxGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.6rem}
.vxCard{border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--vc,#c8323c);border-radius:12px;padding:.65rem .75rem;background:rgba(14,14,18,.78)}
.vxCard h4{margin:0 0 .25rem;font-size:.92rem;color:#f3e3c0}
.vxCard p{margin:.15rem 0;font-size:.78rem;color:#bdb6a8}
.vxCard .row{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.45rem;align-items:center}
.vxBar{height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:.35rem}
.vxBar i{display:block;height:100%;background:linear-gradient(90deg,#c8323c,#e9c46a)}
.vxSt{font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;color:#9a927f}
.vxSt.on{color:#e9c46a}.vxSt.done{color:#6fdc8c}.vxSt.lock{color:#7d7568}
.vxH{margin:.2rem 0 0;font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#c9a45a}
.vxWar table{width:100%;border-collapse:collapse;font-size:.8rem}.vxWar td,.vxWar th{padding:.3rem .35rem;border-bottom:1px solid rgba(255,255,255,.06);text-align:left}
.vxWar th{color:#9a927f;font-weight:600;font-size:.7rem;text-transform:uppercase;letter-spacing:.08em}.vxWar tr.me td{color:#e9c46a}
.vxShopHead{display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:.4rem}
.vxShopHead i{color:#c9b38a;font-size:.8rem}
.vxDisc{font-size:.7rem;color:#6fdc8c}
@media (max-width:520px){.vxGrid{grid-template-columns:1fr}.vxHero:after{font-size:3.6rem}}
.vxRogue h4{color:#ff8a8a}.vxRogue.on{background:linear-gradient(135deg,rgba(60,8,12,.55),rgba(20,10,12,.6))}
.vxRogueAsk ul{margin:.4rem 0 .8rem 1.1rem;padding:0;line-height:1.6}.vxRogueAsk .row{justify-content:flex-end;gap:.5rem}
.rogueCine .rgFlash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}.rogueCine .rgFlash.on{opacity:.55;transition:none}.rogueCine .rgFade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .3s}.rogueCine .rgFade.on{opacity:1}body.cineOn #rinBar{visibility:hidden}
.rgCard{position:absolute;left:0;right:0;bottom:17vh;text-align:center;color:#fff;opacity:0;transform:scale(1.15);transition:opacity .45s,transform .6s cubic-bezier(.2,.7,.2,1);text-shadow:0 3px 22px rgba(0,0,0,.9);pointer-events:none}
.rgCard.in{opacity:1;transform:none}
.rgBig{font-size:clamp(2rem,10vh,4.4rem);font-weight:900;letter-spacing:.14em;color:#ff4a4a;position:relative;display:inline-block}
.rgBig:after{content:'';position:absolute;left:-4%;right:-4%;top:52%;height:.09em;background:linear-gradient(90deg,transparent,#fff 18%,#fff 82%,transparent);box-shadow:0 0 14px #ffb070}
.rgSmall{font-size:clamp(.8rem,2.6vh,1.1rem);letter-spacing:.25em;text-transform:uppercase;opacity:.85;margin-top:.3rem}
`;
