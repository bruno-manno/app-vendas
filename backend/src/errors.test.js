const request = require("supertest");
const app = require("./app");
const knex = require("./db/knex");
const { as, createUser } = require("./testing/users");

const TOO_BIG_FOR_INT4 = "99999999999";

let admin;
let buyer;
let product;

beforeAll(async () => {
  admin = await createUser({ role: "admin" });
  buyer = await createUser();
  product = await knex("products").first();
});

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await knex.destroy();
});

describe("unexpected failures", () => {
  it("answers 500 when a handler rejects, instead of crashing or hanging", async () => {
    await knex.schema.renameTable("categories", "categories_gone");
    try {
      const res = await request(app).get("/categories").timeout(2000);
      expect(res.status).toBe(500);
      expect(res.body.error).toBe("INTERNAL_ERROR");
    } finally {
      await knex.schema.renameTable("categories_gone", "categories");
    }
  });

  it("answers 500 when deleting a product fails because it was already sold", async () => {
    await request(app)
      .post("/cart/add")
      .set(as(buyer))
      .send({ productId: product.id, quantity: 1 });
    expect((await request(app).post("/checkout").set(as(buyer))).status).toBe(201);

    const res = await request(app).delete(`/products/${product.id}`).set(as(admin)).timeout(2000);
    expect(res.status).toBe(500);
    expect(await knex("products").where({ id: product.id }).first()).toBeDefined();
  });
});

describe("malformed requests", () => {
  it.each([
    ["get", `/products/${TOO_BIG_FOR_INT4}`],
    ["get", "/products/12abc"],
    ["get", "/products/0"],
    ["patch", `/products/${TOO_BIG_FOR_INT4}`],
    ["delete", `/products/${TOO_BIG_FOR_INT4}`],
    ["get", `/categories/${TOO_BIG_FOR_INT4}/products`],
    ["patch", `/users/${TOO_BIG_FOR_INT4}/role`],
  ])("%s %s answers 400", async (method, url) => {
    const res = await request(app)
      [method](url)
      .set(as(admin))
      .timeout(2000)
      .send(method === "get" ? undefined : { name: "Nome", role: "buyer" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("answers 400 for a null byte in the search", async () => {
    const res = await request(app).get("/products?search=%00").timeout(2000);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("answers 400 for invalid JSON", async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send("{nope");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("BAD_REQUEST");
  });

  it("answers 400 when an update has no body", async () => {
    const product400 = await request(app).patch(`/products/${product.id}`).set(as(admin));
    expect(product400.status).toBe(400);
    const me = await request(app).put("/users/me").set(as(buyer));
    expect(me.status).toBe(400);
  });

  it.each([
    ["price above the column limit", { price: 100000000 }],
    ["category id above int4", { categoryId: Number(TOO_BIG_FOR_INT4) }],
  ])("rejects a product with %s", async (_label, patch) => {
    const body = { name: "Produto", price: 10, categoryId: product.category_id, ...patch };
    const created = await request(app).post("/products").set(as(admin)).timeout(2000).send(body);
    expect(created.status).toBe(400);
    const updated = await request(app)
      .patch(`/products/${product.id}`)
      .set(as(admin))
      .timeout(2000)
      .send(patch);
    expect(updated.status).toBe(400);
  });
});

describe("cart limits", () => {
  it.each([
    ["quantity", { quantity: 1000 }],
    ["productId", { productId: Number(TOO_BIG_FOR_INT4) }],
  ])("rejects an out of range %s", async (_label, patch) => {
    const res = await request(app)
      .post("/cart/add")
      .set(as(buyer))
      .timeout(2000)
      .send({ productId: product.id, quantity: 1, ...patch });
    expect(res.status).toBe(400);
  });

  it("does not let repeated adds go past the limit", async () => {
    const user = await createUser();
    const add = (quantity) =>
      request(app).post("/cart/add").set(as(user)).send({ productId: product.id, quantity });
    expect((await add(999)).status).toBe(201);
    expect((await add(1)).status).toBe(400);
    const cart = await request(app).get("/cart").set(as(user));
    expect(cart.body.items[0].quantity).toBe(999);
  });
});
