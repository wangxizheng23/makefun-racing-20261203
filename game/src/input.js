// Keyboard and mouse input. Arrow keys and WASD drive, Space boosts,
// Enter or click starts, R restarts, P pauses.
export function makeInput() {
  const keys = new Set();
  const input = {
    up: false,
    down: false,
    steer: 0,
    boost: false,
    pressedEnter: false,
    pressedRestart: false,
    pressedPause: false,
    clicked: false,
  };

  function refresh() {
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    input.boost = keys.has('Space');
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') event.preventDefault();
    if (!event.repeat) {
      if (event.code === 'Enter') input.pressedEnter = true;
      if (event.code === 'KeyR') input.pressedRestart = true;
      if (event.code === 'KeyP') input.pressedPause = true;
    }
    keys.add(event.code);
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });
  window.addEventListener('mousedown', () => {
    input.clicked = true;
  });

  // One-shot flags are consumed by the game loop each frame.
  input.consume = () => {
    const out = {
      enter: input.pressedEnter,
      restart: input.pressedRestart,
      pause: input.pressedPause,
      click: input.clicked,
    };
    input.pressedEnter = false;
    input.pressedRestart = false;
    input.pressedPause = false;
    input.clicked = false;
    return out;
  };

  return input;
}
