import { describe, it, expect } from "vitest";
import { can, csvCell, occupancy } from "./domain";
describe("Permisos de interfaz", () => {
  it("impide gestionar datos a quien solo controla accesos", () => {
    expect(can("access", "attendees")).toBe(false);
    expect(can("access", "configure")).toBe(false);
    expect(can("access", "scan")).toBe(true);
  });
});
describe("Exportación CSV", () => {
  it("escapa comillas y neutraliza fórmulas", () => {
    expect(csvCell('Ana "Sol"')).toBe('"Ana ""Sol"""');
    expect(csvCell('=HYPERLINK("url")')).toBe('"\'=HYPERLINK(""url"")"');
    expect(csvCell("+123")).toBe('"\'+123"');
  });
});
it("acota la ocupación y acepta aforo cero", () => {
  expect(occupancy(1, 0)).toBe(0);
  expect(occupancy(101, 100)).toBe(100);
  expect(occupancy(-1, 100)).toBe(0);
  expect(occupancy(48, 200)).toBe(24);
});

it("protege fórmulas tras espacios sin alterar nombres normales", () => {
  expect(csvCell("  =1+1")).toBe('"\'  =1+1"');
  expect(csvCell("-123")).toBe('"\'-123"');
  expect(csvCell("Nora Santos")).toBe('"Nora Santos"');
});
