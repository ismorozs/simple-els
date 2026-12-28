import { isArray, forEach, flattenObjects } from "./helpers";
import { getStateBindings, createStateApi } from "./state";

export function runStateChangeListeners(
  changes: string[] | boolean,
  state: IState,
) {
  const { onChange, onInit, onRemove, el } = state;

  const bindings = getStateBindings(state);
  const componentApi = createStateApi(state);
  forEach(bindings, (name, binding) => {
    if (isArray(changes) && !(changes as string[]).includes(name)) {
      return;
    }

    const change = isArray(changes) ? [name] : changes;
    state.actions = {
      ...state.actions,
      ...binding?.values?.onChange?.value?.(change, componentApi, binding.el?.el)
    };
  });

  if (changes === true) {
    state.actions = flattenObjects(
      onInit.map((listener) => listener(componentApi, el)),
    );
  }

  state.actions = {
    ...state.actions,
    ...flattenObjects(
      onChange.map((listener) => listener(changes, componentApi, el))
    )
  }

  if (changes === false) {
    onRemove.forEach((listener) => listener(componentApi, el));
  }

  return componentApi;
}
