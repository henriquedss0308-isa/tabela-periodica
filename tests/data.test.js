const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "elements-data.js"), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context);
const elements = context.window.ELEMENTS;

test("contém os 118 elementos em sequência", () => {
  assert.equal(elements.length, 118);
  assert.deepEqual(
    Array.from(elements, (element) => element.atomicNumber),
    Array.from({ length: 118 }, (_, index) => index + 1),
  );
});

test("símbolos e nomes são únicos", () => {
  assert.equal(new Set(elements.map((element) => element.symbol)).size, 118);
  assert.equal(new Set(elements.map((element) => element.name)).size, 118);
});

test("nomes em português permanecem em UTF-8", () => {
  assert.equal(elements[0].name, "Hidrogênio");
  assert.equal(elements[117].name, "Oganessônio");
  assert.equal(elements.some((element) => /Ã|Â|�|\[object Object\]/.test(element.name)), false);
});

test("todos os elementos possuem os campos essenciais", () => {
  const categories = new Set([
    "nonmetal", "noble-gas", "alkali-metal", "alkaline-earth-metal", "metalloid",
    "halogen", "transition-metal", "post-transition-metal", "lanthanide", "actinide",
  ]);

  for (const element of elements) {
    assert.ok(element.symbol);
    assert.ok(element.name);
    assert.ok(element.atomicMass);
    assert.ok(element.electronConfiguration);
    assert.ok(categories.has(element.category));
  }
});
