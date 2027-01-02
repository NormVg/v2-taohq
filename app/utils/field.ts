import { LIST_ORDER } from '~/constants/field'
import type { Product } from '~/utils/product'

/** Products in the home page's display order: LIST_ORDER first, then any new ones. */
export function orderProducts(products: Product[]): Product[] {
  const rank = new Map<string, number>(LIST_ORDER.map((slug, index) => [slug, index]))
  const rankOf = (product: Product) => rank.get(product.slug) ?? LIST_ORDER.length
  return [...products].sort((a, b) => rankOf(a) - rankOf(b))
}
