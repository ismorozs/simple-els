# Simple Els
Create UI components of any complexity, appearance, and behavior using basic JS types and a minimal API. Reactive declarations as the library's cornerstone. No compilers or additional environment setups. Ideal for popups

## How to install and prepare
Install the library through
```sh
npm install simple-els
```
then import with
```js
import create from 'simple-els'
```
in your script file.
  
    
## Contents
1. [Basic usage](#basics)  
[1.1 Creating component](#basics)  
[1.2 Defining component state and behavior](#definingbehavior)  
[1.3 Short-form defninition](#fast-bindings)  
[1.4 Dynamic reevaluation/changing element's contents and appearance  
(```text```, ```value```, ```html```, ```class```, ```style```, ```attrs```)](#reactivefunction)  
[1.5 Component manipulation (```ComponentAPI```)](#componentapi)  
[1.6 Attaching created component](#component)  
[1.7 Example](#basicexample)  
2. [Combining components](#nesting)  
[2.1 Basic nesting](#nesting)  
[2.2 Creating components with different values](#nesting-with-params)  
[2.3 Anonymous components/templates](#anonymous-components)  
[2.4 Conditional rendering](#conditional-rendering)  
[2.5 Unique identifiers](#unique-identifiers)  
3. [Lifecycle hooks (```onChange```, ```onInit``` and  ```onRemove```)](#lifecycle)  
4. [Component's instance methods (```ComponentActions```)](#compnent-actions)
5. [Passing the parent's logic down to children](#passing-logic)
6. [Child-to-parent communication (```send```/```onMessage```)](#communication)  


## Creating component <a name="basics"></a>

Library exports only one function ```create```, which creates components that will subsequently be added to the page.  

Signature:
```js
create (String ComponentMarkup, Object ComponentState, String ComponentStyles) => Component
```
Where:  
```CompnentMarkup``` - string of HTML format, in which you can add special ```@``` or ```.``` attributes that will make the component more alive.  
```@``` creates a pointer to an HTML element and binds it to the ```ComponentState```, thus making it possible to change its appearance and contents dynamically (let's call those pointers bindings from now on). It also adds an encapsulated classname to that element  
```.``` only adds a classname.  

Classes from external files are added the usual way through ```class``` attribute. As are any standard HTML spec attributes.
```js
`
  <div .class1 class="externalClass">
    <p @binding1 .class1 ></p>
    <p @binding2 .class3 title="Hello"></p>
    <a @binding3 .class2.class3 ></a>
  </div>
`
```
```ComponentState``` - object describing the component's state and bound elements' appearance, and behavior.  
```js
{
  binding1: { ... },
  binding2: { ... },
  binding3: { ... },
}
```
```ComponentStyles``` - CSS string with styles for the component; class names get encapsulated, so don't worry about name collision.
```js
`
  .class1 { ... }
  .class2 { ... }
  .class3 { ... }
`
```
  
Function call returns a ```Component``` object that can be called to be attached to the DOM or combined into another component.

## Defining component state and behavior (```ComponentState```) <a name="definingbehavior"></a>
To start describing dynamic behavior and appearance of HTML elements, binding keys in ```ComponentState``` must be given exactly the same names as attributes assigned to such elements in ```ComponentMakup``` only without a ```@``` sign.  

|Key in ```ComponentState```| corresponding attribute in ```ComponentMarkup``` |
|---|---|
| ```binding1``` | ```@binding1```| 
| ```binding2``` | ```@binding2```| 
| ```binding3``` | ```@binding3```| 
| ... | ... | 
  
### Naming conventions considerations
The library doesn't actually acknowledge capital letters for ```@``` and ```.``` attributes, and it will forcibly convert them to lowercase, as interpreters usually do for attributes in HTML.  
For example, a camel-cased literal like ```bindnigName``` will be turned into ```bindingname``` on its own at the end, probably causing some confusion.  
To avoid such confusion, use kebab-case notation for those attributes in ```ComponentMarkup``` if you want to have long expressive binding names.
  
  

Kebab-cased binding attributes in ```ComponentMarkup``` will be mapped to camel-cased keys in ```ComponentState```  
  


|Key in ```ComponentState```| corresponding attribute in ```ComponentMarkup``` |
|---|---|
| ```bindingName``` | ```@binding-name```|
| ```manyWordsBindingName``` | ```@many-words-binding-name```|
---

```ComponentState``` object may as well hold any number of state values for different utility purposes that are not bound to any markup.  
  
And a few special optional keys for functions [```onChange```, ```onInit``` and ```onRemove```](#lifecycle) for handling the component's state changes and [```onMessage```](#communication) for communication with child components.  
The general form of the ```ComponentState``` object:
```js
{
  stateValue1: { ... },
  stateValue2: { ... },
  stateValue3: { ... },
  ...
  binding1: { ... },
  binding2: { ... },
  binding3: { ... },
  ...
  onChange?: StateChangeHandler(Array|Boolean changes, ComponentAPI, HTMLElement markup) => ComponentActions
  onInit?: StateInitHandler(ComponentAPI, HTMLElement markup) => ComponentActions
  onRemove?: StateRemoveHandler(ComponentAPI, HTMLElement markup) => void
  onMessage?: MessageHandler(Any message, ComponentAPI, ChildrenAPI) => void
}

```


Each binding can have one or more of the following properties:
```js
  binding {
    _: Any | ReactiveFunction (...dependencies) => Any
    value: String | ReactiveFunction (...dependencies) => String
    text: String | ReactiveFunction (...dependencies) => String
    html: String | ReactiveFunction (...dependencies) => String
    attrs: Object | ReactiveFunction (...dependencies) => Object
    style: Object | ReactiveFunction (...dependencies) => Object
    class: Object | ReactiveFunction (...dependencies) => Object
    ...
    eventName1: EventHandler (event, ComponentAPI) => void
    eventName2: EventHandler (event, ComponentAPI) => void
    eventName3: EventHandler (event, ComponentAPI) => void
    ...
    onChange?: StateChangeHandler (Array|Boolean changes, ComponentAPI, HTMLElement markup) => ComponentActions
  }
```
| Key | What it represents in HTML element |
|---|---|
|```value```| ```value``` property |
|```text```| ```textContent``` property |
|```html```| ```innerHTML``` property |
|```attrs```| Object of attribute names and values |
|```style```| Object of CSS properties and corresponding values |
|```class```| Object of classes represented as keys, and values as booleans to determine their application to the element |
|...|...|
|```eventName```| Event to listen to on the element; can be any legitimate event name |

```EventHandler``` is a usual event handler function, with the first argument a standard ```Event``` object, and the second ```ComponentAPI```; see [Component manipulation (```ComponentAPI```)](#componentapi)  
  

State values, of course, can't have properties related to markup.
```js
  stateValue {
    _: Any | ReactiveFunction (...dependencies) => Any,
    onChange?: StateChangeHandler (Array|Boolean changes, ComponentAPI, HTMLElement markup) => void
  }
```

```_``` holds the internal value of the named state/binding, and it doesn't directly affect any markup. But it can consequently be used as an argument to  ```ReactiveFunction```s to reevaluate other values or HTML-related properties.  
  
    
```onChange``` - state listener callback that fires up each time ```_``` value of the binding changes. (more details at [Lifecycle hooks](#lifecycle))  

## Short-form defninition <a name="fast-bindings"></a>  
You can define a binding in the short key-value form if you want to just display a value on the screen. 
```js
bindingName: 'Default value' /* =>
bindingName: {
  _: 'Default value',
  text: (bindingName) => bindingName,
  value: (bindingName) => bindingName
}
*/
```
```js
stateName: 'Other default value', /* => 
stateName: {
  _: 'Other default value'
}
*/
```
There are also short forms for all other keys
```js
bindingName_click: () => { console.log("Click!") }
// bindingName: { click: () => { console.log("Click!") } }
bindingName_style: () => ({ fontSize: 14 })
// bindingName: { style: () => ({ fontSize: 14 }) }

// ...
```

## Dynamicly changing elements' contents and appearance (```text```, ```value```, ```html```, ```class```, ```style```, ```attrs```) <a name="reactivefunction"></a>
Binding properties can change automatically with the help of ```text```, ```value```, ```html```, ```class```, ```style```, ```attrs``` keys and ```ReactiveFunction```s assigned to them,  
when one or more other binding/state values on the component change.  
To declare one property's dependency on the other, put its name in the ```BindingNames``` arguments list of the ```ReactiveFunction```.  
```js
ReactiveFunction (...BindingNames[]) => ComputedValue
```
```BindingNames``` is a list of arguments whose values will be retrieved from the ```_``` keys of the corresponding bindings or state values in the component.  

```js
{
  a: 'Hello, ', // => a { _: 'hello' }
  b: {
    _: 'World!'
  },
  /*
    Extract '_' key values from 'a' and 'b' and calculate a new value for 'c'
    which will be put inside c._ key as well

    c._ = a._ + b._
  */
  c: (a, b) => a + b  /* =>
  Normalized form: { _: (a, b) => a + b }
  Resulting value: { _: "Hello, World!" }
  */
  x: 10,
  y: 20,
  d: {
    text: (a, b, c) => `Text that changes depending on ${a}, ${b} and ${c} values`,
    class: (x, y) => ({ dynamicClassName: x < y }),
    style: (x, y) => ({ padding: a, margin: b }),
  },

  link: {
    html: (c) => `<strong>${c}</strong>`,
    attrs: (a, b) => ({ href: `http://example.com/${a}${b}` })
  },

  formInput: {
    value: (b) => b
  }
}
```
The type of returning ```ComputedValue``` depends on which binding property it evaluates for.

```js
binding/stateValue {
  _: ReactiveFunction (...BindingNames[]) => Any
```
Any value is valid for ```_```, because it won't apply to markup, and it is used only for internal state calculations.
```js
  text: ReactiveFunction (...BindingNames[]) => String
  html: ReactiveFunction (...BindingNames[]) => String
  value: ReactiveFunction (...BindingNames[]) => String
```
```text```, ```html``` and ```value``` must return strings. Because how else would they be applied to markup and change an element's contents.  

```value``` key is applied to form inputs
```js
  class: ReactiveFunction (...BindingNames[]) => { 
    className1: Boolean,
    className2: Boolean,
    className3: Boolean,
    ...
    $globalClassName1: Boolean,
    $globalClassName2: Boolean,
    $globalClassName3: Boolean,
  }
```
```class``` must return an object with keys as classnames and values as booleans to determine if the corresponding class should be applied to the element.  

Because the component's classes are encapsulated and get prefixed internally, if you want to use global classes from an external CSS library or file, you should append ```$``` to those classnames to distinguish them.

```js
  attrs: ReactiveFunction (...BindingNames[]) => {
    attributeName1: String,
    attributeName2: String,
    attributeName3: String,
    ...
  }
```
For ```attrs```, keys are attribute names and values are corresponding attribute values.

```js
  style: ReactiveFunction (...BindingNames[]) => {
    CSSStyleProperty1: String|Number,
    CSSStyleProperty2: String|Number,
    CSSStyleProperty3: String|Number,
    ...
  }
}
```
For ```style```, keys are CSS style properties and values are corresponding properties' values.  
If the CSS style property's value should be described in pixels, simply a numeric value can be assigned.
 
## Component manipulation (```ComponentAPI```) <a name="componentapi"></a>
Through ```ComponentAPI``` object, you can manage created components.  
Its methods and properties are:
|Name | What does|
|---|---|
|```.get()```|returns all the component's values (```_``` keys) at the moment of the call|
|```.set(Object newValues)```|sets new values for the component's state from the ```newValues``` object|
|```.send(Any message)```|sends a ```message``` to the parent components (see [Child-to-parent communication](#communication)) |
|```markup```|map of all the component's bound DOM elements |

## Attaching created component <a name="component"></a>
After a ```Component``` is ```create```d, it can actually be attached to the DOM with the use of such calls:
```js
Component(Node el) => ComponentAPI
```
attaches ```Component``` to the DOM inside ```el```
```js
Component(Object newValues, Node el) => ComponentAPI
```
changes ```Component``` state to ```newValues```, and then attaches it to the DOM inside ```el```   
```js
Component(Object newValues, Node el, createOptions {}) => ComponentAPI
```
changees ```Component``` state to ```newValues```, attaches it to the DOM inside ```el```, and also applies special ```createOptions``` on creation.  

For now, there is only one flag to use, ```isNoShadow``` with which you can create components without usage of ```Shadow DOM``` feature.    

You can also turn ```Component``` into a popup with
```js
Component.asPopup({
  left // initial position (number or 'center')
  top // initial position (number or 'center')
  bottom // initial position (number or 'center')
  right // initial position (number or 'center')
  handle // selector of the element to hold and move the popup around
  closeButton // selector of the element to close the popup on click
}) => ComponentAPI
```
All keys to the ```asPopup``` method are optional.  

If no ```left``` or ```right``` position is specified, ```left``` defaults to 'center'  

If no ```top``` or ```bottom``` position is specified, ```top``` defaults to 'center'
  
## Example: <a name="basicexample"></a>
```js
create(
  // attach handle and someclass classes to the <div> element
  // bind <p> element to the key 'a' in the state
  // bind <span> to the key 'b' in the state, and attach class1, class2, class3 to its classlist
  // bind <button> to the key 'c' in the state
  // bind the second <p> element to the key 'fast'
  // assign <input> element @fast-calculated attribute which will match the 'fastCalculated' key
  `<div .handle .someclass  >
    <p @a ></p>
    <span @b .class1.class2.class3 ></span>
    <button @c >back to who?</button>
    <p @fast></p>
    <input @fast-calculated /></p>
  </div>`,

  {
    fast: "Fast form of binding definition requires only a primitive value form to be displayed",

    a: {
      // give a some default value, it doesn't change markup directly
      _: "Hello",
      // make the text of <p> change to what the text function evaluates to
      // text function is reactive and depends on 'a', so it reevaluates each time 'a' changes
      text: (a) => `${a}, world!`,
      // add 'click' event listener on <p> element
      click: (event, state) => {
        const { a } = state.get();
        console.log(a); // "Hello"
        // set new value to 'a', which will cause the text function to reevaluate and make text of <p> change
        state.set({ a: "Greetings" });
      },
    },

    // @fast-calculated in markup translates to 'fastCalculated' in definition object
    fastCalculated: (a) => `${a}, again!!!`,

    // a simple state variable, doesn't have to be attached to DOM
    isSpanHovered: false,

    b: {
      _: "to you",
      // change text of <span> depending on 'a' and 'b' variables
      text: (a, b) => `${a} back ${b}`,
      // change styles
      style: (isSpanHovered) => ({
        backgroundColor: (isSpanHovered && "#FA9D9D") || "#EBFA9D",
      }),
      // keys for events have the same name as the browser events themselves
      mouseenter: (e, state) => {
        state.set({ isSpanHovered: true });
      },
      mouseleave: (e, state) => {
        state.set({ isSpanHovered: false });
      },
    },

    c: {
      click: (_, { get, set }) => {
        const { b } = get();
        set({ b: (b === "to you" && "from me") || "to you" });
      },
      // change attributes on the <button> with @c binding
      // attributes are returned in the form object
      attrs: (isSpanHovered) =>
        (isSpanHovered && { disabled: isSpanHovered }) || {},
      // change classes
      // classes are returned in the form of array
      class: (b) => (b === "from me" && ["bigButton"]) || [],
    },
  },

  // styles
  // one of the classes is added by default through markup, and another is added and removed dynamically
  `
  .someclass {
    padding: 5px;
    background-color: white;
    font-weight: bold
    border: 2px solid black;
  }

  .bigButton {
    display: inline-block;  
    padding: 10px;
    font-size: 14px;
    font-weight: bold;
  }
`,
  // top or bottom are not specified so that the popup will be vertically centered
  // popup will be movable by element with .handle class
).asPopup({ right: 100, handle: ".handle" });
```
## Nesting Components <a name="nesting"></a>
Components composed of other components are ```create```d almost the same way, only this time the first argument is a function.
```js
create (
  CombineComponents (
    InjectComponent (
      Component component,
      Object|Object[]|ReactiveFunction componentValue
    ) => componentMountingPoint
  ) => markupWithBidings,
  Object ComponentStateAndBehavior,
  String styles
) => Component
```
In the end, ```CombineComponents``` function still returns ```markupWithBidings```. But this version will include markup with mounting points for the components.  
  
  
So you write your usual markup as the return value of ```CombineComponents``` function, and at any point where you want to add an existing component, you do it with:  
```js
InjectComponent (Component component, Object|Object[]|ReactiveFunction componentValue) => componentMountingPoint
```
Where:  
```component``` - variable holding the component itself, as simple as that.  
```componentValue``` (optional) - value for the injected component; can be either an object or an array of objects if you want to add multiple components of the same kind. Or the value can be a ```ReactiveFunction```, which would mean that components will change depending on some outer conditions.  

Simplest example:
```js
const A = create(`<span>Hello</span>`);
const B = create(`<span>World</span>`);
create((inject) => `
  <div>
    ${inject(A)}, ${inject(B)}!
  </div>
`
).asPopup();
/* =>
  <div>
    <span>Hello</span>, <span>World</span>
  </div>
*/
```

## Creating components with different binding values <a name="nesting-with-params"></a>
To create the same components with different binding values. Put those values as a second argument to ```InjectComponent``` function.
In the form of an object, an array of objects, or ```ReactiveFunction```.
```js
const Span = create(
  `<span @text></span>`,
  {
    text: {
      text: (text) => text,
      click: (e, { get }) => alert(get().text),
    },
  },
  ` .text { padding-left: 5px }`,
);
create(
  (inject) => `
  <div>
    ${inject(Span, { text: "Hello" })},
    ${inject(Span, { text: "World" })}!
    <div>
      ${inject(
        Span,
        ["one", "two", "three"].map((text) => ({ text })),
      )}!
    </div>
    <div>
      ${inject(Span, (texts) => texts.map((text) => ({ text })))}!
    </div>
  </div>
`,
  {
    texts: ["a", "b", "c", "d"],
  },
).asPopup();
```

## Anonymous components/templates <a name="anonymous-components"></a>
For repeatable views that don't require particular logic, or if you just don't feel like creating another full-fledged component, use an anonymous one.

```js
create((inject) => `
  <ul>
    ${inject(`
      <li .list-item @item></li>
    `, (num) =>
        Array(num).fill().map((_, i) =>
          ({ item: `Item: ${i}` })))}
  </ul>
`, {
  num: 10,
}, `
  .list-item {
    font-size: 20px;
  }
`).asPopup(); /* =>
  <ul>
    <li class="list-item item">Item 0</li>
    <li class="list-item item">Item 1</li>
    <li class="list-item item">Item 2</li>
    ...
</ul>
*/
```
Class names of anonymous components are scoped to the main component.  
Short binding notation is a good fit for situations where only data display is required.  

  
Anonymous components can be nested in one another as well:
```js
create(
  (inject1) => `
  <div .container>
    ${inject1(
      (inject2) => `
        <div .row>
          ${inject2(
            `
            <div @cell></div>
          `,
            (matrix, rowNum) =>
              // remember, the data structure may not be initialized yet
              // check it existence beforehand
              matrix?.[rowNum]?.map((cell, colNum) => ({
                cell,
                colNum,
                cell_mouseover: (e, { get }) => console.log(get()), // { matrix, rowNum, colNum... }
                cell_click: (e, { set }) => set({ cell: "O" }),
                cell_contextmenu: (e, { set }) => {
                  e.preventDefault();
                  set({ cell: "X" });
                },
              })),
          )}
        </div>
      `,
      (matrix) => matrix?.map((row, i) => ({ row, rowNum: i })),
    )}
  </div>
`,
  {
    matrix: [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ],
  },
  `
  .container { background: white; padding: 20px; }
  .row { display: flex; border: 2px solid #C31FFF; padding: 3px; gap: 3px; }
  .cell { flex: 33%; border: 2px solid #FF1F5B; padding: 3px; cursor: pointer; }
  `,
).asPopup();
```
Nested anonymous components have copies of the values of all their parents in addition to their own.  
But changing those values in a child won't change them in the parents, because they are still separate components with separate scopes.  
Employ [a child-to-parent communication mechanism](#communication) for that.  

## Conditional rendering <a name="conditional-rendering"></a>
Display content only if a condition requires so. To do that, return a negative primitive or an empty ```Array``` from a ```ReactiveFunction```.
```js
const Span = create(`<span>Hello</span>`);
create((inject) => `
  <div>
    ${inject(Span, () => null)}
    ${inject(Span, () => [])}
    ${inject(Span, () => '')}
    ${inject(Span, () => true)}
  </div>
`).asPopup() /* =>
  <div>
    <span>Hello</span>
  </div>
*/
```

## Unique component identifier <a name="unique-identifiers"></a>
If you are going to use ```ReactiveFunction``` to calculate values for the children component list, the alghorithm will try to compare new and previous values and then find the most optimal way to update the existing children list.  
But the more complex the state of the component will get, and the more side effects it will keep inside, the harder it will become for the alghorithm to rightfully differentiate one component from another based on just incoming values. Which in the end may cause some undesireable outcomes.  
Giving each component a unique identifier will help very much in understanding what is changed, what is removed, and what is added. 

To return an array of values with unique identifiers, return it in two-dimensional form, where the first slot will be filled with the component's values and the second with some unique value that should identify that component.
```js
ReactiveFunction (...dependencies) => [
  [Object componentValues1, Any uniqueId1],
  [Object componentValues2, Any uniqueId2],
  [Object componentValues3, Any uniqueId3],
  ...
]
```

### Example:
```js
const P = create(
  `<p @t .main ></p>`,
  {
    t: {
      _: "Default value",
      text: (t) => t,
    },
  },
  `.main { border: 1px solid #B638FF; padding: 5px; margin: 5px }`,
);

create(
  (inject) => `
  <div .main >
    Dynamic P array length: <input @num type="number" min="0" /><br>

    Inject a single P component with default values 
    <div .container>
      ${inject(P)}
    </div>
    
    Give a static value from the outside 
    <div .red.container>
      ${inject(P, { t: "Value from outside" })}
    </div>
    
    Give a static array of objects as the value meaning there will be multiple components 
    <div .green.container>
      ${inject(P, [{ t: "Value 1" }, { t: "Value 2" }])}
    </div>

    Give a function as the value that will return a dynamically changing array 
    <div .blue.flex.container>
      ${inject(P, (num) =>
        /* 
        Returning array can be two-dimensional in which case
        the first slot is the component value and the second is a unique component identifier.
        It will help differentiate new and previous values for effective children updating
      */
        Array(num)
          .fill()
          .map((_, i) => [{ t: `Value ${i}` }, i]),
      )}
    </div>

    Same as above only anonymous component this time 
    <div .blue.flex.container>
      ${inject(
        /*
          Anonymous components share the same class namespace as their parent.
          Binding @value is created on the fly and will map to the values
          returned from ReactiveFunction
        */
        (inject2) => `
        <div>
          <p @value .class-from-outer-scope></p>
          ${
            /* Inserting a standard component inside the anonymous one */
            inject2(P, (num) => ({ t: `Total: ${num}` }))
          }
        </div>`,
        (num) =>
          Array(num)
            .fill()
            .map((_, i) => [{ value: `Value ${i}` }, i]),
      )}
    </div>
  </div>
`,
  {
    num: 1,
    num_value: (num) => num,
    num_change: (e, { set }) => set({ num: +e.target.value }),
    num_keyup: (e, { set }) => set({ num: +e.target.value }),
  },
  `
  .num { margin-top: 5px; margin-bottom: 20px }
  .main { background-color: white; padding: 10px }
  .red { border: 3px solid #FF5A38 }
  .green { border: 3px solid #38FF6D }
  .blue { border: 3px solid #3845FF }
  .flex { display: flex; flex-wrap: wrap }
  .container { margin-top: 10px; margin-bottom: 20px }
  .class-from-outer-scope { border: 1px solid #B638FF; padding: 5px; margin: 5px }
`,
).asPopup();

```


## Lifecycle hooks (```onChange```, ```onInit``` and ```onRemove```) <a name="lifecycle"></a>
These are responsible for tracking and responding to any changes in the component's state and lifecycle.  
They can be added at the time of component definition inside the aforementioned ```ComponentState``` object.  
```js
ComponentState {
  ...
  onInit: StateInitHandler,
  onChange: StateChangeHandler,
  onRemove: StateRemoveHandler,
}
```
Or with the method calls on the already created ```Component``` itself:
```js
Component.onInit(StateInitHandler) => void;
Component.onChange(StateChangeHandler) => void;
Component.onRemove(StateRemoveHandler) => void;
```
### ```onChange()```/```StateChangeHandler```
```StateChangeHandler``` is a general-purpose state-change handler. It fires whenever any state changes inside the component, after the component is added to the DOM, or before it is removed.  
It can be appended to a single binding as well as to the whole component definition inside ```ComponentStateAndBehavior``` argument.  
The signature:
```js
StateChangeHandler(Array|Boolean changes, ComponentAPI, HTMLElement markup) => ComponentActions
```
Where:  
```changes``` - the list of keys that were changed, or a flag to determine the component's state    
```ComponentAPI``` - see [Component manipulation (```ComponentAPI```)](#componentapi)  
```markup``` - bound element or the whole component markup  
[```ComponentActions```](#compnent-actions) - a collection of user defined methods that operate on the state of the current component instance.
  


Depending on the ```changes```'s value, you can determine the component's state and corresponding course of action:

|Component state| ```changes``` value| Note |
|---|---|---|
|Created| ```true``` | ```changes``` is just a positive boolean; time to hook up to outside logic or set up any properties that will be useful for the lifetime of a component | 
|Updated| [...changed keys] | ```changes``` is an array filled with changed keys; check what exactly is changed and act accordingly | 
|Before removal| ```false``` | ```changes``` is a negative boolean; perform all required pre-removal operations |  

### ```onInit()```/```StateInitHandler```
```StateInitHandler``` fires only once after a component is added to the DOM.
The signature:
```js
StateInitHandler(ComponentAPI, HTMLElement markup) => ComponentActions
```
### ```onRemove()```/```StateRemoveHandler```
```onStateRemoveHandler``` fires only once before the component is removed from the DOM.
Almost the same signature:
```js
StateRemoveHandler(ComponentAPI, HTMLElement markup) => void
```
  
  
With ```StateInitHandler``` and ```StateRemoveHandler``` handlers, you obviously don't need to track exactly what ```changes``` happened in the component.

## Component's instance methods (```ComponentActions```) <a name="compnent-actions"></a>
For encapsulation and simplicity’s sake, you can put some of the component's logic inside reusable functions.  

Such functions can be added through the objects returned from ```StateInitHandler``` and ```StateChangeHalder```. And then accessed as properties of ```ComponentAPI``` object.  
```ComponentActions``` get joined together from each of the state handler calls, so you can add them piece by piece as the need arises.
  

They also can be added directly to the component's state at any time as an additional state property with the use of ```ComponentAPI.set``` method, everywhere where ```ComponentAPI``` is accessible.

```js
create(
  `<button @button >Click me!</button>`,
  {
    onInit: ({ get, set }) => {
      const onClick = () => {
        // you can enclose the ComponentAPI methods inside an action as any other variable
        const { counter } = get();
        console.log(`Current counter: ${counter}. Incrementing...`);
        set({ counter: counter + 1 });
      };

      set({
        counter: 0,
        // adding a component's action to the component's state
        onClick,
      });

      // returning and setting it up in the ComponentAPI
      return { onClick };
    },
    button_click: (e, { get, onClick }) => {
      // 'onClick' can be accessed either way as the ComponentAPI's or as the state's property
      get().onClick();
      onClick();
    },
  },
  `.button { padding: 5px; margin: 5px; font-size: 18px }`,
).asPopup();
```
## Passing the parents' logic down to children <a name="passing-logic"></a>
Sometimes the parent component needs to perform an operation, and only a child component can provide it with the right parameters.  
Such a co-operation can be achieved by passing the parent's action down to a child with an enclosed parent's scope.
```js
const Button = create(
  `<button @button >Click me!</button>`,
  {
    button_click: (e, { get }) => {
      // accessing the parent's action and manipulating its state inside a child component
      const { onButtonClicked, index } = get();
      onButtonClicked(index);
    },
  },
  `.button { padding: 5px; margin: 5px; font-size: 18px }`,
);

create(
  (inject) =>
    // passing the parent's action down to the children as a state value
    `<div>
    ${inject(Button, (onButtonClicked) => [
      { index: 1, onButtonClicked },
      { index: 2, onButtonClicked },
      { index: 3, onButtonClicked },
    ])}
    <p>Button №<span @index></span> is clicked!</p> 
  </div>`,
  {
    index: "",
    onInit: ({ set }) => {
      set({
        // setting up a component's action
        // parent's 'set' method is getting enclosed in 'onButtonClicked'
        // effectively, the caller will have access to this scope 
        onButtonClicked: (indexFromChild) => set({ index: indexFromChild }),
      });
    },
  },
).asPopup();
```


## Child-to-parent communication (```send```/```onMessage```) <a name="communication"></a>
Another approach to communcation along the components tree would be with the child component ```send```ing the required parameters up to the parent, which would be waiting for them in ```onMessage``` listener.  

```ComponentAPI.send(message)``` sends any type of data inside ```message``` argument up to its parent components. Because this method is inside ```ComponentAPI```, it is available in any ```EventHandler``` and ```StateChangeHandler``` functions.  

```onMessage``` can be added to the  ```ComponentStateAndBehavior``` argument in the step of the component creation and has such a form:
```js
onMessage(Any message, { stop, ...ComponentAPI }, { index, ...ChildrenAPI})
```
Where:  
```message``` - data sent from the child component as an argument to the ```ComponentAPI.send``` method  
```stop``` - function to stop the message ascending higher up the component tree  
```ComponentAPI``` - see [Component manipulation (```ComponentAPI```)](#componentapi)  
```index``` - numeric position of the child in the children list  
```ChildrenAPI``` - way to manage the whole list of children components. See [Children list manipulation](#childrenapi).  
  
### Example:  
```js
const Child = create(
  `<button @button >Click me!</button>`,
  {
    time: new Date(),
    color: "white",
    button: {
      style: (color) => ({ backgroundColor: color }),
      mouseenter: (e, { set }) => set({ time: new Date() }),
      /*
        Child component sends its data up the component tree to its parents
      */
      click: (e, { get, send }) => send({ ...get() }),
    },
  },
  `.button { padding: 5px; margin: 5px; font-size: 18px }`,
);

const colors = ["LightGreen", "LightSalmon", "LightBlue", "Plum", "Gainsboro"];

create(
  (inject) => `
  <div .main>
    Create button with color: 
    <select @color >
      ${colors.map((color) => `<option>${color}</option>`).join("")}
    </select>
    <button @create >Create</button>
    <br>
    <p @info ></p>

    ${inject(Child, (buttons) => buttons)}
  </div>
`,
  {
    buttons: [],
    color: colors[0],
    color_change: (e, { set }) => set({ color: e.target.value }),
    create_click: (e, { set, get }) => {
      const { color, buttons } = get();
      set({ buttons: [...buttons, { color }] });
    },
    info: {
      html: (info) => {
        if (!info) {
          return "";
        }
        const { index, time } = info;
        return `
          Child with position ${index} in the list
          was clicked at ${time.getHours()}:${time.getMinutes()}:${time.getSeconds()}.${time.getMilliseconds()}
        `;
      },
      style: (info) => (info && { backgroundColor: info.color }) || {},
      class: (info) => (info ? [] : ["hidden"]),
    },
    /*
      Parent is listening for children messages and that way is able to get access to their scope values
    */
    onMessage: (message, { set }, { index }) =>
      set({ info: { ...message, index } }),
  },
  `
  .main { background-color: white; padding: 10px; }
  .info { padding: 10px; font-size: 18px }
  .hidden { display: none }
`,
).asPopup();
```