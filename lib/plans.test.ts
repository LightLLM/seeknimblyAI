import { isPaidPlanId, PLANS, resolveStripePriceId } from "./plans";

describe("plans", () => {
  it("includes Free, $25, $50, $150, and Enterprise", () => {
    const byId = Object.fromEntries(PLANS.map((p) => [p.id, p]));
    expect(byId.free.priceLabel).toBe("$0");
    expect(byId.starter.priceCents).toBe(2500);
    expect(byId.growth.priceCents).toBe(5000);
    expect(byId.scale.priceCents).toBe(15000);
    expect(byId.enterprise.priceCents).toBeNull();
  });

  it("identifies paid plan ids", () => {
    expect(isPaidPlanId("starter")).toBe(true);
    expect(isPaidPlanId("free")).toBe(false);
    expect(isPaidPlanId("enterprise")).toBe(false);
  });

  it("resolves stripe price with plan-specific env fallback", () => {
    const prev = process.env.STRIPE_PRICE_ID;
    const prevStarter = process.env.STRIPE_PRICE_ID_STARTER;
    process.env.STRIPE_PRICE_ID = "price_default";
    delete process.env.STRIPE_PRICE_ID_STARTER;
    expect(resolveStripePriceId("starter")).toBe("price_default");
    process.env.STRIPE_PRICE_ID_STARTER = "price_starter";
    expect(resolveStripePriceId("starter")).toBe("price_starter");
    process.env.STRIPE_PRICE_ID = prev;
    process.env.STRIPE_PRICE_ID_STARTER = prevStarter;
  });
});
