import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(
    SplitText,
    Flip,
    ScrollTrigger,
    ScrollToPlugin,
    DrawSVGPlugin,
    CustomEase,
    Draggable,
    InertiaPlugin,
    ScrambleTextPlugin,
    MotionPathPlugin,
);

CustomEase.create('silk', 'M0,0 C0.19,1 0.22,1 1,1');
CustomEase.create('curtain', 'M0,0 C0.76,0 0.24,1 1,1');
CustomEase.create('snap', 'M0,0 C0.12,0.9 0.18,1 1,1');

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reducedMotion) {
    gsap.globalTimeline.timeScale(6);
}

export {
    gsap,
    SplitText,
    Flip,
    ScrollTrigger,
    ScrollToPlugin,
    DrawSVGPlugin,
    CustomEase,
    Draggable,
    InertiaPlugin,
    ScrambleTextPlugin,
    MotionPathPlugin,
};
