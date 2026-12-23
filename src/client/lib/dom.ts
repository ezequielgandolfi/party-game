type Child = Node | string | false | null | undefined;
type Props = Record<string, unknown>;

export function h(tag: string, props: Props = {}, ...children: Child[]): HTMLElement {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'html') el.innerHTML = String(value);
    else if (key === 'style') el.style.cssText = String(value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) if (child) el.append(child);
  return el;
}

export const replace = (el: Element, ...children: Child[]) => {
  el.textContent = '';
  for (const child of children) if (child) el.append(child);
};

/** Restarts a CSS animation class even when it is already applied. */
export function replay(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** "3:lie-0" -> "lie" */
export const sceneName = (scene: string) => scene.replace(/^\d+:/, '').split('-')[0];
