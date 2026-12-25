import { expect, inject, test } from "vitest";

const baseUrl = inject("baseUrl");

test("a home retorna 200 e mostra a lista de nomes", async () => {
  const response = await fetch(baseUrl);
  const html = await response.text();
  const items = [...html.matchAll(/<li>(.*?)<\/li>/g)].map(([, name]) => name);

  expect(response.status).toBe(200);
  expect(items).toEqual(["Rodrigo", "Suellen", "Banguela"]);
});

test("um endereço que não existe retorna 404", async () => {
  const response = await fetch(`${baseUrl}/endereco-que-nao-existe`);

  expect(response.status).toBe(404);
});
