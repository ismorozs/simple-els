import { UTIL_KEYS } from "./consts";
import { map, toDashCase } from "./helpers";

function shouldBeAddedToMarkupText(name: string) {
  return `It should be added to markup as @${toDashCase(name)}`;
}

export function throwIllegalBindingNameError(name: string) {
  throwError(
    `Binding @${name} can't be added in the markup, because this name is reserved by the library.\nOther reserved names: ${map(UTIL_KEYS, (_: any, v: string) => v)}`,
  );
}

export function throwNoDeclaredDependencyError(
  name: string,
  dependant: string,
) {
  throwError(
    `Dependency '${name}' is used for '${dependant}', but is not declared as a state value of the component.`,
  );
}

export function throwBindingNotDeclaredInMarkupError(name: string) {
  throwError(
    `Tried to change binding "${name}", but it is not declared in markup.\n${shouldBeAddedToMarkupText(name)}`,
  );
}

export function throwNoMountingPointError(
  createComponent: IComponentConsructor,
) {
  throwError(
    `Couldn't create a component because there is no mounting point. It may have been removed by another binding property.\nThe component's markup is\n${createComponent.markup?.outerHTML}`,
  );
}

function throwError(text: string) {
  throw new Error(text);
}
