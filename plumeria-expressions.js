/* プルメリア 表情・ポーズ拡張（音声なし） */
(() => {
  'use strict';
  const start = () => {
    const launch = document.getElementById('plumeria-launch');
    const panel = document.getElementById('plumeria-panel');
    const messages = document.getElementById('plumeria-messages');
    const originalImg = launch?.querySelector('img');

    if (!launch || !panel || !messages || !originalImg || launch.dataset.plumeriaExpressions) return;

    launch.dataset.plumeriaExpressions = 'ready';

    const src = originalImg.src;
    const sprite = new URL('./plumeria-poses%20(1).png', document.baseURI).href;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const style = document.createElement('style');
    style.textContent = `
      .plumeria-pose-frame {
        display:block;
        position:relative;
        width:210px;
        max-width:100%;
        aspect-ratio:1;
        margin:0 auto;
        overflow:hidden;
        background-repeat:no-repeat;
        background-size:200% 200%;
        border-radius:12px;
      }
      .plumeria-pose-frame>img {
        display:block!important;
        width:100%!important;
        height:100%!important;
        object-fit:contain;
        animation:none!important;
        margin:0!important;
      }
      .plumeria-pose-frame[data-pose="blink"]{background-position:0 0}
      .plumeria-pose-frame[data-pose="wave"]{background-position:100% 0}
      .plumeria-pose-frame[data-pose="think"]{background-position:0 100%}
      .plumeria-pose-frame[data-pose="bow"]{background-position:100% 100%}
      .plumeria-pose-frame[data-sheet="ready"]:not([data-pose="normal"])>img{opacity:0}
      .plumeria-pose-frame[data-pose="normal"]{background-image:none!important}
      #plumeria-launch .plumeria-pose-frame{animation:plumeria-float 3s ease-in-out infinite}
      #plumeria-panel .plumeria-pose-frame{margin:8px auto}
      #plumeria-panel .plumeria-pose-caption{text-align:center;font-size:13px;margin:3px 0 8px;color:inherit}
      #plumeria-panel[hidden]{display:none!important}
      @media(max-width:420px){
        #plumeria-launch{max-width:calc(100vw - 30px)}
      }
      @media(prefers-reduced-motion:reduce){
        #plumeria-launch .plumeria-pose-frame{animation:none!important}
      }
    `;

    document.head.append(style);

    const makeFrame = (img) => {
      const frame = document.createElement('span');
      frame.className = 'plumeria-pose-frame';
      frame.dataset.pose = 'normal';
      img.replaceWith(frame);
      frame.append(img);
      return frame;
    };

    const a = makeFrame(originalImg);
    const bImg = document.createElement('img');
    bImg.src = src;
    bImg.alt = 'プルメリア';

    panel.insertBefore(bImg, messages);
    const b = makeFrame(bImg);

    const caption = document.createElement('p');
    caption.className = 'plumeria-pose-caption';
    caption.setAttribute('aria-live', 'polite');
    messages.before(caption);

    const frames = [a,b];
    const preload = new Image();

    let loaded = false;
    let pose = 'normal';
    let changeTimer, blinkTimer;

    const captions = {
      normal:'お気軽にご相談ください',
      blink:'お気軽にご相談ください',
      wave:'こんにちは！',
      think:'考えています…',
      bow:'ありがとうございます！'
    };

    function show(next) {
      pose = next;
      frames.forEach(f => {
        f.dataset.pose = loaded ? next : 'normal';
      });
      caption.textContent = captions[next];
    }

    preload.onload = () => {
      loaded = true;
      frames.forEach(f => {
        f.style.backgroundImage = 'url("' + sprite + '")';
        f.dataset.sheet = 'ready';
      });
      show(pose);
    };

    preload.src = sprite;

    function change(next, duration = 0) {
      clearTimeout(changeTimer);
      show(next);
      if(duration) {
        changeTimer = setTimeout(() => show('normal'), duration);
      }
    }

    function scheduleBlink() {
      clearTimeout(blinkTimer);
      if(reduced.matches) return;

      blinkTimer = setTimeout(() => {
        if(pose === 'normal' && loaded) change('blink', 320);
        scheduleBlink();
      }, 3500 + Math.random()*2500);
    }

    show('normal');
    scheduleBlink();

    launch.addEventListener('click', () => change('wave', 2400));

    panel.addEventListener('click', e => {
      const button = e.target.closest('button');
      if(button && button.textContent.trim() === '×') change('normal');
    });

    const ask = window.plumeriaAsk;

    if(typeof ask === 'function') {
      let pending = [];
      let busy = false;

      function appendMessage(t) {
        const p = document.createElement('p');
        p.textContent = t;
        messages.append(p);
        messages.scrollTop = messages.scrollHeight;
      }

      function nextQuestion() {
        if(busy || !pending.length) return;

        busy = true;
        const q = pending.shift();
        change('think');

        setTimeout(() => {
          const thanks = /ありがとう|有難う|お礼/.test(q);

          try {
            if(thanks) {
              appendMessage('あなた：'+q);
              appendMessage('プルメリア：こちらこそ、ありがとうございます！またいつでもご相談ください。');
              change('bow', 2400);
            } else {
              ask.call(window,q);
              change(/こんにちは|こんばんは|おはよう/.test(q) ? 'wave' : 'normal', 2000);
            }
          } finally {
            busy = false;
            if(pending.length) nextQuestion();
          }
        }, reduced.matches ? 0 : 700);
      }

      window.plumeriaAsk = function(q) {
        if(typeof q !== 'string' || !q.trim()) return;
        pending.push(q.trim());
        nextQuestion();
      };
    }
  };

  if(document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {once:true});
  } else {
    start();
  }
})();
