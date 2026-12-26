// Synthetic product page in six languages. Shared by the offline suites.
const cases=[
  ["es","mx","MX$","Envío gratis","Entrega: mañana","Pedido mínimo: MX$160.50","Garantía de pedidos","Agregar al carrito","Anuncio"],
  ["en","us","$","Free shipping","Delivery: tomorrow","Minimum order: $18.25","Order guarantee","Add to cart","Ad"],
  ["fr","fr","€","Livraison gratuite","Livraison demain","Montant minimum: 16 €","Garantie de commande","Ajouter au panier","Annonce"],
  ["de","de","€","Kostenloser Versand","Lieferung morgen","Mindestbestellwert 15 €","Bestellgarantie","In den Warenkorb","Anzeige"],
  ["it","it","€","Spedizione gratuita","Consegna domani","Ordine minimo 16 €","Garanzia dell'ordine","Aggiungi al carrello","Annuncio"],
  ["pt","br","R$","Frete grátis","Entrega amanhã","Pedido mínimo R$17","Garantia do pedido","Adicionar ao carrinho","Anúncio"]
];
const product=([lang,region,unit,ship,delivery,min,guarantee,buy])=>`
<div id="leftContent"><div role="radiogroup"><img alt="test"></div></div>
<div id="rightContent"><h1><span aria-label="test">${"Long product title ".repeat(9)}</span></h1>
<div id="goods_price"><div translate="no"><span style="position:absolute;clip-path:inset(50%)">${unit}123.45</span><span data-type="0" aria-hidden="true">${unit}</span><span data-type="0" aria-hidden="true">123.45</span></div><span>+ tax</span></div>
<div style="--activity-banner-layer-color:orange"><select id="color"><option>A</option><option>B</option></select><select id="size"><option>S</option><option>M</option></select><input id="selectCount" value="1"></div>
<div><div data-id="button"><button role="button" id="buy">${buy} · 15% OFF</button></div></div>
<div data-id="module"><div><button role="button">${ship}</button><div><button role="button">${delivery}</button><div><button role="button" translate="no"><span data-type="0">${min}</span></button></div></div></div><button role="button">${guarantee}</button></div></div>`;
module.exports={cases,product};
