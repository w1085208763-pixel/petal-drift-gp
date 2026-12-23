// Keyboard, mouse-drag steering and on-screen touch pedals.
// Exposes a simple polled state plus one-shot callbacks for item use,
// pause, restart and mute.
(function () {
  var keys = {};
  KR.input = {
    left: false, right: false, up: false, down: false,
    drift: false, dragSteer: 0,
    onItem: null, onPause: null, onRestart: null, onMute: null, onAny: null
  };
  var I = KR.input;

  function refresh() {
    I.left = !!(keys.ArrowLeft || keys.KeyA || I._touchLeft);
    I.right = !!(keys.ArrowRight || keys.KeyD || I._touchRight);
    I.up = !!(keys.ArrowUp || keys.KeyW || I._touchGas);
    I.down = !!(keys.ArrowDown || keys.KeyS || I._touchBrake);
    I.drift = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyC || I._touchDrift);
  }

  window.addEventListener("keydown", function (e) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(e.code) >= 0) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys[e.code] = true;
    refresh();
    if (I.onAny) I.onAny();
    if ((e.code === "Space" || e.code === "KeyE" || e.code === "Enter") && I.onItem) I.onItem();
    if ((e.code === "KeyP" || e.code === "Escape") && I.onPause) I.onPause();
    if (e.code === "KeyR" && I.onRestart) I.onRestart();
    if (e.code === "KeyM" && I.onMute) I.onMute();
  });
  window.addEventListener("keyup", function (e) {
    keys[e.code] = false;
    refresh();
  });
  window.addEventListener("blur", function () { keys = {}; refresh(); });

  // Hold and drag horizontally to steer with the mouse.
  var dragging = false, dragStartX = 0;
  window.addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("button, .card, .touch-btn")) return;
    dragging = true; dragStartX = e.clientX;
    if (I.onAny) I.onAny();
  });
  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    I.dragSteer = KR.clamp((e.clientX - dragStartX) / 140, -1, 1);
  });
  function endDrag() { dragging = false; I.dragSteer = 0; }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // Touch pedals rendered by index.html; shown on coarse pointers.
  function bindTouch(id, prop, action) {
    var el = document.getElementById(id);
    if (!el) return;
    function on(e) {
      e.preventDefault();
      if (prop) { I[prop] = true; refresh(); }
      if (action) action();
      if (I.onAny) I.onAny();
      el.classList.add("active");
    }
    function off(e) {
      e.preventDefault();
      if (prop) { I[prop] = false; refresh(); }
      el.classList.remove("active");
    }
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointerup", off);
    el.addEventListener("pointerleave", off);
    el.addEventListener("pointercancel", off);
  }
  KR.bindTouchControls = function () {
    bindTouch("touch-left", "_touchLeft");
    bindTouch("touch-right", "_touchRight");
    bindTouch("touch-gas", "_touchGas");
    bindTouch("touch-brake", "_touchBrake");
    bindTouch("touch-drift", "_touchDrift");
    bindTouch("touch-item", null, function () { if (I.onItem) I.onItem(); });
  };
})();
