(function () {
  const nameInput  = document.getElementById('productName');   // Products page only
  const priceInput = document.getElementById('productPrice');  // Products page only
  const productSearch = document.getElementById('productSearch'); // Wasted page
  const keypad     = document.getElementById('keypad');
  const display    = document.getElementById('display');
  const promoFrame = document.getElementById('promoFrame');

  let keypadValue = '';
  let kbTarget = null; // the input the keyboard is currently typing into

  const textFields = [nameInput].filter(Boolean);
  const allFields  = [nameInput, priceInput].filter(Boolean);

  // Stop the native mobile/tablet keyboard from appearing
  allFields.forEach(el => el.setAttribute('inputmode', 'none'));

  /* ---------- KEYPAD (Price) ---------- */
  function openKeypad() {
    closeKeyboard();
    keypadValue = priceInput.value || '';
    display.textContent = keypadValue || '0';
    keypad.classList.add('show');
  }
  function closeKeypad() { if (keypad) keypad.classList.remove('show'); }

  if (priceInput && keypad) {
    priceInput.addEventListener('click', openKeypad);
    priceInput.addEventListener('focus', openKeypad);

    keypad.querySelectorAll('.key').forEach(key => {
      key.addEventListener('click', () => {
        const v = key.textContent.trim();

        if (key.classList.contains('del')) {
          keypadValue = keypadValue.slice(0, -1);
        } else if (v === '.') {
          if (!keypadValue.includes('.')) keypadValue += keypadValue ? '.' : '0.';
        } else {
          // max 2 decimals, max 8 characters
          const [, dec] = keypadValue.split('.');
          if ((dec && dec.length >= 2) || keypadValue.length >= 8) return;
          keypadValue = (keypadValue === '0') ? v : keypadValue + v;
        }
        display.textContent = keypadValue || '0';
      });
    });

    document.getElementById('ok').addEventListener('click', () => {
      priceInput.value = keypadValue;
      priceInput.dispatchEvent(new Event('input', { bubbles: true }));
      closeKeypad();
      priceInput.blur();
    });
    document.getElementById('cancel').addEventListener('click', () => {
      closeKeypad();
      priceInput.blur();
    });
    // click outside the box closes it
    keypad.addEventListener('click', e => { if (e.target === keypad) closeKeypad(); });
  }

  /* ---------- KEYBOARD (Product Name / Product Search) ---------- */
  function openKeyboard(target) {
    closeKeypad();
    kbTarget = target;
    promoFrame.style.display = 'block';
    document.body.classList.add('kb-open');
    // Send current text so the keyboard can start from it
    promoFrame.contentWindow?.postMessage({ type: 'init', value: target.value }, '*');
  }
  function closeKeyboard() {
    kbTarget = null;
    if (promoFrame) promoFrame.style.display = 'none';
    document.body.classList.remove('kb-open');
  }

  textFields.forEach(el => {
    const open = () => openKeyboard(el);
    el.addEventListener('click', open);
    el.addEventListener('focus', open);
  });

  // fire "input" so listeners (like the product search filter) update live
  function setValue(v) {
    if (!kbTarget) return;
    kbTarget.value = v;
    kbTarget.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Messages coming FROM the keyboard iframe
   // Messages coming FROM the keyboard iframe
  window.addEventListener('message', e => {
    const d = e.data || {};
    console.log('keyboard message:', d);   // temporary, for debugging
    if (!kbTarget) return;

    const done = () => { const t = kbTarget; closeKeyboard(); t.blur(); };

    // per-key style
    if (d.type === 'key')            setValue(kbTarget.value + d.value);
    else if (d.type === 'backspace') setValue(kbTarget.value.slice(0, -1));
    else if (d.type === 'clear')     setValue('');

    // comment-keyboard style (keyboard.html)
    else if (d.type === 'LIVE')      setValue(d.text || '');
    else if (d.type === 'COMMENT')   { setValue((d.text || '').replace(/\n/g, ' ')); done(); }
    else if (d.type === 'CLOSE_COMMENT') done();

    else if (d.type === 'enter' || d.type === 'close') done();
  });

  // Tap anywhere outside the inputs/popups closes the keyboard
  document.addEventListener('mousedown', e => {
    if (!promoFrame) return;
    if (promoFrame.contains(e.target) || e.target === promoFrame) return;
    if (allFields.includes(e.target)) return;
    closeKeyboard();
  });
})();