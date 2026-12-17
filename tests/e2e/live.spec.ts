import { test, expect } from "@playwright/test";
// UI transport mock only. Server authorization/concurrency is covered by test:db.
test("modo conectado: catálogo público y acceso por correo, sin puerta de demo", async ({
  page,
}) => {
  const event = {
    id: "11111111-1111-4111-8111-111111111111",
    organization_id: "22222222-2222-4222-8222-222222222222",
    slug: "encuentro",
    name: "Encuentro conectado",
    description: "Descripción del encuentro",
    place: "Madrid",
    room: "Sala 1",
    starts_at: "2099-01-01T09:00:00Z",
    ends_at: "2099-01-01T14:00:00Z",
    registration_deadline: "2099-01-01T08:30:00Z",
    capacity: 100,
    occupancy_capacity: 80,
    registration_count: 0,
    inside_count: 0,
    status: "published",
    theme: {},
    sessions: [],
    review_closed: false,
  };
  await page.route("http://127.0.0.1:54321/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/otp"))
      return route.fulfill({ status: 200, json: {} });
    if (url.includes("/rest/v1/events"))
      return route.fulfill({ status: 200, json: [event] });
    return route.fulfill({ status: 200, json: [] });
  });
  await page.goto("http://127.0.0.1:5176");
  await expect(
    page.getByRole("heading", { name: "Accede con tu correo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Encuentro conectado" }),
  ).toBeVisible();
  await expect(page.getByLabel("Código de demostración")).toHaveCount(0);
  await page.getByLabel("Correo electrónico").fill("participant@example.test");
  await page.getByRole("button", { name: "Recibir acceso por correo" }).click();
  await expect(page.getByRole("status")).toContainText("Revisa tu correo");
});
