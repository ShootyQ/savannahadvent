export function makeSnow(container,count) {
  const flakes = document.createDocumentFragment();
  for (let index=0;index<count;index++) {
    const flake = document.createElement('i');
    const foreground = index%5 === 0;
    const duration = (foreground ? 9 : 14)+Math.random()*9;
    const size = (foreground ? 5.1 : 2.1)+Math.random()*(foreground ? 3.2 : 2.4);
    flake.className = 'snowflake';
    flake.style.left = Math.random()*101-2+'%';
    flake.style.setProperty('--size',size+'px');
    flake.style.setProperty('--opacity',String((foreground ? .72 : .53)+Math.random()*.27));
    flake.style.setProperty('--blur',foreground ? '.68px' : '.24px');
    flake.style.setProperty('--drift',(21+Math.random()*80)+'px');
    flake.style.animationDuration = duration+'s';
    flake.style.animationDelay = -Math.random()*duration+'s';
    flakes.append(flake);
  }
  container.append(flakes);
}
