/* On-screen effects injected into the Dateline page while it is being recorded.
   Cursor, click ripples, spotlight, callouts, captions, title cards, progress bar, fades. */
(() => {
  if (window.FX) return;
  const css = `
  html{overflow:hidden}
  #fx{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font-family:Inter,'Segoe UI',system-ui,sans-serif}
  #fx *{box-sizing:border-box}
  #fx-cursor{position:fixed;left:0;top:0;width:38px;height:38px;opacity:0;transition:transform .55s cubic-bezier(.22,.8,.2,1),opacity .3s;filter:drop-shadow(0 5px 7px rgba(15,27,51,.4));z-index:5}
  .fx-ripple{position:fixed;width:26px;height:26px;border-radius:50%;border:4px solid #2457e6;background:rgba(36,87,230,.18);transform:translate(-50%,-50%) scale(.3);animation:fxr .7s ease-out forwards;z-index:4}
  @keyframes fxr{to{transform:translate(-50%,-50%) scale(3.4);opacity:0}}
  #fx-spot{position:fixed;border-radius:18px;box-shadow:0 0 0 100vmax rgba(15,27,51,.58);outline:4px solid #fff;outline-offset:0;opacity:0;transition:left .6s cubic-bezier(.22,.8,.2,1),top .6s cubic-bezier(.22,.8,.2,1),width .6s cubic-bezier(.22,.8,.2,1),height .6s cubic-bezier(.22,.8,.2,1),opacity .4s;z-index:1}
  #fx-spot.on{opacity:1;animation:fxpulse 1.8s ease-in-out infinite}
  @keyframes fxpulse{50%{outline-color:#9db8ff}}
  .fx-call{position:fixed;max-width:380px;background:#2457e6;color:#fff;font-weight:700;font-size:25px;line-height:1.25;padding:12px 18px;border-radius:14px;box-shadow:0 12px 30px rgba(15,27,51,.35);transform:scale(.6);opacity:0;transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .3s;z-index:3}
  .fx-call.on{transform:scale(1);opacity:1}
  .fx-call.red{background:#d6293e}.fx-call.green{background:#0d8a4f}.fx-call.amber{background:#b86e00}
  #fx-cap{position:fixed;left:50%;bottom:46px;z-index:10;transform:translate(-50%,24px);max-width:1500px;background:rgba(15,27,51,.93);color:#fff;font-weight:600;font-size:33px;line-height:1.3;padding:15px 32px;border-radius:18px;text-align:center;opacity:0;transition:opacity .35s,transform .35s;box-shadow:0 14px 34px rgba(15,27,51,.35)}
  #fx-cap.on{opacity:1;transform:translate(-50%,0)}
  #fx-bar{position:fixed;left:0;top:0;height:7px;width:0;background:linear-gradient(90deg,#2457e6,#6d4df2);z-index:11;transition:width .3s linear}
  #fx-fade{position:fixed;inset:0;background:#fff;opacity:0;transition:opacity .35s;z-index:8}
  #fx-card{position:fixed;inset:0;display:grid;place-items:center;background:#fff;opacity:0;transition:opacity .5s;z-index:9;overflow:hidden;text-align:center}
  #fx-card.on{opacity:1}
  #fx-card .blob{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55;animation:fxfloat 9s ease-in-out infinite alternate}
  #fx-card .b1{width:620px;height:620px;background:#cfdcff;left:-120px;top:-160px}
  #fx-card .b2{width:560px;height:560px;background:#e1d8ff;right:-100px;bottom:-180px;animation-delay:-3s}
  #fx-card .b3{width:380px;height:380px;background:#d4f5e4;right:20%;top:-120px;animation-delay:-6s}
  @keyframes fxfloat{to{transform:translate(70px,50px) scale(1.12)}}
  #fx-card .inner{position:relative;z-index:2;padding:40px}
  .fxlogo{width:132px;height:132px;border-radius:36px;margin:0 auto 28px;background:linear-gradient(135deg,#2457e6,#6d4df2);display:grid;place-items:center;box-shadow:0 24px 60px rgba(36,87,230,.4);transform:scale(.4) rotate(-12deg);opacity:0;animation:fxpop .8s .15s cubic-bezier(.3,1.5,.5,1) forwards}
  @keyframes fxpop{to{transform:none;opacity:1}}
  .fxrise{opacity:0;transform:translateY(26px);animation:fxrise .8s cubic-bezier(.2,.8,.2,1) forwards}
  @keyframes fxrise{to{opacity:1;transform:none}}
  .fxbig{font-size:128px;font-weight:800;letter-spacing:-.04em;color:#0f1b33;line-height:1}
  .fxtag{font-size:46px;font-weight:600;color:#3a4a6b;margin-top:18px}
  .fxsm{font-size:27px;color:#5a6781;font-weight:600;margin-top:32px;letter-spacing:.01em}
  .fxhookrow{display:flex;gap:28px;justify-content:center;margin-top:46px}
  .fxchip{width:300px;padding:26px 28px;border-radius:24px;background:#fff;border:2px solid #e4e9f2;box-shadow:0 18px 44px rgba(15,27,51,.12);text-align:left;opacity:0;transform:translateY(60px) scale(.9);animation:fxrise .7s cubic-bezier(.3,1.4,.5,1) forwards}
  .fxchip small{display:block;font-size:22px;font-weight:700;color:#5a6781;letter-spacing:.04em;text-transform:uppercase}
  .fxchip b{display:block;font-size:62px;letter-spacing:-.03em;margin-top:6px}
  .fxchip.red{border-color:#f5b5bd}.fxchip.red b{color:#d6293e}
  .fxchip.blue{border-color:#bcd0ff}.fxchip.blue b{color:#2457e6}
  .fxchip.amber{border-color:#f4c56a}.fxchip.amber b{color:#b86e00}
  .fxchip i{font-style:normal;display:block;font-size:21px;color:#5a6781;margin-top:6px;font-weight:600}
  .fxneq{font-size:90px;font-weight:800;color:#d6293e;opacity:0;transform:scale(.2);animation:fxpop .6s 2.6s cubic-bezier(.3,1.6,.5,1) forwards;align-self:center}
  .fxurl{display:inline-block;margin-top:30px;font-size:40px;font-weight:700;color:#2457e6;background:#eef3ff;border:2px solid #c5d6ff;border-radius:18px;padding:12px 30px}
  .fxpillrow{display:flex;gap:16px;justify-content:center;margin-top:34px}
  .fxpillrow span{font-size:30px;font-weight:700;border-radius:999px;padding:10px 26px;background:#fff;border:2px solid #e4e9f2;box-shadow:0 8px 20px rgba(15,27,51,.08)}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.documentElement.appendChild(style);
  const layer = document.createElement('div');
  layer.id = 'fx';
  layer.innerHTML = `<div id="fx-bar"></div><div id="fx-spot"></div>
    <svg id="fx-cursor" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="#fff" stroke="#0f1b33" stroke-width="1.6" stroke-linejoin="round"/></svg>
    <div id="fx-cap"></div><div id="fx-fade"></div><div id="fx-card"></div>`;
  document.documentElement.appendChild(layer);
  const $ = (s) => layer.querySelector(s);
  const doc = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
  let cx = 960, cy = 560;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  window.FX = {
    sleep,
    progress(p) { $('#fx-bar').style.width = `${Math.max(0, Math.min(1, p)) * 100}%`; },
    caption(text) {
      const el = $('#fx-cap');
      if (!text) { el.classList.remove('on'); return; }
      if (el.classList.contains('on')) {
        el.classList.remove('on');
        setTimeout(() => { el.textContent = text; el.classList.add('on'); }, 220);
      } else { el.textContent = text; el.classList.add('on'); }
    },
    async cursorTo(x, y, show = true) {
      const c = $('#fx-cursor');
      c.style.opacity = show ? '1' : '0';
      c.style.transform = `translate(${x - 6}px,${y - 4}px)`;
      cx = x; cy = y;
      await sleep(580);
    },
    ripple(x = cx, y = cy) {
      const r = document.createElement('div');
      r.className = 'fx-ripple';
      r.style.left = `${x}px`; r.style.top = `${y}px`;
      layer.appendChild(r);
      setTimeout(() => r.remove(), 800);
    },
    rectOf(sel, idx = 0) {
      const els = document.querySelectorAll(sel);
      const el = els[idx];
      if (!el) return null;
      return doc(el.getBoundingClientRect());
    },
    spot(rect, pad = 14) {
      const s = $('#fx-spot');
      if (!rect) { s.classList.remove('on'); return; }
      s.style.left = `${rect.x - pad}px`; s.style.top = `${rect.y - pad}px`;
      s.style.width = `${rect.w + pad * 2}px`; s.style.height = `${rect.h + pad * 2}px`;
      s.classList.add('on');
    },
    callout(id, text, x, y, tone = '') {
      let el = layer.querySelector(`[data-c="${id}"]`);
      if (!el) { el = document.createElement('div'); el.dataset.c = id; el.className = `fx-call ${tone}`; layer.appendChild(el); }
      el.textContent = text; el.style.left = `${x}px`; el.style.top = `${y}px`;
      requestAnimationFrame(() => el.classList.add('on'));
    },
    clearCallouts() {
      layer.querySelectorAll('.fx-call').forEach((e) => { e.classList.remove('on'); setTimeout(() => e.remove(), 400); });
    },
    fade(on) { $('#fx-fade').style.opacity = on ? '1' : '0'; },
    card(html) {
      const c = $('#fx-card');
      c.innerHTML = `<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="inner">${html}</div>`;
      requestAnimationFrame(() => c.classList.add('on'));
    },
    hideCard() { $('#fx-card').classList.remove('on'); },
    clear() { this.spot(null); this.clearCallouts(); },
  };
})();
