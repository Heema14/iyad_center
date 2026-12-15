// يسجّل في الخادم أن زبوناً ضغط «أطلب/أسأل عبر واتساب» (للعدّ فقط، لا نخزّن اسمه ولا جواله).
// keepalive: ليكمل الطلب حتى لو فُتح واتساب في نفس اللحظة. الفشل لا يؤثر على الزبون أبداً.
export function trackOrder(
  productId: string,
  kind: "order" | "inquiry",
  source: "page" | "card",
) {
  try {
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, kind, source }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
