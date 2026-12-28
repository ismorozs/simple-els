import {
  forEach,
  isHTMLString,
  toDashCase,
  addEnding,
  isNumber,
  toCamelCase,
} from "./helpers";
import {
  BINDING_SIGN,
  UTIL_KEYS,
  FORM_TAGS,
  GLOBAL_CLASS_PREFIX,
  STATIC_CLASS_ATTRIBUTE,
} from "./consts";
import { addPopupLogic } from "./popup";
import { throwIllegalBindingNameError } from "./error";
import { createStateApi } from "./state";

const MARKUP_ACTIONS = {
  [UTIL_KEYS.VALUE]: ({ el, isFastApply }: IMarkupPointer, value: string) =>
    isFastApply && fastApply(el, value),
  value: ({ el }: IMarkupPointer, value: string) =>
    ((el as HTMLInputElement).value = value),
  text: ({ el }: IMarkupPointer, value: string) => (el.textContent = value),
  html: ({ el }: IMarkupPointer, value: string) => (el.innerHTML = value),
  attrs: (markupPointer: IMarkupPointer, attrs: Record<string, string>) =>
    changeAttributes(markupPointer, attrs),
  style: ({ el }: IMarkupPointer, styles: Record<string, string>) =>
    changeStyles(el, styles),
  class: (markupPointer: IMarkupPointer, classes: Record<string, boolean>) =>
    changeClasses(markupPointer, classes),
};

export function cloneHTMLMarkup(markup: string) {
  const markupStr = isHTMLString(markup.trim())
    ? markup
    : document.querySelector(markup)?.innerHTML;
  return convertStringToHTML(markupStr as string);
}

function convertStringToHTML(markupString: string) {
  const parser = new DOMParser();
  const parsedDocument = parser.parseFromString(markupString, "text/html");
  return parsedDocument.body.firstElementChild;
}
export function gatherBindings(
  componentHTML: HTMLElement,
  templateId: string,
  isDefineStage?: boolean,
) {
  const bindings: IMarkupPointers = {};

  walkNodes(componentHTML, (HTMLNode: HTMLElement) => {
    const { name, ...binding } = extractBinding(
      HTMLNode,
      templateId,
      isDefineStage,
    );
    if (name) {
      bindings[name] = {
        ...binding,
        templateId,
      };
    }
  });

  return bindings;
}

function extractBinding(
  el: HTMLElement,
  templateId: string,
  isDefineStage?: boolean,
): IMarkupPointer {
  let binding = {};
  const attrs: Record<string, string | boolean | null> = {};
  const classes: string[] = [];
  const staticClasses = extractStaticClasses(el, isDefineStage!);

  const attributes = el.getAttributeNames();
  for (const attr of attributes) {
    if (attr.startsWith(BINDING_SIGN.CLASS)) {
      (isDefineStage && (attrs[attr] = true)) || el.removeAttribute(attr);
      handleClassBinding(
        el,
        templateId,
        attr.slice(BINDING_SIGN.CLASS.length),
        classes,
      );
      continue;
    }

    if (attr.startsWith(BINDING_SIGN.BEHAVIOR)) {
      const name = attr.slice(BINDING_SIGN.BEHAVIOR.length);
      if (Object.values(UTIL_KEYS).includes(name)) {
        throwIllegalBindingNameError(name);
      }
      (isDefineStage && (attrs[attr] = true)) || el.removeAttribute(attr);
      binding = { name, el };
      handleClassBinding(el, templateId, name, classes);
      continue;
    }

    if (attr.startsWith(BINDING_SIGN.COMPONENT)) {
      (isDefineStage && (attrs[attr] = true)) || el.removeAttribute(attr);
      binding = {
        name: attr.slice(BINDING_SIGN.COMPONENT.length),
        el,
        placeholder: el,
        isComponent: true,
      };
      continue;
    }

    attrs[attr] = el.getAttribute(attr);
  }

  return { ...binding, classes, attrs, staticClasses } as IMarkupPointer;
}

