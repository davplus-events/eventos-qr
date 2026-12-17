import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test(`demo: cuatro fichajes y correo sin envío (${width})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("http://127.0.0.1:5175");
    await page
      .getByRole("button", { name: /Administración y gestión/ })
      .click();
    await page.getByLabel("Código de demostración").fill("DAV-DEMO");
    await page
      .getByRole("button", { name: "Entrar en la demostración" })
      .click();
    const go = async (name: string) => {
      if (width <= 1000)
        await page.getByRole("button", { name: "Abrir navegación" }).click();
      await page
        .getByRole("navigation", { name: "Navegación principal" })
        .getByRole("button", { name, exact: true })
        .click();
    };
    await go("Control de acceso");
    await page.getByLabel("Participante a fichar").selectOption("a3");
    for (let i = 0; i < 4; i++) {
      await expect(page.locator(".punch-buttons button").nth(i)).toBeEnabled();
      await page
        .getByLabel("Hora del fichaje")
        .fill(["09:00", "10:00", "10:30", "13:00"][i]);
      await page.locator(".punch-buttons button").nth(i).click();
    }
    await expect(
      page.getByText("Cuatro fichajes completados.", { exact: true }),
    ).toBeVisible();
    await go("Correos del evento");
    await page
      .getByRole("button", { name: "Preparar lote de ejemplo" })
      .click();
    await expect(page.getByRole("status")).toContainText("No se ha enviado");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
test("participante: inscripción y QR de ejemplo", async ({ page }) => {
  await page.goto("http://127.0.0.1:5175");
  await page.getByRole("button", { name: /Soy participante/ }).click();
  await page.getByRole("button", { name: "Inscribirme", exact: true }).click();
  await page.getByLabel("Nombre de ejemplo").fill("Alex Demo");
  await page.getByLabel("Correo de ejemplo").fill("alex-demo@example.test");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Crear inscripción de ejemplo" })
    .click();
  await expect(
    page.getByAltText("QR de demostración, no válido para acceso"),
  ).toBeVisible();
});
