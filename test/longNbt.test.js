/* eslint-env mocha */
const assert = require('node:assert/strict')

describe('item equality with long custom data', () => {
  for (const version of ['26.3', '26.4.1']) {
    it(`compares full-width longs without JSON coercion on ${version}`, () => {
      const registry = require('prismarine-registry')(version)
      const Item = require('../')(registry)
      const book = value => Item.fromNotch({
        itemId: registry.itemsByName.enchanted_book.id,
        itemCount: 1,
        components: [{ type: 'custom_data', data: { type: 'compound', value: { id: { type: 'long', value } } } }],
        removeComponents: []
      })
      assert.equal(Item.equal(book(1n << 54n), book(1n << 54n)), true)
      assert.equal(Item.equal(book(1n << 54n), book((1n << 54n) + 1n)), false)
    })
  }
})
