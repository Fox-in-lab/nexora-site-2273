// Tabelas das subscrições (D1). Sem importações, porque o worker carrega isto antes dos segredos.
export const TABELAS = [
  "CREATE TABLE IF NOT EXISTS `subscricoes` (`id` text PRIMARY KEY NOT NULL, `ref` text NOT NULL, `token` text NOT NULL, `produto` text NOT NULL, `modo` text NOT NULL, `centimos` integer NOT NULL, `nome` text NOT NULL, `email` text NOT NULL, `telefone` text, `negocio` text, `nif` text, `notas` text, `ambiente` text, `paypal_id` text, `estado` text NOT NULL, `criado` integer NOT NULL, `atualizado` integer NOT NULL, `proxima` text);",
  "CREATE INDEX IF NOT EXISTS `subscricoes_paypal` ON `subscricoes` (`paypal_id`);",
  "CREATE TABLE IF NOT EXISTS `paypal_planos` (`ambiente` text NOT NULL, `chave` text NOT NULL, `centimos` integer NOT NULL, `externo` text NOT NULL, PRIMARY KEY (`ambiente`, `chave`, `centimos`));",
  "CREATE TABLE IF NOT EXISTS `subscricoes_avisos` (`ref` text NOT NULL, `tipo` text NOT NULL, `quando` integer NOT NULL, PRIMARY KEY (`ref`, `tipo`));",
  "CREATE TABLE IF NOT EXISTS `compras` (`id` text PRIMARY KEY NOT NULL, `ref` text NOT NULL, `token` text NOT NULL, `produto` text NOT NULL, `centimos` integer NOT NULL, `nome` text NOT NULL, `email` text NOT NULL, `nif` text, `ambiente` text, `paypal_id` text, `estado` text NOT NULL, `downloads` integer NOT NULL DEFAULT 0, `avisado` integer NOT NULL DEFAULT 0, `criado` integer NOT NULL, `atualizado` integer NOT NULL);",
  "CREATE INDEX IF NOT EXISTS `compras_ref` ON `compras` (`ref`);",
];
