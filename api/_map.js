// Converte linhas do banco no formato usado pelo front.
export const mapProduct = r => ({
  id: r.id, name: r.name, brand: r.brand, cat: r.category_id, color: r.color,
  price: +r.price, promo: +r.promo, sizes: r.sizes || {}, stock: r.stock, min: r.min_stock,
  visible: r.visible, featured: r.featured, desc: r.description, img: r.img, more: r.more || [], cut: r.cut
});
