// Tiny DOM builder. Text always goes through textContent, never innerHTML.

type Child = Node | string | null | undefined | false;

interface Props {
  readonly class?: string;
  readonly attrs?: Readonly<Record<string, string>>;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  for (const [name, value] of Object.entries(props.attrs ?? {})) node.setAttribute(name, value);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function button(label: string, onClick: () => void, className?: string): HTMLButtonElement {
  const node = h('button', { class: className, attrs: { type: 'button' } }, label);
  node.addEventListener('click', onClick);
  return node;
}
