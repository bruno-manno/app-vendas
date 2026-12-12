const request = require("supertest");
const app = require("./app");
const knex = require("./db/knex");
const { grantAdmin } = require("./lib/grantAdmin");
const { PASSWORD, as, createUser, uniqueEmail } = require("./testing/users");

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

afterAll(async () => {
  await knex.destroy();
});

async function demoteEveryone() {
  await knex("users").update({ role: "buyer" });
}

function register(email) {
  return request(app).post("/auth/register").send({ name: "Ana", email, password: PASSWORD });
}

function login(email) {
  return request(app).post("/auth/login").send({ email, password: PASSWORD });
}

describe("no public path grants the admin role", () => {
  it("registers a buyer even when there is no admin", async () => {
    await demoteEveryone();
    const email = uniqueEmail();
    expect((await register(email)).body.user.role).toBe("buyer");
    expect((await login(email)).body.user.role).toBe("buyer");
    expect(await knex("users").where({ role: "admin" })).toHaveLength(0);
  });

  it("ignores the former POC_ADMIN_* variables", async () => {
    const email = uniqueEmail();
    process.env.POC_ADMIN_REGISTRATION = "true";
    process.env.POC_ADMIN_EMAILS = email;
    expect((await register(email)).body.user.role).toBe("buyer");
    expect((await login(email)).body.user.role).toBe("buyer");
  });

  it("ignores a role sent by the client", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Ana", email: uniqueEmail(), password: PASSWORD, role: "admin" });
    expect(res.body.user.role).toBe("buyer");
  });
});

describe("grantAdmin", () => {
  it("promotes an existing account", async () => {
    const user = await createUser();
    const result = await grantAdmin(` ${user.email.toUpperCase()} `);
    expect(result).toMatchObject({ id: user.id, email: user.email, role: "admin" });
    expect((await request(app).get("/users").set(as(user))).status).toBe(200);
  });

  it("finds the account by the e-mail typed at registration", async () => {
    const typed = `ana.silva${Date.now()}+loja@gmail.com`;
    const { body } = await register(typed);
    expect((await grantAdmin(typed)).id).toBe(body.user.id);
  });

  it.each([uniqueEmail("missing"), "not-an-email", "", undefined])(
    "fails without changing anyone for %p",
    async (email) => {
      await demoteEveryone();
      await expect(grantAdmin(email)).rejects.toThrow();
      expect(await knex("users").where({ role: "admin" })).toHaveLength(0);
    },
  );
});

describe("role checks", () => {
  let admin;
  let reseller;
  let buyer;

  beforeAll(async () => {
    await demoteEveryone();
    admin = await createUser({ role: "admin" });
    reseller = await createUser({ role: "reseller" });
    buyer = await createUser();
  });

  it.each([
    ["get", "/users"],
    ["patch", "/users/1/role"],
    ["post", "/products"],
    ["patch", "/products/1"],
    ["delete", "/products/1"],
  ])("%s %s needs a token and refuses a buyer", async (method, url) => {
    expect((await request(app)[method](url)).status).toBe(401);
    expect((await request(app)[method](url).set(as(buyer))).status).toBe(403);
  });

  it("refuses a forged token", async () => {
    const res = await request(app).get("/users").set({ Authorization: "Bearer x.y.z" });
    expect(res.status).toBe(401);
  });

  it("lets a reseller edit products but not delete them or manage users", async () => {
    const { id: categoryId } = await knex("categories").first();
    const created = await request(app)
      .post("/products")
      .set(as(reseller))
      .send({ name: "Saia Midi", description: "Plissada", price: 99.9, categoryId });
    expect(created.status).toBe(201);
    const url = `/products/${created.body.product.id}`;

    const updated = await request(app)
      .patch(url)
      .set(as(reseller))
      .send({ name: "Saia Longa", description: null, price: 89.9, categoryId });
    expect(updated.body.product).toMatchObject({
      name: "Saia Longa",
      description: null,
      price: "89.90",
    });
    expect((await request(app).delete(url).set(as(reseller))).status).toBe(403);
    expect((await request(app).get("/users").set(as(reseller))).status).toBe(403);

    expect((await request(app).delete(url).set(as(admin))).status).toBe(204);
    expect((await request(app).get(url)).status).toBe(404);
  });

  it("lets an admin change roles but keeps the last admin", async () => {
    const setRole = (user, role) =>
      request(app).patch(`/users/${user.id}/role`).set(as(admin)).send({ role });
    expect((await setRole(buyer, "reseller")).body.user.role).toBe("reseller");
    expect((await setRole(buyer, "owner")).status).toBe(400);
    expect((await setRole(admin, "buyer")).status).toBe(400);
    expect((await knex("users").where({ id: admin.id }).first()).role).toBe("admin");
  });
});