function extractStaticClasses(el: HTMLElement, isDefineStage: boolean) {
  let staticClasses = el.getAttribute("class") || "";
  if (isDefineStage) {
    el.setAttribute(STATIC_CLASS_ATTRIBUTE, staticClasses);
  } else {
    staticClasses = el.getAttribute(STATIC_CLASS_ATTRIBUTE) as string;
    el.removeAttribute(STATIC_CLASS_ATTRIBUTE);
  }

  return staticClasses;
}

function handleClassBinding(
  el: Element,
  templateId: string,
  classesString: string,
  classes: string[],
) {
  const classNames = classesString
    .split(BINDING_SIGN.CLASS)
    .map((cls) => `${templateId}${cls}`);

  el.classList.add.apply(el.classList, classNames);
  classes.push.apply(classes, classNames);
}

export function walkNodes(node: HTMLElement, cb: (node: HTMLElement) => void) {
  cb(node);

  Array.prototype.slice.call(node.children).forEach((el) => walkNodes(el, cb));
}

export function applyToMarkup(
  elData: IMarkupPointer,
  type: string,
  value: any,
) {
  elData && MARKUP_ACTIONS[type] && MARKUP_ACTIONS[type](elData, value);
}

function changeAttributes(
  { el, attrs }: IMarkupPointer,
  dynamicAttrs: Record<string, string>,
) {
  const newAttrs = {
    ...attrs,
    class: el.className,
    style: el.style.cssText,
    ...dynamicAttrs,
  };

  for (const name of el.getAttributeNames()) {
    if (!newAttrs[toCamelCase(name) as keyof typeof newAttrs]) {
      el.removeAttribute(name);
    }
  }

  Object.entries(newAttrs).forEach(([k, v]) =>
    el.setAttribute(toDashCase(k), v?.toString()),
  );
}

function changeStyles(el: HTMLElement, styles: Record<string, string>) {
  forEach(styles, (k, v) => {
    el.style.setProperty(toDashCase(k), addEnding(v, "px", isNumber(v)));
  });
}

function changeClasses(
  { el, classes, staticClasses, templateId }: IMarkupPointer,
  dynamicClasses: Record<string, boolean>,
) {
  el.classList.value = classes!
    .concat(
      Object.entries(dynamicClasses)
        .filter(([k, v]) => v)
        .map(([k]) => k)
        .map((cls) =>
          cls.startsWith(GLOBAL_CLASS_PREFIX)
            ? cls.slice(GLOBAL_CLASS_PREFIX.length)
            : `${templateId}${toDashCase(cls)}`,
        ),
    )
    .concat([staticClasses!])
    .join(" ");
}

export function setupEventListener(
  el: HTMLElement,
  type: string,
  cb: (e: Event, state: IStateAPI) => void,
  state: IState,
) {
  const fn = (e: Event) => cb(e, createStateApi(state));

  el.addEventListener(type, fn);
}

export function removeChildMarkup(state: IState, idx: number) {
  const { children, el } = state.parentBinding as IBinding;
  const markup = state.el;

  if (children.length === 1 && el) {
    markup?.parentNode?.replaceChild(el.placeholder as Node, markup);
    el.el = el.placeholder!;
    return;
  }

  if (idx === 0) {
    el.el = markup?.nextSibling as HTMLElement;
  }

  markup?.parentNode?.removeChild(markup);
}

export function addChildMarkup(
  parentNode: Element,
  component: IComponentWithState,
  options: IComponentCreateOptions,
) {
  const { markup, styles, id } = component;
  const { isNoShadow, nextNode, placeholder, isPopup } = options;

  let el;

  if (isNoShadow) {
    el = markup;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, ...styles];
  } else {
    el = document.createElement("div");
    const host = el.attachShadow({ mode: "open" });
    host.adoptedStyleSheets = styles;
    host.appendChild(markup);
  }

  if (placeholder) {
    parentNode.replaceChild(el, placeholder);
  } else if (nextNode) {
    parentNode.insertBefore(el, nextNode);
  } else {
    parentNode.appendChild(el);
  }

  if (isPopup) {
    addPopupLogic(markup as HTMLElement, { ...options, id });
  }
}

function fastApply(el: HTMLElement | HTMLInputElement, value = "") {
  if (FORM_TAGS.includes(el.tagName)) {
    (el as HTMLInputElement).value = value;
  } else {
    el.textContent = value;
  }
}
