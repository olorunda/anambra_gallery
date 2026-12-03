import { gsap, reducedMotion } from './gsap.js';

/**
 * Long text in a fixed-height panel (story placard, leader biography).
 * Makes it obvious there is more to read and easy to get to it:
 *  - a gold "Swipe to read more" cue over the fade (tap it to scroll on),
 *  - a reading-progress rail beside the text,
 *  - a short "peek" scroll after the page opens, so visitors see the text move,
 *  - a vertical swipe anywhere on the panel scrolls the text (not just on the text itself).
 *
 * Markup: [data-reader] > [data-reader-scroll], [data-reader-rail] > span, [data-reader-cue]
 * @param {HTMLElement} root
 * @param {HTMLElement|null} swipeArea  element whose vertical swipes should scroll the text
 */
export function mountReader(root, swipeArea = null) {
    const reader = root.querySelector('[data-reader]');
    const scroller = reader?.querySelector('[data-reader-scroll]');
    if (!reader || !scroller) return () => {};

    const thumb = reader.querySelector('[data-reader-rail] span');
    const cue = reader.querySelector('[data-reader-cue]');
    const cueLabel = cue?.querySelector('[data-reader-cue-label]');
    let peeked = false;

    const sync = () => {
        const max = scroller.scrollHeight - scroller.clientHeight;
        const more = max > 4;
        const atEnd = scroller.scrollTop >= max - 4;
        reader.classList.toggle('has-more', more);
        reader.classList.toggle('at-top', scroller.scrollTop < 4);
        reader.classList.toggle('at-end', atEnd);
        if (thumb && more) {
            const ratio = scroller.clientHeight / scroller.scrollHeight;
            const track = thumb.parentElement.clientHeight;
            const h = Math.max(28, track * ratio);
            thumb.style.height = `${h}px`;
            thumb.style.transform = `translateY(${(track - h) * (scroller.scrollTop / max)}px)`;
        }
        if (cueLabel) {
            const left = Math.max(0, Math.round((1 - scroller.scrollTop / Math.max(1, max)) * 100));
            cueLabel.textContent = scroller.scrollTop < 4 ? 'Swipe to read more' : `${left}% more to read`;
        }
    };

    const scrollBy = (dy, smooth = true) => scroller.scrollBy({ top: dy, behavior: smooth ? 'smooth' : 'auto' });

    cue?.addEventListener('click', () => scrollBy(scroller.clientHeight * 0.8));
    scroller.addEventListener('scroll', sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(scroller);
    if (scroller.firstElementChild) ro.observe(scroller.firstElementChild);

    // Peek: once the text is on screen, nudge it up and back to show it moves.
    let peekTween = null;
    const peek = gsap.delayedCall(2.4, () => {
        sync();
        if (peeked || reducedMotion || !reader.classList.contains('has-more') || scroller.scrollTop > 4) return;
        peeked = true;
        peekTween?.kill();
        const state = { y: 0 };
        peekTween = gsap.timeline()
            .to(state, { y: 70, duration: 0.7, ease: 'power2.inOut', onUpdate: () => { scroller.scrollTop = state.y; } })
            .to(state, { y: 0, duration: 0.8, ease: 'power2.inOut', delay: 0.25, onUpdate: () => { scroller.scrollTop = state.y; } });
        if (cue) gsap.fromTo(cue, { scale: 1 }, { scale: 1.08, duration: 0.35, yoyo: true, repeat: 3, ease: 'power1.inOut' });
    });

    // Swipe anywhere on the panel (outside buttons and links) to scroll the text.
    let drag = null;
    const onDown = (e) => {
        if (e.pointerType === 'mouse' || e.target.closest('a, button, [data-reader-scroll]')) return;
        drag = { y: e.clientY, top: scroller.scrollTop, moved: false };
    };
    const onMove = (e) => {
        if (!drag) return;
        const dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dy) < 8) return;
        drag.moved = true;
        scroller.scrollTop = drag.top - dy * 1.4;
    };
    const onUp = () => { drag = null; };
    if (swipeArea) {
        swipeArea.addEventListener('pointerdown', onDown);
        swipeArea.addEventListener('pointermove', onMove);
        swipeArea.addEventListener('pointerup', onUp);
        swipeArea.addEventListener('pointercancel', onUp);
        swipeArea.addEventListener('pointerleave', onUp);
    }

    requestAnimationFrame(sync);

    const destroy = () => {
        peek.kill();
        peekTween?.kill();
        ro.disconnect();
    };
    /** New text in the same panel: back to the top, and peek again once it has settled. */
    destroy.reset = (delay = 1.4) => {
        peekTween?.kill();
        scroller.scrollTop = 0;
        peeked = false;
        peek.delay(delay).restart(true);
        requestAnimationFrame(sync);
    };
    return destroy;
}
