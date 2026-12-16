import { isArray, forEach } from "./helpers";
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
    binding?.values?.onChange?.value?.(change, componentApi, binding.el?.el);
  });

  if (changes === true) {
    onInit.forEach((listener) => listener(componentApi, el));
  }
  onChange.forEach((listener) => listener(changes, componentApi, el));

  if (changes === false) {
    onRemove.forEach((listener) => listener(componentApi, el));
  }

  return componentApi;
}
