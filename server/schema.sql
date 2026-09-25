-- Shining Memories — esquema MySQL 8
-- Uso: mysql -u root -p < server/schema.sql

CREATE DATABASE IF NOT EXISTS shining_memories
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shining_memories;

-- Ceras, fragancias, envases y moldes comparten estructura.
-- Para ceras y fragancias `precio` es por gramo; para envases y moldes, por unidad.
CREATE TABLE IF NOT EXISTS materiales (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo        ENUM('cera', 'fragancia', 'envase', 'molde') NOT NULL,
  nombre      VARCHAR(120) NOT NULL,
  precio      DECIMAL(12, 2) NOT NULL DEFAULT 0,
  version     INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_materiales_tipo (tipo)
);

-- Un producto guarda su receta (materiales y cantidades), no sus costos:
-- los costos se calculan siempre con los precios actuales.
-- cv_manual / cf_manual solo existen para productos antiguos sin receta.
CREATE TABLE IF NOT EXISTS productos (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(120) NOT NULL,
  tipo          ENUM('vela', 'bouquet') NOT NULL DEFAULT 'vela',
  cera_id       INT UNSIGNED NULL,
  fragancia_id  INT UNSIGNED NULL,
  envase_id     INT UNSIGNED NULL,
  molde_id      INT UNSIGNED NULL,
  peso          DECIMAL(10, 2) NULL,
  esencia       DECIMAL(5, 2)  NULL,
  vph           DECIMAL(8, 2)  NULL,
  colorante     DECIMAL(12, 2) NOT NULL DEFAULT 0,
  pabilo        DECIMAL(12, 2) NOT NULL DEFAULT 0,
  sticker       DECIMAL(12, 2) NOT NULL DEFAULT 0,
  tarjeta       DECIMAL(12, 2) NOT NULL DEFAULT 0,
  cinta         DECIMAL(12, 2) NOT NULL DEFAULT 0,
  otros         DECIMAL(12, 2) NOT NULL DEFAULT 0,
  cv_manual     DECIMAL(12, 2) NULL,
  cf_manual     DECIMAL(12, 2) NULL,
  version       INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- RESTRICT: no se puede borrar un material que usa algún producto
  CONSTRAINT fk_prod_cera      FOREIGN KEY (cera_id)      REFERENCES materiales (id) ON DELETE RESTRICT,
  CONSTRAINT fk_prod_fragancia FOREIGN KEY (fragancia_id) REFERENCES materiales (id) ON DELETE RESTRICT,
  CONSTRAINT fk_prod_envase    FOREIGN KEY (envase_id)    REFERENCES materiales (id) ON DELETE RESTRICT,
  CONSTRAINT fk_prod_molde     FOREIGN KEY (molde_id)     REFERENCES materiales (id) ON DELETE RESTRICT
);

-- Fila única (id = 1) con la configuración de costos fijos.
CREATE TABLE IF NOT EXISTS costos_fijos (
  id          TINYINT UNSIGNED PRIMARY KEY,
  transporte  DECIMAL(12, 2) NOT NULL DEFAULT 0,
  arriendo    DECIMAL(12, 2) NOT NULL DEFAULT 0,
  servicios   DECIMAL(12, 2) NOT NULL DEFAULT 0,
  salario     DECIMAL(12, 2) NOT NULL DEFAULT 0,
  publicidad  DECIMAL(12, 2) NOT NULL DEFAULT 0,
  otros       DECIMAL(12, 2) NOT NULL DEFAULT 0,
  cameo       DECIMAL(12, 2) NOT NULL DEFAULT 0,
  impresora   DECIMAL(12, 2) NOT NULL DEFAULT 0,
  utensilios  DECIMAL(12, 2) NOT NULL DEFAULT 0,
  dias        DECIMAL(5, 2)  NOT NULL DEFAULT 20,
  horas       DECIMAL(5, 2)  NOT NULL DEFAULT 7,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_cf_single CHECK (id = 1)
);
