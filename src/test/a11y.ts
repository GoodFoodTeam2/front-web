import axe from 'axe-core';

// jsdom ne calcule pas le rendu : les contrastes restent à vérifier en navigateur
export async function violations(element: Element = document.body) {
  const results = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return results.violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' ')}`,
  );
}
