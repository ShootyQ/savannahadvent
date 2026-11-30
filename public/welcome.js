import {makeSnow} from './snowfall.js?v=11';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  makeSnow(document.querySelector('.snow'),64);
}
