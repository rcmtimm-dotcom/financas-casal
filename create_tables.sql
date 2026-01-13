-- Script para criar todas as tabelas do banco de dados
-- Execute isso no Management UI → Database → Query

CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `openId` varchar(64) NOT NULL UNIQUE,
  `name` text,
  `email` varchar(320),
  `loginMethod` varchar(64),
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `telegram_id` varchar(255),
  `telegram_code` varchar(10),
  `whatsapp_phone` varchar(20),
  `whatsapp_code` varchar(10),
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `lastSignedIn` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `couple_settings` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user1_id` int NOT NULL,
  `user2_id` int NOT NULL,
  `couple_name` varchar(255),
  `user1_name` varchar(100),
  `user2_name` varchar(100),
  `monthly_budget` decimal(10,2) DEFAULT '0',
  `alert_threshold` int DEFAULT 80,
  `notify_on_limit` boolean DEFAULT true,
  `daily_summary` boolean DEFAULT false,
  `weekly_summary` boolean DEFAULT true,
  `billing_cycle_day` int DEFAULT 1,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user1_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`user2_id`) REFERENCES `users`(`id`)
);

CREATE TABLE IF NOT EXISTS `categories` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` int,
  `name` varchar(100) NOT NULL,
  `icon` varchar(50) DEFAULT 'tag',
  `color` varchar(7) DEFAULT '#3B82F6',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);

CREATE TABLE IF NOT EXISTS `expenses` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` int NOT NULL,
  `description` varchar(500) NOT NULL,
  `amount` int NOT NULL,
  `category_id` int,
  `expense_type` enum('individual','couple') NOT NULL DEFAULT 'individual',
  `date` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `notes` text,
  `receipt_url` varchar(500),
  `source` enum('web','whatsapp') NOT NULL DEFAULT 'web',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
);

CREATE TABLE IF NOT EXISTS `bot_users` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` int NOT NULL,
  `platform` varchar(50) NOT NULL,
  `platform_user_id` varchar(255) NOT NULL,
  `platform_username` varchar(255),
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);

CREATE TABLE IF NOT EXISTS `budget_notifications` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `couple_settings_id` int NOT NULL,
  `user_id` int NOT NULL,
  `month` varchar(7) NOT NULL,
  `percentage_used` int NOT NULL,
  `amount_spent` decimal(10,2) NOT NULL,
  `notification_sent` boolean DEFAULT false,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`couple_settings_id`) REFERENCES `couple_settings`(`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);

CREATE TABLE IF NOT EXISTS `sync_logs` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` int NOT NULL,
  `action` varchar(100) NOT NULL,
  `details` longtext,
  `status` enum('success','error') NOT NULL DEFAULT 'success',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);
