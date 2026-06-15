const PALETTE = [
  "#F4D3C4","#F2AEBB","#D895DA","#A091D6",
  "#696FC7","#A7AAE1","#94DE8B","#B19CD9",
  "#F4A8CF","#FDFD96","#B6E7B9","#F4C3D7"
];

function launchConfetti() {
  const colors = ["#F4D3C4","#F2AEBB","#D895DA","#A091D6","#696FC7","#94DE8B","#FDFD96"];
  for (let i = 0; i < 90; i++) {
    const el = document.createElement("div");
    const size = 6 + Math.random() * 6;
    el.style.cssText = [
      `position:fixed`,`width:${size}px`,`height:${size}px`,
      `background:${colors[Math.floor(Math.random()*colors.length)]}`,
      `left:${Math.random()*100}vw`,`top:-10px`,`border-radius:2px`,
      `pointer-events:none`,
      `animation:wheelConfettiFall ${2+Math.random()*2}s linear ${Math.random()*0.5}s forwards`,
      `transform:rotate(${Math.random()*360}deg)`,`z-index:9999`
    ].join(";");
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }
}

(function injectConfettiStyle() {
  if (document.getElementById("wheel-confetti-style")) return;
  const s = document.createElement("style");
  s.id = "wheel-confetti-style";
  s.textContent = `@keyframes wheelConfettiFall {
    to { transform: translateY(110vh) rotate(720deg); opacity: 0; }
  }`;
  document.head.appendChild(s);
})();

// ── Dilim başına optimal font boyutu hesapla ──────────────────
// Her dilim için iki kısıt var:
//   1) Yay kısıtı: dilimin ortasındaki yay yüksekliği → metnin dikey boyutu
//   2) Radyal kısıt: iç merkez dairesi ile dış kenar arası mesafe → metnin yatay boyutu
function calcFontSize(ctx, text, arcAngle, R, innerR) {
  // Kullanılabilir radyal derinlik (iç merkez dairesi dışından dış kenara)
  const radialDepth = R - innerR - 16;  // 16px kenar boşluğu

  // Dilimin ortasındaki yay yüksekliği ≈ yarıçap × açı (radyan)
  // Ama metni ortaya yerleştireceğiz, o yüzden yayın yaklaşık yüksekliği
  const midR = (R + innerR) / 2;
  const arcHeight = midR * arcAngle * 0.7;  // 0.7: güvenlik payı

  // Binary search ile her iki kısıtı da sağlayan max font boyutunu bul
  let lo = 6, hi = 32, best = 6;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    ctx.font = `500 ${mid}px sans-serif`;
    const textWidth  = ctx.measureText(text).width;
    const textHeight = mid * 1.2;  // yaklaşık satır yüksekliği
    if (textWidth <= radialDepth && textHeight <= arcHeight) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function drawWheel(canvas, entries, rotationAngle) {
  const ctx  = canvas.getContext("2d");
  const CX   = canvas.width / 2;
  const CY   = canvas.height / 2;
  const R    = CX - 4;
  const INNER_R = Math.max(20, R * 0.1060);  // merkez dairesi yarıçapı

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!entries.length) {
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fillStyle = "#f3f4f6";
    ctx.fill();
    ctx.fillStyle = "#9ca3af";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("İsim ekleyin", CX, CY + 5);
    return;
  }

  const n   = entries.length;
  const arc = (Math.PI * 2) / n;

  entries.forEach((name, i) => {
    const start = rotationAngle + i * arc;
    const end   = start + arc;

    // Dilim
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.arc(CX, CY, R, start, end);
    ctx.closePath();
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    // Metin: dilimin ortasına yerleştir, boyutu dinamik hesapla
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(start + arc / 2);

    // Font boyutunu hesapla
    const fs = calcFontSize(ctx, name, arc, R, INNER_R);
    ctx.font      = `500 ${fs}px sans-serif`;
    ctx.fillStyle = "#2c2c2a";
    ctx.textAlign = "right";

    // Metni radyal orta noktaya yerleştir
    //const textR = INNER_R + (R - INNER_R) * 0.82;
    const textR = R - 12;
    ctx.fillText(name, textR, fs * 0.35);

    ctx.restore();
  });
  // Merkez dairesi
  ctx.beginPath();
  ctx.arc(CX, CY, INNER_R, 0, Math.PI * 2);
  ctx.fillStyle   = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth   = 1.5;
  ctx.stroke();
}

