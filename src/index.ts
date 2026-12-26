import {
  prepareStateSettings,
  updateTemplateMarkup,
  setupComponentMarkup,
  getValues,
} from "./state";
import { addChildMarkup, cloneHTMLMarkup, gatherBindings } from "./html";
import { prepareStyles } from "./styles";
import { isObject, copy, isFunction, map, uid, isDOMElement } from "./helpers";
import { combineState, combineTemplates } from "./combine";
import { runStateChangeListeners } from "./lifecycle";

function createTemplate(
  markupStr: string | ICombineComponentsFunction,
  stateBehaviour: IUserStateBehavior,
  styleSheets: string,
  parentId: string,
) {
  const id = parentId || uid();
  const [markup, childrenState] = isFunction(markupStr)
    ? combineTemplates(markupStr as ICombineComponentsFunction, id)
    : [cloneHTMLMarkup(markupStr as string), {} as Record<string, IBinding>];

  const [state, styles] = isObject(stateBehaviour)
    ? [prepareStateSettings(stateBehaviour), prepareStyles(id, styleSheets)]
    : [
        prepareStateSettings({} as IUserStateBehavior),
        prepareStyles(id, stateBehaviour as unknown as string),
      ];

  const isAnonymous = !Object.keys(state).length || !!parentId;

  combineState(state, childrenState);

  const boundElements = gatherBindings(markup as HTMLElement, id, true);
  updateTemplateMarkup(boundElements, state);

  const allStyles = map(childrenState, (_, v) => v)
    .map((v: IBinding) => v.createComponent?.styles)
    .reduce(
      (allStyles: CSSStyleSheet[], styles: CSSStyleSheet) =>
        allStyles.concat(styles),
      [],
    )
    .concat(styles);

  const template: ITemplate = {
    id,
    markup,
    state,
    styles: allStyles,
    isAnonymous,
  };

  return Object.assign(
    (
      stateValues: IStateChangeArgs,
      target: HTMLElement,
      options: IComponentCreateOptions,
    ) => createComponent(template, stateValues, target, options),
    {
      ...template,
      onChange: (handler: IBindongOnChangeHandler) =>
        state.onChange.push(handler),
      onInit: (handler: IBindongOnInitHandler) => state.onInit.push(handler),
      onRemove: (handler: IBindongOnInitHandler) =>
        state.onRemove.push(handler),
      asPopup: (options: IComponentCreateOptions) =>
        createComponent(template, {}, document.body, {
          ...options,
          isPopup: true,
        }),
    },
  );
}

function createComponent(
  template: ITemplate,
  values: IStateChangeArgs,
  target: Element = {} as Element,
  options: IComponentCreateOptions = {},
) {
  const [stateValues, mountPoint, createOptions] = isDOMElement(values)
    ? [{}, values, target]
    : [values, target, options];

  if (template.isAnonymous) {
    copy(template.state, prepareStateSettings(stateValues, true));
  }

  const markup = template.markup?.cloneNode(true) as Element;
  const state = copy({}, template.state) as IState;
  state.parentState = (createOptions as IComponentCreateOptions).parentState;
  state.parentBinding = (createOptions as IComponentCreateOptions).parentBinding;
  state.el = markup;

  const boundElements = gatherBindings(markup as HTMLElement, template.id);
  const api =
    state &&
    setupComponentMarkup(
      boundElements,
      state,
      template.isAnonymous
        ? getValues(prepareStateSettings(stateValues))
        : stateValues,
    );

  const component = { api, ...template, markup, state };

  if (mountPoint) {
    return append(mountPoint as Element, component, createOptions);
  }
}

export function append(
  parentNode: Element,
  component: IComponentWithState,
  options: IComponentCreateOptions = {},
) {
  addChildMarkup(parentNode, component, options);

  const { state } = component;
  state.isRendered = true;

  return runStateChangeListeners(true, state);
}

export default createTemplate;
