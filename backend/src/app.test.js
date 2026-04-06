const request = require("supertest");

const app = require("./app");
const knex = require("./db/knex");

afterAll(async () => {
  await knex.destroy();
});

describe("health", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe("products (public)", () => {
  it("GET /products returns a list", async () => {
    const res = await request(app).get("/products");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.products)).toBe(true);
    expect(res.body.products.length).toBeGreaterThan(0);
  });

  it("GET /products/:id returns 404 for unknown id", async () => {
    const res = await request(app).get("/products/999999");
    expect(res.status).toBe(404);
  });
});

describe("auth", () => {
  const email = `user_${Date.now()}@example.com`;

  it("POST /auth/register creates a user", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "Test User",
      email,
      password: "secret12",
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(email);
  });

  it("POST /auth/login returns token", async () => {
    const res = await request(app).post("/auth/login").send({
      email,
      password: "secret12",
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});

describe("cart and checkout", () => {
  let token;
  let productId;

  beforeAll(async () => {
    const reg = await request(app).post("/auth/register").send({
      name: "Cart User",
      email: `cart_${Date.now()}@example.com`,
      password: "secret12",
    });
    token = reg.body.token;
    const products = await request(app).get("/products");
    productId = products.body.products[0].id;
  });

  it("GET /cart requires auth", async () => {
    const res = await request(app).get("/cart");
    expect(res.status).toBe(401);
  });

  it("POST /cart/add adds item", async () => {
    const res = await request(app)
      .post("/cart/add")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId, quantity: 2 });
    expect(res.status).toBe(201);
  });

  it("GET /cart returns items", async () => {
    const res = await request(app).get("/cart").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  it("POST /checkout creates order", async () => {
    const res = await request(app).post("/checkout").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(201);
    expect(res.body.order.id).toBeDefined();
  });

  it("GET /orders lists orders", async () => {
    const res = await request(app).get("/orders").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.orders)).toBe(true);
    expect(res.body.orders.length).toBeGreaterThan(0);
  });
});
