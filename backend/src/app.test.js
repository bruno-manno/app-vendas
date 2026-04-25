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
    expect(res.body.user.role).toBe("admin");
  });

  it("POST /auth/login returns token", async () => {
    const res = await request(app).post("/auth/login").send({
      email,
      password: "secret12",
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe("admin");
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
    expect(reg.body.user.role).toBe("buyer");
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

describe("products (mutations)", () => {
  /** @type {string | undefined} */
  let adminToken;
  /** @type {string | undefined} */
  let buyerToken;
  /** @type {number} */
  let categoryId;

  beforeAll(async () => {
    const adminReg = await request(app).post("/auth/register").send({
      name: "Catalog Admin",
      email: `catalog_admin_${Date.now()}@example.com`,
      password: "secret12",
    });
    await knex("users").where({ id: adminReg.body.user.id }).update({ role: "admin" });
    adminToken = adminReg.body.token;

    const buyerReg = await request(app).post("/auth/register").send({
      name: "Catalog Buyer",
      email: `catalog_buyer_${Date.now()}@example.com`,
      password: "secret12",
    });
    buyerToken = buyerReg.body.token;

    const cats = await request(app).get("/categories");
    categoryId = cats.body.categories[0].id;
  });

  it("POST /products returns 403 for buyer", async () => {
    const res = await request(app)
      .post("/products")
      .set("Authorization", `Bearer ${buyerToken}`)
      .send({
        name: "No Access",
        description: "x",
        price: 10,
        categoryId,
      });
    expect(res.status).toBe(403);
  });

  it("POST /products creates for admin", async () => {
    const res = await request(app)
      .post("/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "API Test Product",
        description: "Created by test",
        price: 99.9,
        categoryId,
      });
    expect(res.status).toBe(201);
    expect(res.body.product.name).toBe("API Test Product");
  });

  it("DELETE /products/:id returns 403 for buyer", async () => {
    const create = await request(app)
      .post("/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "To Delete",
        description: "d",
        price: 1,
        categoryId,
      });
    const id = create.body.product.id;
    const res = await request(app)
      .delete(`/products/${id}`)
      .set("Authorization", `Bearer ${buyerToken}`);
    expect(res.status).toBe(403);
  });
});

describe("users (admin)", () => {
  /** @type {string | undefined} */
  let adminToken;
  /** @type {number | undefined} */
  let buyerId;

  beforeAll(async () => {
    const adminReg = await request(app).post("/auth/register").send({
      name: "Team Admin",
      email: `team_admin_${Date.now()}@example.com`,
      password: "secret12",
    });
    await knex("users").where({ id: adminReg.body.user.id }).update({ role: "admin" });
    adminToken = adminReg.body.token;

    const buyerReg = await request(app).post("/auth/register").send({
      name: "Team Buyer",
      email: `team_buyer_${Date.now()}@example.com`,
      password: "secret12",
    });
    buyerId = buyerReg.body.user.id;
  });

  it("GET /users returns 403 without admin", async () => {
    const reg = await request(app).post("/auth/register").send({
      name: "No Admin",
      email: `no_admin_users_${Date.now()}@example.com`,
      password: "secret12",
    });
    const res = await request(app)
      .get("/users")
      .set("Authorization", `Bearer ${reg.body.token}`);
    expect(res.status).toBe(403);
  });

  it("GET /users lists users for admin", async () => {
    const res = await request(app).get("/users").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(res.body.users.length).toBeGreaterThan(0);
  });

  it("PATCH /users/:id/role promotes to reseller", async () => {
    const res = await request(app)
      .patch(`/users/${buyerId}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "reseller" });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("reseller");
  });
});
