import { expect, test, type Page } from '@playwright/test';

const EMPREENDEDORES_MOCK = {
  content: [
    {
      id: 1,
      nome: 'Mariana Costa',
      nomeNegocio: 'Ateliê Linha Firme',
      ramoAtuacao: 'Moda e Costura',
      telefone: '(21) 99123-4567',
      email: 'mariana@linhafirme.com',
      localizacao: 'Fonseca - Niterói/RJ',
      tipoAtendimento: 'PRESENCIAL',
      instagram: '@linhafirme',
      sitePortfolio: 'https://linhafirme.com',
      imagemUrl: null,
      status: 'APROVADO',
      motivoRejeicao: null,
      usuarioId: 10,
      criadoEm: '2026-12-01T10:00:00'
    },
    {
      id: 2,
      nome: 'Carlos Eduardo',
      nomeNegocio: 'TechBairro Reparos',
      ramoAtuacao: 'Tecnologia',
      telefone: '(21) 98234-5678',
      email: 'carlos@techbairro.com',
      localizacao: 'Icaraí - Niterói/RJ',
      tipoAtendimento: 'HIBRIDO',
      instagram: '@techbairro',
      sitePortfolio: 'https://techbairro.com',
      imagemUrl: null,
      status: 'APROVADO',
      motivoRejeicao: null,
      usuarioId: 11,
      criadoEm: '2026-12-02T10:00:00'
    }
  ],
  page: 0,
  totalPages: 1,
  totalElements: 2
};

async function mockApi(page: Page) {
  // Evita chamadas externas para tiles do OpenStreetMap durante o E2E
  await page.route('**/*tile.openstreetmap.org/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        'base64'
      )
    })
  );

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();

    if (path === '/api/empreendedores' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(EMPREENDEDORES_MOCK)
      });
    }

    if (path === '/api/avaliacoes/resumos' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          '1': { media: 4.8, total: 5 },
          '2': { media: 5.0, total: 3 }
        })
      });
    }

    if (path === '/api/auth/login' && method === 'POST') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tokenType: 'Bearer',
          accessToken: 'fake-access-token',
          expiresInSeconds: 900,
          refreshToken: 'fake-refresh-token',
          refreshExpiresInSeconds: 604800,
          usuario: {
            id: 1,
            nome: 'Daniel Nascimento',
            email: 'daniel@vizin.org',
            role: 'ROLE_USER',
            adminPrincipal: false
          }
        })
      });
    }

    if (path === '/api/auth/me' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 1,
          nome: 'Daniel Nascimento',
          email: 'daniel@vizin.org',
          role: 'ROLE_USER',
          adminPrincipal: false
        })
      });
    }

    if (path === '/api/mensagens-moderacao/resumo' || path === '/api/notificacoes') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([])
      });
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ content: [], page: 0, totalPages: 0, totalElements: 0 })
    });
  });
}

test('carrega Mural, abre Mapa Interativo por bairros e aplica filtro de raio', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Mural de Empreendedores Locais' })).toBeVisible();
  await expect(page.locator('.card-title', { hasText: 'Ateliê Linha Firme' })).toBeVisible();
  await expect(page.locator('.card-title', { hasText: 'TechBairro Reparos' })).toBeVisible();

  await page.getByRole('button', { name: /Explorar no mapa por bairro/i }).click();
  await expect(page.getByRole('heading', { name: 'Mapa de Niterói e Região' })).toBeVisible();

  await page.getByRole('button', { name: '5 km', exact: true }).click();
  await expect(page.getByText(/Raio ativo:/i)).toBeVisible();
});

test('realiza login no AuthModal com mostrar/ocultar senha e exibe Toast Alert', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');

  await page.getByRole('button', { name: /Entrar/i }).first().click();

  const senhaInput = page.getByPlaceholder('Sua senha');
  await expect(senhaInput).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(senhaInput).toHaveAttribute('type', 'text');

  await page.getByPlaceholder('seu@email.com').fill('daniel@vizin.org');
  await senhaInput.fill('SenhaForte@123');
  await page.locator('.modal-card button[type="submit"]').click();

  await expect(page.getByText(/Bem-vindo\(a\) de volta, Daniel!/i)).toBeVisible();
});

test('mantém layout mobile sem overflow horizontal', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Mural de Empreendedores Locais' })).toBeVisible();
  const temOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
  );
  expect(temOverflow).toBe(false);
});
