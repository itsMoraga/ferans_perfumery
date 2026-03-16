export type ProductCategory = 'Perfumes' | 'Carteras' | 'Camisas' | 'Calzado' | 'Accesorios'

export interface ProductItem {
  id: string
  slug: string
  name: string
  category: ProductCategory
  gender: 'Hombre' | 'Mujer' | 'Unisex'
  price: number
  stock: number
  sizeLabel: string
  shortDescription: string
  description: string
  featured?: boolean
  image: string
}

export interface OrderItem {
  id: string
  customerName: string
  phone: string
  total: number
  status: 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado'
  paymentMethod: 'Transferencia' | 'Contra entrega' | 'WhatsApp'
  createdAt: string
}

const products: ProductItem[] = [
  {
    id: 'p01',
    slug: 'versace-eros-edt-100ml',
    name: 'Versace Eros EDT',
    category: 'Perfumes',
    gender: 'Hombre',
    price: 1850,
    stock: 8,
    sizeLabel: '100 ml',
    shortDescription: 'Fresco, dulce y potente para uso diario o salida nocturna.',
    description: 'Fragancia aromatica fougere con notas de menta, manzana verde, tonka y vainilla.',
    featured: true,
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'p02',
    slug: 'lattafa-yara-100ml',
    name: 'Lattafa Yara',
    category: 'Perfumes',
    gender: 'Mujer',
    price: 1200,
    stock: 12,
    sizeLabel: '100 ml',
    shortDescription: 'Dulce cremoso con toque tropical y elegante.',
    description: 'Perfume dulce con acordes frutales, vainilla suave y fondo ambarado.',
    featured: true,
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'p03',
    slug: 'cartera-luna-negra',
    name: 'Cartera Luna Negra',
    category: 'Carteras',
    gender: 'Mujer',
    price: 790,
    stock: 5,
    sizeLabel: 'Unitalla',
    shortDescription: 'Cartera compacta para uso casual y oficina.',
    description: 'Cartera sintetica con compartimentos internos y correa ajustable.',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'p04',
    slug: 'camisa-polo-azul-clasica',
    name: 'Camisa Polo Azul Clasica',
    category: 'Camisas',
    gender: 'Hombre',
    price: 550,
    stock: 10,
    sizeLabel: 'S, M, L',
    shortDescription: 'Camisa ligera para uso diario.',
    description: 'Tela comoda y transpirable, corte regular.',
    image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'p05',
    slug: 'tenis-urbano-blanco',
    name: 'Tenis Urbano Blanco',
    category: 'Calzado',
    gender: 'Unisex',
    price: 980,
    stock: 6,
    sizeLabel: '38-43',
    shortDescription: 'Calzado urbano comodo para diario.',
    description: 'Suela ligera, acabado resistente y facil limpieza.',
    featured: true,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'p06',
    slug: 'reloj-casual-dorado',
    name: 'Reloj Casual Dorado',
    category: 'Accesorios',
    gender: 'Unisex',
    price: 650,
    stock: 4,
    sizeLabel: 'Ajustable',
    shortDescription: 'Reloj de estilo limpio con acabado metalico.',
    description: 'Accesorio para elevar outfits casuales o de evento.',
    image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=80'
  }
]

const orders: OrderItem[] = [
  {
    id: 'FD-1021',
    customerName: 'Maria Lopez',
    phone: '9999-1122',
    total: 1850,
    status: 'Pendiente',
    paymentMethod: 'Transferencia',
    createdAt: '2026-03-15'
  },
  {
    id: 'FD-1020',
    customerName: 'Carlos Mejia',
    phone: '9876-9000',
    total: 2190,
    status: 'Preparando',
    paymentMethod: 'Contra entrega',
    createdAt: '2026-03-14'
  },
  {
    id: 'FD-1019',
    customerName: 'Ana Castillo',
    phone: '9344-2201',
    total: 1200,
    status: 'Entregado',
    paymentMethod: 'WhatsApp',
    createdAt: '2026-03-13'
  }
]

export const useFeransData = () => {
  const categories = ['Todas', 'Perfumes', 'Carteras', 'Camisas', 'Calzado', 'Accesorios'] as const

  return {
    categories,
    products,
    orders
  }
}
