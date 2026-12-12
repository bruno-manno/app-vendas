const request = require("supertest");

jest.mock("./lib/mail", () => ({
  sendPasswordResetEmail: jest.fn(async () => ({ ok: true })),
}));

const { sendPasswordResetEmail } = require("./lib/mail");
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

  it("GET /products supports search filter", async () => {
    const res = await request(app).get("/products").query({ search: "cam" });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.products)).toBe(true);
  });
});

describe("auth", () => {
  const email = `user_${Date.now()}@example.com`;

  it("POST /auth/register creates a user", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "Test User",
      email,
      password: "secret123",
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
  });

  it("POST /auth/login returns token", async () => {
    const res = await request(app).post("/auth/login").send({
      email,
      password: "secret123",
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it("forgot/reset password flow updates password", async () => {
    const resetEmail = `reset_${Date.now()}@example.com`;
    await request(app).post("/auth/register").send({
      name: "Reset User",
      email: resetEmail,
      password: "secret123",
    });
    const forgot = await request(app).post("/auth/forgot-password").send({ email: resetEmail });
    expect(forgot.status).toBe(200);
    expect(sendPasswordResetEmail).toHaveBeenCalled();

    const call = sendPasswordResetEmail.mock.calls.at(-1);
    const resetUrl = call?.[0]?.resetUrl;
    const token = new URL(resetUrl).searchParams.get("token");
    expect(token).toBeTruthy();

    const reset = await request(app).post("/auth/reset-password").send({
      token,
      newPassword: "newsecret123",
    });
    expect(reset.status).toBe(200);
  });
});

describe("orders and users", () => {
  let token;
  let productId;

  beforeAll(async () => {
    const reg = await request(app)
      .post("/auth/register")
      .send({
        name: "Cart User",
        email: `cart_${Date.now()}@example.com`,
        password: "secret123",
      });
    token = reg.body.token;
    const products = await request(app).get("/products");
    productId = products.body.products[0].id;
  });

  it("POST /cart/add and /checkout and GET /orders/my", async () => {
    await request(app)
      .post("/cart/add")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId, quantity: 2 });
    await request(app).post("/checkout").set("Authorization", `Bearer ${token}`);
    const orders = await request(app).get("/orders/my").set("Authorization", `Bearer ${token}`);
    expect(orders.status).toBe(200);
    expect(Array.isArray(orders.body.orders)).toBe(true);
  });

  it("GET/PUT /users/me", async () => {
    const me = await request(app).get("/users/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);
    const upd = await request(app)
      .put("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Cart User Updated" });
    expect(upd.status).toBe(200);
    expect(upd.body.user.name).toBe("Cart User Updated");
  });
});
