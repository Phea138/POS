/* replaces keyboardComment/keyboard.html
   The markup below is generated from your file: same ids, same classes, same inline styles.
   - CSS : public/keyboardComment/keyboard.css  (your file, copied unchanged, linked below)
   - JS  : public/keyboardComment/keyboard.js  (your file, copied unchanged, loaded by LegacyScripts) */
import type { Metadata } from 'next';
import LegacyScripts from '../components/LegacyScripts';

export const metadata: Metadata = { title: 'Comment Keyboard' };

export default function KeyboardCommentPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700&display=swap"} />
            <link rel="stylesheet" href="/keyboardComment/keyboard.css" />
        <div className="kb-wrap">

            {/* Display input */}
            <div className="kb-display-row">
                <input className="kb-display" id="display" type="text" placeholder="Type comment here…" autoComplete="off" />
            </div>

            {/* <div class="kb-label">⌨ &nbsp; keyboard</div> */}

            {/* Key rows */}
            <div className="kb-rows">

                {/* Numbers */}
                <div className="kb-row">
                    <div className="key key-num">1</div>
                    <div className="key key-num">2</div>
                    <div className="key key-num">3</div>
                    <div className="key key-num">4</div>
                    <div className="key key-num">5</div>
                    <div className="key key-num">6</div>
                    <div className="key key-num">7</div>
                    <div className="key key-num">8</div>
                    <div className="key key-num">9</div>
                    <div className="key key-num">0</div>
                    <div className="key key-backspace">⌫ Back</div>
                </div>

                {/* QWERTY */}
                <div className="kb-row">
                    <div className="key">q</div><div className="key">w</div><div className="key">e</div>
                    <div className="key">r</div><div className="key">t</div><div className="key">y</div>
                    <div className="key">u</div><div className="key">i</div><div className="key">o</div>
                    <div className="key">p</div>
                    <div className="key key-enter">↵ Enter</div>
                </div>

                {/* ASDF */}
                <div className="kb-row">
                    <div className="key key-caps" id="capsKey">⇪ Caps</div>
                    <div className="key">a</div><div className="key">s</div><div className="key">d</div>
                    <div className="key">f</div><div className="key">g</div><div className="key">h</div>
                    <div className="key">j</div><div className="key">k</div><div className="key">l</div>
                    <div className="key">;</div>
                </div>

                {/* ZXCV */}
                <div className="kb-row">
                    <div className="key">z</div><div className="key">x</div><div className="key">c</div>
                    <div className="key">v</div><div className="key">b</div><div className="key">n</div>
                    <div className="key">m</div><div className="key">,</div><div className="key">.</div>
                    <div className="key">?</div>
                </div>

                {/* Bottom row */}
                <div className="kb-row">
                    <div className="key key-ok">OK</div>
                    <div className="key key-space">· · · space · · ·</div>
                    <div className="key key-cancel">✕ Cancel</div>
                </div>

            </div>
        </div>

            <LegacyScripts scripts={[
                '/keyboardComment/keyboard.js',
            ]} />
        </>
    );
}
