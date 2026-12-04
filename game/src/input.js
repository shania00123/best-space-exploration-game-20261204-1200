// Keyboard and mouse, read as one drive record: thrust, turn, brake, boost, rover wheels,
// a mouse thrust toward the cursor, and one-shot actions for scan, land, pause, and upgrades.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_INTERACT = 8;
export const ACTION_UPGRADE_1 = 16;
export const ACTION_UPGRADE_2 = 32;
export const ACTION_UPGRADE_3 = 64;
export const ACTION_REPAIR = 128;

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let actions = 0;
  const pointer = { x: 0, y: 0, down: false, clicked: false, world: { x: 0, y: 0 } };

  function press(code) {
    if (code === 'Enter') actions |= ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    if (code === 'Space') actions |= ACTION_SCAN;
    if (code === 'KeyE') actions |= ACTION_INTERACT;
    if (code === 'Digit1') actions |= ACTION_UPGRADE_1;
    if (code === 'Digit2') actions |= ACTION_UPGRADE_2;
    if (code === 'Digit3') actions |= ACTION_UPGRADE_3;
    if (code === 'KeyR') actions |= ACTION_REPAIR;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) press(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    pointer.world = toWorld(pointer.x, pointer.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointer.down = true;
    pointer.clicked = true;
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  function drive() {
    const thrust = keys.has('KeyW') || keys.has('ArrowUp');
    const brake = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    return {
      thrust,
      brake,
      boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      turn: (right ? 1 : 0) - (left ? 1 : 0),
      mouseThrust: pointer.down,
      mouseWorld: pointer.world,
      roverUp: thrust,
      roverDown: brake,
      roverLeft: left,
      roverRight: right,
    };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const clicked = pointer.clicked;
    pointer.clicked = false;
    return clicked ? { x: pointer.x, y: pointer.y, world: { ...pointer.world } } : null;
  }

  return { drive, takeActions, takeClick, pointer };
}
