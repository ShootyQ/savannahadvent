export function makeSnow(container,count) {
  const flakes = document.createDocumentFragment();
  for (let index=0;index<count;index++) {
    const flake = document.createElement('i');
    const foreground = index%5 === 0;
    const duration = (foreground ? 12 : 17)+Math.random()*11;
    const size = (foreground ? 4 : 1.8)+Math.random()*(foreground ? 2.5 : 1.7);
    flake.className = 'snowflake';
    flake.style.left = Math.random()*101-2+'%';
    flake.style.setProperty('--size',size+'px');
    flake.style.setProperty('--opacity',String((foreground ? .63 : .48)+Math.random()*.26));
    flake.style.setProperty('--blur',foreground ? '.68px' : '.24px');
    flake.style.setProperty('--drift',(12+Math.random()*64)+'px');
    flake.style.animationDuration = duration+'s';
    flake.style.animationDelay = -Math.random()*duration+'s';
    flakes.append(flake);
  }
  container.append(flakes);
}
