-- Script para adicionar as colunas faltantes à tabela users
-- Execute isso no banco de dados remoto

ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `telegram_id` varchar(255);
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `telegram_code` varchar(10);
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `whatsapp_phone` varchar(20);
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `whatsapp_code` varchar(10);