// ── Kazanan dilimi hesapla ────────────────────────────────────
function getWinnerIndex(rotation, numEntries) {
  const arc             = (Math.PI * 2) / numEntries;
  const pointerRelative = ((0 - rotation) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(pointerRelative / arc) % numEntries;
}

// ── Canvas boyutlandırma ──────────────────────────────────────
function resizeCanvas(canvas) {
  const wrap = document.getElementById("wheel-canvas-wrap");
  if (!wrap || !canvas) return;
  const size = Math.min(wrap.offsetWidth, wrap.offsetHeight);
  if (size < 10) return;
  canvas.width  = size;
  canvas.height = size;
  drawWheel(canvas, window.wheelApp ? window.wheelApp.getEntries() : [], window._wheelAngle || 0);
}

// ── Genel uygulama nesnesi ────────────────────────────────────
window.wheelApp = {
  getEntries() {
    const ta = document.getElementById("entriesTextarea");
    if (!ta) return [];
    return ta.value.split("\n").map(s => s.trim()).filter(Boolean);
  },
  setEntries(list) {
    const ta = document.getElementById("entriesTextarea");
    if (ta) ta.value = list.join("\n");
    this.updateCount();
    this.redraw();
  },
  updateCount() {
    const el = document.getElementById("entry-count");
    if (!el) return;
    const n = this.getEntries().length;
    el.textContent = n ? `(${n} kişi)` : "";
  },
  redraw() {
    const canvas = document.getElementById("wheelCanvas");
    if (!canvas) return;
    drawWheel(canvas, this.getEntries(), window._wheelAngle || 0);
  },
  shuffle() {
    const list = this.getEntries();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    this.setEntries(list);
  },
  clearEntries() { this.setEntries([]); },
  loadFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.wheels && data.wheels[0]) {
          const cfg = data.wheels[0].wheelConfig;
          this.setEntries(cfg.entries.map(e => e.text));
          const spinEl = document.getElementById("spinTimeSetting");
          if (spinEl && cfg.spinTime) {
            spinEl.value = cfg.spinTime;
            document.getElementById("spinTimeVal").textContent = cfg.spinTime + "s";
          }
          const autoEl = document.getElementById("autoRemoveSetting");
          if (autoEl) autoEl.checked = !!cfg.autoRemoveWinner;
        } else if (Array.isArray(data)) {
          this.setEntries(data);
        }
      } catch { alert("Dosya okunamadı."); }
    };
    reader.readAsText(file);
    event.target.value = "";
  }
};

// ── Phoenix LiveView Hook ─────────────────────────────────────
export const WheelSpinner = {
  mounted() {
    window._wheelAngle  = 0;
    window._wheelLocked = false;
    const canvas = document.getElementById("wheelCanvas");
    const ta     = document.getElementById("entriesTextarea");

    // Canvas boyutunu ayarla
    resizeCanvas(canvas);
    window.addEventListener("resize", () => resizeCanvas(canvas));

    if (ta) {
      ta.addEventListener("input", () => {
        window.wheelApp.updateCount();
        window.wheelApp.redraw();
      });
    }

    this.el.addEventListener("click", () => this._spin());
  },

  updated() {
    if (!window._wheelLocked) {
      this.el.disabled = false;
    }
    const winner = this.el.dataset.winner;
    if (winner && winner !== "" && this._lastWinner !== winner) {
      this._lastWinner = winner;
      const confettiEl = document.getElementById("confettiSetting");
      if (confettiEl && confettiEl.checked) launchConfetti();
    }
  },
  _spin() {
    if (window._wheelLocked) return;
    const entries = window.wheelApp.getEntries();
    if (!entries.length) return;

    window._wheelLocked = true;
    this.el.disabled    = true;

    const canvas      = document.getElementById("wheelCanvas");
    const duration    = (parseInt(document.getElementById("spinTimeSetting")?.value || "7")) * 1000;
    const arc         = (Math.PI * 2) / entries.length;
    const winnerIdx   = Math.floor(Math.random() * entries.length);

    const targetRotationBase = -(winnerIdx * arc + arc / 2);
    const currentAngle       = window._wheelAngle;
    const extraSpins         = Math.PI * 2 * (8 + Math.random() * 4);
    const targetAngle        = currentAngle + extraSpins
      + ((targetRotationBase - (currentAngle + extraSpins)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

    const startAngle = currentAngle;
    const startTime  = performance.now();

    const frame = (now) => {
      const t    = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 4);
      window._wheelAngle = startAngle + (targetAngle - startAngle) * ease;
      drawWheel(canvas, entries, window._wheelAngle);

      if (t < 1) { requestAnimationFrame(frame); return; }

      const actualWinner = entries[getWinnerIndex(window._wheelAngle, entries.length)];
      this.pushEvent("spin_server", { entries: entries.join("\n"), winner: actualWinner });

      const autoRemove = document.getElementById("autoRemoveSetting");
      if (autoRemove && autoRemove.checked) {
        setTimeout(() => {
          const ta = document.getElementById("entriesTextarea");
          if (ta) {
            const lines = ta.value.split("\n");
            const idx   = lines.findIndex(l => l.trim() === actualWinner);
            if (idx >= 0) lines.splice(idx, 1);
            ta.value = lines.join("\n");
          }
          window.wheelApp.updateCount();
          window.wheelApp.redraw();
        }, 2500);
      }

      setTimeout(() => {
        window._wheelLocked = false;
        this.el.disabled    = false;
      }, 500);
    };

    requestAnimationFrame(frame);
  }
};
