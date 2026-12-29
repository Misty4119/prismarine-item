/* eslint-env mocha */
const assert = require('node:assert/strict')
const nbt = require('prismarine-nbt')
const registry = require('prismarine-registry')('26.4.1')
const Item = require('../')(registry)
const vectors = require('./components26.json')

function stack (components, removeComponents = []) {
  return Item.fromNotch({ itemId: 1, itemCount: 1, components, removeComponents })
}

describe('26.4.1 item component patches', () => {
  // Expected signed CRC32Cs come from TypedDataComponent.encodeValue with
  // RegistryOps over HashOps.CRC32C_INSTANCE in the official 26.4 server.
  for (const [i, { component, hash }] of vectors.entries()) {
    it(`matches vanilla for ${component.type} (vector ${i + 1})`, () => {
      assert.deepEqual(Item.toHashedNotch(stack([component])).components, [{ type: component.type, hash }])
    })
  }

  it('uses the connected server registry order for datapack entries', () => {
    const custom = require('prismarine-registry')('26.4.1')
    const CustomItem = require('../')(custom)
    custom.serverRegistryEntries = { 'minecraft:block_transformer': [{ key: 'pack:custom' }] }
    const stack = CustomItem.fromNotch({ itemId: 1, itemCount: 1, components: [{ type: 'block_transformer', data: 0 }], removeComponents: [] })
    assert.equal(CustomItem.toHashedNotch(stack).components[0].hash, require('../lib/hashedSlot').hash('pack:custom', 'string'))
  })

  it('includes nested item component removals in template hashes', () => {
    const nested = removed => ({
      itemId: registry.itemsByName.stone.id,
      itemCount: 1,
      components: [],
      removeComponents: [{ type: removed }]
    })
    const hash = removed => Item.toHashedNotch(stack([{ type: 'sulfur_cube_content', data: nested(removed) }])).components[0].hash
    assert.notEqual(hash('lore'), hash('damage'))
  })

  it('compares added and removed component patches regardless of entry order', () => {
    const a = { type: 'damage', data: 1 }
    const b = { type: 'waxed' }
    assert.ok(Item.equal(stack([a, b]), stack([b, a])))
    assert.ok(!Item.equal(stack([a]), stack([{ ...a, data: 2 }])))
    assert.ok(!Item.equal(stack([]), stack([], [{ type: 'waxed' }])))
    assert.ok(Item.equal(stack([a]), stack([]), true, false))
  })

  it('round trips named, custom data and removed component patches', () => {
    const name = '{"text":"Pack item"}'
    const customData = nbt.comp({ id: nbt.long(1n << 54n) })
    const item = Item.fromNotch({
      itemId: registry.itemsByName.stone.id,
      itemCount: 3,
      components: [
        { type: 'custom_name', data: nbt.string(name) },
        { type: 'custom_data', data: customData }
      ],
      removeComponents: [{ type: 'lore' }]
    })
    const encoded = Item.toNotch(item)
    assert.equal(encoded.itemCount, 3)
    assert.deepEqual(encoded.components, [
      { type: 'custom_name', data: nbt.string(name) },
      { type: 'custom_data', data: customData }
    ])
    assert.deepEqual(encoded.removeComponents, [{ type: 'lore' }])
    assert.ok(Item.equal(item, Item.fromNotch(encoded)))
  })
})
