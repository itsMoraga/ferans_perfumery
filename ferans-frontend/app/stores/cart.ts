import { defineStore } from 'pinia'

interface CartLine {
  id: string
  productId: number
  name: string
  price: number
  quantity: number
  image: string
  stock: number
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
    addItem(product: Omit<CartLine, 'quantity'>): { success: boolean; reason?: string } {
      const line = this.lines.find((item) => item.id === product.id)

      if (line) {
        if (product.stock > 0 && line.quantity >= product.stock) {
          return { success: false, reason: 'stock' }
        }
        line.quantity += 1
        return { success: true }
      }

      if (product.stock === 0) {
        return { success: false, reason: 'agotado' }
      }

      this.lines.push({ ...product, quantity: 1 })
      return { success: true }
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

      // Respetar el stock disponible
      if (line.stock > 0 && quantity > line.stock) {
        quantity = line.stock
      }

      line.quantity = quantity
    },
    incrementItem(id: string) {
      const line = this.lines.find((item) => item.id === id)
      if (!line) return
      if (line.stock > 0 && line.quantity >= line.stock) return
      line.quantity += 1
    },
    decrementItem(id: string) {
      const line = this.lines.find((item) => item.id === id)
      if (!line) return
      if (line.quantity <= 1) {
        this.removeItem(id)
        return
      }
      line.quantity -= 1
    },
    clearCart() {
      this.lines = []
    }
  }
})
