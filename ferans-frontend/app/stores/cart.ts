import { defineStore } from 'pinia'

interface CartLine {
  id: string
  productId: number
  name: string
  price: number
  quantity: number
  image: string
}

export const useCartStore = defineStore('cart', {
  state: () => ({
    lines: [] as CartLine[]
  }),
  getters: {
    items: (state) => state.lines,
    itemCount: (state) => state.lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: (state) => state.lines.reduce((sum, line) => sum + (line.price * line.quantity), 0)
  },
  actions: {
    addItem(product: Omit<CartLine, 'quantity'>) {
      const line = this.lines.find((item) => item.id === product.id)

      if (line) {
        line.quantity += 1
        return
      }

      this.lines.push({ ...product, quantity: 1 })
    },
    removeItem(id: string) {
      this.lines = this.lines.filter((line) => line.id !== id)
    },
    setQuantity(id: string, quantity: number) {
      const line = this.lines.find((item) => item.id === id)
      if (!line) {
        return
      }

      if (quantity <= 0) {
        this.removeItem(id)
        return
      }

      line.quantity = quantity
    },
    clearCart() {
      this.lines = []
    }
  }
})
