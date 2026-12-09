-- MySQL / MariaDB: amplia agendas.Status sem alterar registros 0, 1 ou 2.
ALTER TABLE agendas MODIFY COLUMN Status TINYINT UNSIGNED NOT NULL DEFAULT 0;
