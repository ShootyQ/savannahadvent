export function makeSnow(container,count) {
  const flakes = document.createDocumentFragment();
  for (let index=0;index<count;index++) {
    const flake = document.createElement('i');
    const foreground = index%5 === 0;
    const duration = (foreground ? 17 : 23)+Math.random()*12;
    const size = (foreground ? 2.4 : 1)+Math.random()*(foreground ? 2 : 1.35);
    flake.className = 'snowflake';
    flake.style.left = Math.random()*101-2+'%';
    flake.style.setProperty('--size',size+'px');
    flake.style.setProperty('--opacity',String((foreground ? .30 : .18)+Math.random()*.25));
    flake.style.setProperty('--blur',foreground ? '1px' : '.42px');
    flake.style.setProperty('--drift',(12+Math.random()*64)+'px');
    flake.style.animationDuration = duration+'s';
    flake.style.animationDelay = -Math.random()*duration+'s';
    flakes.append(flake);
  }
  container.append(flakes);
}
