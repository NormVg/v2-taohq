/**
 * Products and posts from markdown: validate frontmatter, render bodies,
 * sort for display. Lists omit bodies to stay light; details include HTML.
 */
import type { z } from 'zod'
import { postFrontmatterSchema, productFrontmatterSchema } from '#shared/schemas/content'
import type { Post, PostDetail, Product, ProductDetail } from '#shared/types/content'
import { listMarkdownFiles, readMarkdownFile, type Collection, type MarkdownFile } from '../repositories/content.repository'

/** Turns a bad frontmatter block into a build-stopping error that names the file. */
function validate<T extends z.ZodType>(schema: T, data: unknown, collection: Collection, slug: string): z.infer<T> {
  const result = schema.safeParse(data)
  if (!result.success) {
    const issues = result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ')
    throw new Error(`Invalid frontmatter in content/${collection}/${slug}.md: ${issues}`)
  }
  return result.data
}

function toProduct(file: MarkdownFile): Product & { body: string } {
  const { data, body } = splitFrontmatter(file.source)
  const frontmatter = validate(productFrontmatterSchema, data, 'products', file.slug)
  return { ...frontmatter, slug: file.slug, path: `/products/${file.slug}`, body }
}

function toPost(file: MarkdownFile): Post & { body: string } {
  const { data, body } = splitFrontmatter(file.source)
  const frontmatter = validate(postFrontmatterSchema, data, 'writing', file.slug)
  return { ...frontmatter, slug: file.slug, path: `/writing/${file.slug}`, readingMinutes: readingMinutes(body), body }
}

function withoutBody<T extends { body: string }>({ body: _body, ...rest }: T): Omit<T, 'body'> {
  return rest
}

/** Every valid product, hidden ones included; visibility is decided by callers. */
async function allProducts(): Promise<Array<Product & { body: string }>> {
  return (await listMarkdownFiles('products')).map(toProduct)
}

/** Site paths of hidden products, e.g. "/products/bubbles-mail". */
async function hiddenProductPaths(): Promise<Set<string>> {
  return new Set((await allProducts()).filter(product => product.hidden).map(product => product.path))
}

function isPostHidden(post: Post, hiddenProducts: Set<string>): boolean {
  return post.hidden || (post.product !== undefined && hiddenProducts.has(`/products/${post.product}`))
}

/** Renders a body with links to hidden pages reduced to their text, so nothing points at a 404. */
async function renderVisible(body: string, hiddenPaths: Set<string>): Promise<string> {
  const html = await renderMarkdown(body)
  if (hiddenPaths.size === 0) return html
  return html.replace(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (link, href: string, text: string) =>
    hiddenPaths.has(href.replace(/\/$/, '')) ? text : link)
}

export async function listProducts(): Promise<Product[]> {
  const products = (await allProducts()).filter(product => !product.hidden)
  return products.sort((a, b) => a.order - b.order).map(withoutBody)
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const file = await readMarkdownFile('products', slug)
  if (!file) return null
  const { body, ...product } = toProduct(file)
  if (product.hidden) return null
  return { ...product, html: await renderVisible(body, await hiddenProductPaths()) }
}

export async function listPosts(): Promise<Post[]> {
  const hidden = await hiddenProductPaths()
  const posts = (await listMarkdownFiles('writing')).map(toPost).filter(post => !isPostHidden(post, hidden))
  return posts.sort((a, b) => b.date.localeCompare(a.date)).map(withoutBody)
}

export async function getPost(slug: string): Promise<PostDetail | null> {
  const file = await readMarkdownFile('writing', slug)
  if (!file) return null
  const { body, ...post } = toPost(file)
  const hidden = await hiddenProductPaths()
  if (isPostHidden(post, hidden)) return null
  const hiddenPaths = new Set([...hidden, ...(await hiddenPostPaths(hidden))])
  return { ...post, html: await renderVisible(body, hiddenPaths) }
}

/** Site paths of posts that are hidden, so other posts don't link to them. */
async function hiddenPostPaths(hiddenProducts: Set<string>): Promise<string[]> {
  return (await listMarkdownFiles('writing')).map(toPost).filter(post => isPostHidden(post, hiddenProducts)).map(post => post.path)
}
